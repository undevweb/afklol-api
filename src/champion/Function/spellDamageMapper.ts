import {
  DamageComponentInterface,
  DamageStat,
  DamageTermInterface,
  DamageType,
  SpellDamageInterface,
} from '../Interface/SpellDamageInterface';

/** Le sort tel que Data Dragon le décrit (ce qui sert à lire ses dégâts). */
export interface SpellDamageSource {
  /** Identifiant Data Dragon (`AatroxQ`), qui donne le dossier du sort chez CommunityDragon. */
  id: string;
  /** Gabarit de texte en anglais : `<physicalDamage>{{ qdamage }} …</physicalDamage>`. */
  tooltip: string;
  maxrank: number;
}

export interface SpellDamageResult {
  damage: SpellDamageInterface | null;
  /** Pourquoi des composantes ont été écartées (une ligne par cause). */
  reasons: string[];
}

type Json = Record<string, unknown>;

/** Un terme interne : par rang du sort (`rank`) ou par niveau du champion (`level`, 18 valeurs). */
interface Term {
  stat: DamageStat | null;
  kind: 'rank' | 'level';
  arr: number[];
}

const MAX_LEVEL = 18;
const TARGET_FLAG = '{a8cb9c14}';
const TAG_TYPES: Record<string, DamageType> = {
  physicalDamage: 'physical',
  magicDamage: 'magic',
  trueDamage: 'true',
};
const NOT_A_CHAMPION = /minion|monster|structure|tower|turret/i;
const HIT_COUNT = /^number_?of_?(strikes|hits|ticks|missiles|projectiles|bolts|attacks|waves|pulses)$/i;

/** Un cas que l'on ne sait pas lire proprement : la composante entière est écartée. */
class Unsupported extends Error {}

const unsupported = (reason: string): never => {
  throw new Unsupported(reason);
};

const round = (value: number): number => Number(value.toPrecision(7));

/** Stat du lanceur d'après `mStat`/`mStatFormula` (0 par défaut) : formule 2 = bonus, 1 = base. */
const CASTER_STATS: Record<string, DamageStat> = {
  '0/0': 'ap',
  '1/0': 'armor',
  '1/2': 'bonusArmor',
  '2/0': 'ad',
  '2/1': 'baseAd',
  '2/2': 'bonusAd',
  '6/0': 'magicResist',
  '6/2': 'bonusMagicResist',
  '12/0': 'maxHealth',
  '12/2': 'bonusHealth',
};
/** Avec le drapeau « cible » : la stat est celle de la cible. */
const TARGET_STATS: Record<string, DamageStat> = {
  '12/0': 'targetMaxHealth',
  '13/0': 'targetCurrentHealth',
  '15/0': 'targetMissingHealth',
};

function statOf(part: Json): DamageStat {
  const key = `${(part.mStat as number | undefined) ?? 0}/${(part.mStatFormula as number | undefined) ?? 0}`;
  const stat = (part[TARGET_FLAG] === true ? TARGET_STATS : CASTER_STATS)[key];

  return stat ?? unsupported(`stat ${part[TARGET_FLAG] === true ? 'cible ' : ''}${key}`);
}

interface Context {
  calcs: Map<string, { key: string; value: Json }>;
  data: Map<string, number[]>;
  maxRank: number;
  visiting: Set<string>;
}

const constant = (value: number, ctx: Context): Term => ({
  stat: null,
  kind: 'rank',
  arr: Array<number>(ctx.maxRank).fill(round(value)),
});

function rankValues(name: string, ctx: Context): number[] {
  const values = ctx.data.get(name.toLowerCase());

  if (!values) {
    return unsupported(`valeur « ${name} » introuvable`);
  }

  if (values.length <= ctx.maxRank) {
    return unsupported(`valeur « ${name} » sans valeur par rang`);
  }

  return values.slice(1, ctx.maxRank + 1).map(round);
}

/** Fusionne les termes de même stat et de même nature. */
function merge(terms: Term[]): Term[] {
  const merged: Term[] = [];

  for (const term of terms) {
    const same = merged.find((other) => other.stat === term.stat && other.kind === term.kind);

    if (same) {
      same.arr = same.arr.map((value, index) => round(value + term.arr[index]));
    } else {
      merged.push({ ...term, arr: [...term.arr] });
    }
  }

  return merged;
}

/** Le facteur d'un produit : un seul terme sans stat. */
function scalarOf(terms: Term[]): Term | null {
  const merged = merge(terms);

  return merged.length === 1 && merged[0].stat === null ? merged[0] : null;
}

function scale(terms: Term[], factor: Term): Term[] {
  const first = factor.arr[0];
  const isConstant = factor.kind === 'rank' && factor.arr.every((value) => value === first);

  return terms.map((term) => {
    if (isConstant) {
      return { ...term, arr: term.arr.map((value) => round(value * first)) };
    }

    if (term.kind !== factor.kind) {
      return unsupported('produit d’une valeur par rang et d’une valeur par niveau');
    }

    return { ...term, arr: term.arr.map((value, index) => round(value * factor.arr[index])) };
  });
}

function multiply(a: Term[], b: Term[]): Term[] {
  const factorA = scalarOf(a);
  const factorB = scalarOf(b);

  if (factorA) {
    return scale(b, factorA);
  }

  return factorB ? scale(a, factorB) : unsupported('produit de deux termes dépendant de stats');
}

function evaluatePart(part: Json, ctx: Context): Term[] {
  const type = part.__type as string;

  switch (type) {
    case 'NamedDataValueCalculationPart':
      return [{ stat: null, kind: 'rank', arr: rankValues(part.mDataValue as string, ctx) }];
    case 'NumberCalculationPart':
      return [constant(part.mNumber as number, ctx)];
    case 'StatByNamedDataValueCalculationPart':
      return [{ stat: statOf(part), kind: 'rank', arr: rankValues(part.mDataValue as string, ctx) }];
    case 'StatByCoefficientCalculationPart':
      return [{ ...constant(part.mCoefficient as number, ctx), stat: statOf(part) }];
    case 'StatBySubPartCalculationPart': {
      const factor = scalarOf(evaluatePart(part.mSubpart as Json, ctx));

      return factor ? [{ ...factor, stat: statOf(part) }] : unsupported('stat × sous-formule à stats');
    }
    case 'AbilityResourceByCoefficientCalculationPart':
      return part.mStatFormula === undefined
        ? [{ ...constant(part.mCoefficient as number, ctx), stat: 'maxMana' }]
        : unsupported('ressource (formule)');
    case 'SumOfSubPartsCalculationPart':
      return merge((part.mSubparts as Json[]).flatMap((sub) => evaluatePart(sub, ctx)));
    case 'ProductOfSubPartsCalculationPart':
      return multiply(evaluatePart(part.mPart1 as Json, ctx), evaluatePart(part.mPart2 as Json, ctx));
    case 'ByCharLevelBreakpointsCalculationPart':
      return [breakpoints(part)];
    case 'ByCharLevelInterpolationCalculationPart':
      return [interpolation(part)];
    default:
      return unsupported(type);
  }
}

/** Valeur de départ plus des paliers « +x à partir du niveau n » ; les gains par niveau ne sont pas lus. */
function breakpoints(part: Json): Term {
  const steps = (part.mBreakpoints as Json[] | undefined) ?? [];

  if (part.mInitialBonusPerLevel !== undefined || steps.some((step) => step.mBonusPerLevelAtAndAfter !== undefined)) {
    return unsupported('ByCharLevelBreakpointsCalculationPart (gain par niveau)');
  }

  const arr = Array.from({ length: MAX_LEVEL }, (_, index) => {
    const level = index + 1;
    const bonus = steps
      .filter((step) => (step.mLevel as number) <= level)
      .reduce((sum, step) => sum + ((step.mAdditionalBonusAtThisLevel as number | undefined) ?? 0), 0);

    return round((part.mLevel1Value as number) + bonus);
  });

  return { stat: null, kind: 'level', arr };
}

function interpolation(part: Json): Term {
  if (part.mScaleByStatProgressionMultiplier) {
    return unsupported('ByCharLevelInterpolationCalculationPart (progression de stat)');
  }

  const start = part.mStartValue as number;
  const end = part.mEndValue as number;

  return {
    stat: null,
    kind: 'level',
    arr: Array.from({ length: MAX_LEVEL }, (_, index) => round(start + ((end - start) * index) / (MAX_LEVEL - 1))),
  };
}

function evaluateCalculation(name: string, ctx: Context): Term[] {
  const calc = ctx.calcs.get(name.toLowerCase());

  if (!calc) {
    return unsupported(`formule « ${name} » introuvable`);
  }

  if (ctx.visiting.has(name.toLowerCase())) {
    return unsupported('formule circulaire');
  }

  const { value } = calc;
  const type = value.__type as string;

  if (value.mDisplayAsPercent || value.ResultModifier !== undefined) {
    return unsupported('formule affichée en pourcentage ou modifiée');
  }

  ctx.visiting.add(name.toLowerCase());

  try {
    if (type === 'GameCalculation') {
      const terms = merge(
        ((value.mFormulaParts as Json[] | undefined) ?? []).flatMap((part) => evaluatePart(part, ctx)),
      );

      return value.mMultiplier ? multiply(terms, evaluatePart(value.mMultiplier as Json, ctx)) : terms;
    }

    if (type === 'GameCalculationModified') {
      return multiply(
        evaluateCalculation(value.mModifiedGameCalculation as string, ctx),
        evaluatePart(value.mMultiplier as Json, ctx),
      );
    }

    return unsupported(type);
  } finally {
    ctx.visiting.delete(name.toLowerCase());
  }
}

function toTerm(term: Term): DamageTermInterface {
  return term.kind === 'rank' ? { stat: term.stat, values: term.arr } : { stat: term.stat, byLevel: term.arr };
}

/** Trouve le sort (`Characters/<nom>/Spells/<id>Ability/<id>`) dans le fichier de CommunityDragon. */
function findSpell(file: Json, apiName: string, spellId: string): Json | null {
  const wanted = `characters/${apiName}/spells/${spellId}ability/${spellId}`.toLowerCase();
  const prefix = `characters/${apiName}/spells/${spellId}ability/`.toLowerCase();
  const entries = Object.entries(file);
  const exact = entries.find(([key]) => key.toLowerCase() === wanted);
  const found =
    exact ??
    entries.find(
      ([key, value]) =>
        key.toLowerCase().startsWith(prefix) &&
        (value as { ObjectName?: string }).ObjectName?.toLowerCase() === spellId.toLowerCase(),
    );
  const spell = (found?.[1] as Json | undefined)?.mSpell;

  return spell && typeof spell === 'object' ? (spell as Json) : null;
}

/**
 * Les dégâts directs d'un sort, lus dans le fichier du champion chez CommunityDragon (`mSpell.DataValues` et
 * `mSpellCalculations`) et dans le gabarit de texte de Data Dragon, qui dit quelles variables sont des dégâts et de
 * quel type (`<physicalDamage>`, `<magicDamage>`, `<trueDamage>`). Un bloc de texte dont une variable est illisible
 * est écarté en entier, jamais calculé à moitié ; sans composante lisible, `damage` vaut `null`.
 */
export function spellDamageFromCommunityDragon(
  file: unknown,
  apiName: string,
  spell: SpellDamageSource,
): SpellDamageResult {
  const reasons: string[] = [];
  const mSpell = typeof file === 'object' && file !== null ? findSpell(file as Json, apiName, spell.id) : null;

  if (!mSpell) {
    return { damage: null, reasons: ['sort introuvable'] };
  }

  const ctx: Context = {
    calcs: new Map(
      Object.entries((mSpell.mSpellCalculations as Record<string, Json> | undefined) ?? {}).map(([key, value]) => [
        key.toLowerCase(),
        { key, value },
      ]),
    ),
    data: new Map(
      ((mSpell.DataValues as { name: string; values?: number[] }[] | undefined) ?? []).map((data) => [
        data.name.toLowerCase(),
        data.values ?? [],
      ]),
    ),
    maxRank: spell.maxrank,
    visiting: new Set(),
  };
  const components: DamageComponentInterface[] = [];

  for (const [, tag, inner] of spell.tooltip.matchAll(/<(physicalDamage|magicDamage|trueDamage)>([\s\S]*?)<\/\1>/g)) {
    const names = [...inner.matchAll(/\{\{\s*([^}]*?)\s*\}\}/g)].map((match) => match[1]);

    if (names.length === 0) {
      continue;
    }

    try {
      const tagComponents = names.map((name): DamageComponentInterface => {
        if (!/^\w+$/.test(name)) {
          return unsupported(`variable composée « ${name} »`);
        }

        const calc = ctx.calcs.get(name.toLowerCase());
        const id = calc?.key ?? name;

        if (NOT_A_CHAMPION.test(id)) {
          return unsupported('dégâts hors champion');
        }

        const terms = calc
          ? evaluateCalculation(name, ctx)
          : [{ stat: null, kind: 'rank' as const, arr: rankValues(name, ctx) }];

        return { id, type: TAG_TYPES[tag], terms: merge(terms).map(toTerm) };
      });

      for (const component of tagComponents) {
        if (!components.some((other) => other.id === component.id && other.type === component.type)) {
          components.push(component);
        }
      }
    } catch (error) {
      if (!(error instanceof Unsupported)) {
        throw error;
      }

      reasons.push(error.message);
    }
  }

  if (components.length === 0) {
    return { damage: null, reasons };
  }

  for (const component of components) {
    const parent = modifiedCalculationOf(component.id, ctx);
    const kept = components.find((other) => other.id.toLowerCase() === parent?.toLowerCase());

    if (kept && kept !== component) {
      component.variantOf = kept.id;
    }
  }

  const hits = hitCount(ctx);

  if (hits !== null && components.length === 1) {
    components[0].hits = hits;
  }

  return { damage: { maxRank: spell.maxrank, components }, reasons };
}

/** La formule dont celle-ci est une version modifiée (`GameCalculationModified`), telle que le fichier l'écrit. */
function modifiedCalculationOf(name: string, ctx: Context): string | null {
  const value = ctx.calcs.get(name.toLowerCase())?.value;

  return value?.__type === 'GameCalculationModified' ? (value.mModifiedGameCalculation as string) : null;
}

/** Le nombre de coups quand une formule `NumberOfStrikes`… existe et ne change pas avec le rang. */
function hitCount(ctx: Context): number | null {
  for (const [key] of ctx.calcs) {
    if (!HIT_COUNT.test(key)) {
      continue;
    }

    try {
      const term = scalarOf(evaluateCalculation(key, ctx));
      const first = term?.arr[0];

      if (term?.kind === 'rank' && first !== undefined && first > 0 && term.arr.every((value) => value === first)) {
        return first;
      }
    } catch (error) {
      if (!(error instanceof Unsupported)) {
        throw error;
      }
    }
  }

  return null;
}
