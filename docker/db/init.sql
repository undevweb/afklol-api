-- Exécuté à la première initialisation du volume, DANS la base POSTGRES_DB (docker-compose.yml), qui existe déjà :
-- ne pas la recréer (CREATE DATABASE échouerait et le conteneur ne démarrerait pas).
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
