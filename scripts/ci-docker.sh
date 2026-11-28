#!/usr/bin/env bash
# Rejoue en local le job `test` de .github/workflows/deploy.yml, dans Docker : Linux, Node 20, Postgres 16 vierge
# (rôle `postgres`), sans `.env` — comme sur le runner GitHub. N'utilise ni la base locale ni le dossier node_modules
# de la machine ; les conteneurs et le réseau sont supprimés à la fin, même en cas d'échec.
#
# Les fichiers suivis et non suivis (hors .gitignore) sont copiés : les modifications non commitées sont donc testées.
#
# Usage (Docker démarré) : bash scripts/ci-docker.sh [script pnpm]
#   sans argument : `verify` (typecheck, lint, formatage, tests unitaires et d'intégration, build, chargement de l'app)
#   exemple       : bash scripts/ci-docker.sh test:integration
set -euo pipefail

# Git Bash sous Windows réécrirait /work en chemin Windows avant de le passer à docker.
export MSYS_NO_PATHCONV=1
export MSYS2_ARG_CONV_EXCL="*"

cd "$(dirname "$0")/.."

script="${1:-verify}"
suffix="$$"
network="kit-ci-net-$suffix"
database="kit-ci-postgres-$suffix"
runner="kit-ci-node-$suffix"

if ! docker info >/dev/null 2>&1; then
  echo "Docker n'est pas démarré."
  exit 1
fi

cleanup() {
  docker rm -f "$runner" "$database" >/dev/null 2>&1 || true
  docker network rm "$network" >/dev/null 2>&1 || true
}
trap cleanup EXIT

# Même version de pnpm que la CI (pnpm/action-setup lit `packageManager`).
pnpm_version="$(node -p "require('./package.json').packageManager.split('@')[1].split('+')[0]")"

docker network create "$network" >/dev/null

docker run -d --name "$database" --network "$network" \
  -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=mydb \
  --health-cmd "pg_isready -U postgres -d mydb" --health-interval 2s --health-timeout 5s --health-retries 30 \
  postgres:16 >/dev/null

docker run -d --name "$runner" --network "$network" -w /work \
  -e CI=true -e DB_HOST="$database" -e DB_PORT=5432 -e DB_USERNAME=postgres -e DB_PASSWORD=postgres \
  -e DB_DATABASE_NAME=mydb \
  node:20-slim sleep infinity >/dev/null

echo "→ copie du dépôt dans le conteneur"
docker exec "$runner" mkdir -p /work
git ls-files -z --cached --others --exclude-standard \
  | while IFS= read -r -d '' file; do [ -e "$file" ] && printf '%s\0' "$file"; done \
  | tar --null -T - -cf - \
  | docker cp - "$runner":/work

echo "→ pnpm $pnpm_version, installation des dépendances (lockfile figé)"
docker exec "$runner" npm install -g "pnpm@$pnpm_version" >/dev/null 2>&1
docker exec "$runner" pnpm install --frozen-lockfile

echo "→ attente de Postgres"
until [ "$(docker inspect -f '{{.State.Health.Status}}' "$database")" = "healthy" ]; do sleep 1; done

echo "→ pnpm run $script"
docker exec "$runner" pnpm run "$script"

echo "✓ pnpm run $script : OK (Linux, Node 20, Postgres 16 vierge)"
