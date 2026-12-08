/**
 * NutriScan — Ingredient Rule Evaluators
 *
 * Evaluates all ING_* rules from the rule registry.
 *
 * Design:
 *  • Ingredient names are normalized (lowercase, no punctuation, trimmed) before matching.
 *  • Original text is preserved in the RuleContribution for auditability.
 *  • Deduplication: repeated sugar aliases do NOT produce unlimited penalties.
 *    - ING_SUGAR_PRESENT and ING_SUGAR_TOP3 are distinct documented rules.
 *      They may both fire when the same sugar ingredient is in top 3
 *      (positional signal vs. presence signal are different evidence).
 *    - Once ING_SUGAR_PRESENT is fired, additional distinct sugar aliases
 *      do NOT re-fire the same rule.
 *  • ING_HIGH_SODIUM_SOURCE: informational, does not duplicate sodium scoring
 *    when the nutrition score already has sodium data.
 */
import type { RuleContribution, ParsedIngredient } from './types';
import { RULE_REGISTRY } from './ruleRegistry';

// ── Ingredient Alias Maps ───────────────────────────────────────

/** Sugar / added-sugar aliases (lowercase normalized) */
export const SUGAR_ALIASES: ReadonlySet<string> = new Set([
  'sugar',
  'sucrose',
  'glucose',
  'fructose',
  'dextrose',
  'maltose',
  'lactose',
  'brown sugar',
  'raw sugar',
  'cane sugar',
  'beet sugar',
  'icing sugar',
  'powdered sugar',
  'confectioners sugar',
  'invert sugar',
  'invert syrup',
  'malt sugar',
  'treacle',
  'molasses',
  'agave',
  'agave syrup',
  'agave nectar',
  'honey',
  'maple syrup',
  'golden syrup',
  'coconut sugar',
  'coconut nectar',
  'palm sugar',
  'date sugar',
  'fruit sugar',
  'fruit juice concentrate',
  'grape juice concentrate',
  'apple juice concentrate',
  'evaporated cane juice',
  'cane juice',
  'barley malt',
  'barley malt extract',
  'malt extract',
  'rice malt syrup',
  'brown rice syrup',
  'tapioca syrup',
  'muscovado',
]);

/** Sweetening syrup aliases */
export const SWEETENING_SYRUP_ALIASES: ReadonlySet<string> = new Set([
  'high fructose corn syrup',
  'hfcs',
  'corn syrup',
  'corn syrup solids',
  'glucose syrup',
  'glucose-fructose syrup',
  'fructose-glucose syrup',
  'glucose fructose syrup',
  'fructose glucose syrup',
  'isoglucose',
  'high fructose syrup',
]);

/** Refined grain aliases */
export const REFINED_GRAIN_ALIASES: ReadonlySet<string> = new Set([
  'white flour',
  'wheat flour',
  'plain flour',
  'all purpose flour',
  'all-purpose flour',
  'bleached flour',
  'enriched flour',
  'enriched wheat flour',
  'refined wheat',
  'refined flour',
  'white rice',
  'refined rice',
  'white rice flour',
  'enriched white rice',
  'cornstarch',
  'corn starch',
  'modified starch',
  'modified corn starch',
  'modified wheat starch',
  'white bread flour',
  'semolina', // refined durum
]);

/** Whole grain aliases */
export const WHOLE_GRAIN_ALIASES: ReadonlySet<string> = new Set([
  'whole wheat',
  'whole wheat flour',
  'wholemeal',
  'wholemeal flour',
  'whole grain',
  'wholegrain',
  'whole grain oats',
  'rolled oats',
  'oats',
  'oat bran',
  'whole oat',
  'whole oat flour',
  'brown rice',
  'brown rice flour',
  'whole grain rice',
  'whole rye',
  'rye flour',
  'dark rye',
  'whole rye flour',
  'barley',
  'whole barley',
  'pearl barley',
  'whole grain barley',
  'bulgur',
  'bulgar wheat',
  'spelt',
  'whole spelt',
  'whole spelt flour',
  'quinoa',
  'millet',
  'whole millet',
  'sorghum',
  'buckwheat',
  'whole buckwheat',
  'amaranth',
  'teff',
]);

/** Legume aliases */
export const LEGUME_ALIASES: ReadonlySet<string> = new Set([
  'lentil',
  'lentils',
  'red lentil',
  'green lentil',
  'pea',
  'peas',
  'split peas',
  'chickpea',
  'chickpeas',
  'chick pea',
  'chick peas',
  'garbanzo',
  'black bean',
  'black beans',
  'kidney bean',
  'kidney beans',
  'pinto bean',
  'pinto beans',
  'navy bean',
  'navy beans',
  'white bean',
  'white beans',
  'cannellini bean',
  'cannellini beans',
  'edamame',
  'soybean',
  'soybeans',
  'soy bean',
  'soy beans',
  'fava bean',
  'fava beans',
  'broad bean',
  'broad beans',
  'mung bean',
  'mung beans',
  'adzuki bean',
  'adzuki beans',
  'black eyed pea',
  'black eyed peas',
  'cowpea',
]);

/** Nut and seed aliases */
export const NUT_SEED_ALIASES: ReadonlySet<string> = new Set([
  'almond',
  'almonds',
  'walnut',
  'walnuts',
  'cashew',
  'cashews',
  'hazelnut',
  'hazelnuts',
  'pecan',
  'pecans',
  'pistachio',
  'pistachios',
  'macadamia',
  'macadamia nut',
  'brazil nut',
  'brazil nuts',
  'pine nut',
  'pine nuts',
  'peanut',
  'peanuts',
  'sunflower seed',
  'sunflower seeds',
  'pumpkin seed',
  'pumpkin seeds',
  'sesame seed',
  'sesame seeds',
  'sesame',
  'tahini',
  'chia seed',
  'chia seeds',
  'chia',
  'flaxseed',
  'flax seed',
  'linseed',
  'hemp seed',
  'hemp seeds',
  'poppy seed',
  'poppy seeds',
]);

/** Partially hydrogenated oil aliases */
export const PHO_ALIASES: ReadonlySet<string> = new Set([
  'partially hydrogenated',
  'partially hydrogenated oil',
  'partially hydrogenated vegetable oil',
  'partially hydrogenated soybean oil',
  'partially hydrogenated cottonseed oil',
  'partially hydrogenated palm oil',
  'partially hydrogenated canola oil',
  'partially-hydrogenated',
  'partially-hydrogenated oil',
  'hydrogenated vegetable fat',
]);

/** High-sodium ingredient aliases */
export const HIGH_SODIUM_SOURCE_ALIASES: ReadonlySet<string> = new Set([
  'salt',
  'sea salt',
  'table salt',
  'kosher salt',
  'sodium chloride',
  'soy sauce',
  'tamari',
  'fish sauce',
  'oyster sauce',
  'worcestershire sauce',
  'stock',
  'chicken stock',
  'beef stock',
  'vegetable stock',
  'bouillon',
  'chicken bouillon',
  'beef bouillon',
  'miso',
  'msg',
  'monosodium glutamate',
  'sodium bicarbonate',
  'baking soda',
  'baking powder',
  'sodium nitrate',
  'sodium nitrite',
]);

// ── Normalize ───────────────────────────────────────────────────

/** Normalize an ingredient name for alias matching */
export function normalizeIngredient(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[()[\]{}'",;:.!?]/g, '') // strip punctuation
    .replace(/\s+/g, ' ')
    .trim();
}

/** Check if a normalized ingredient matches any alias in a set */
function matchesAlias(normalized: string, aliases: ReadonlySet<string>): boolean {
  // Exact match
  if (aliases.has(normalized)) return true;
  // Substring: ingredient contains an alias word sequence
  for (const alias of aliases) {
    if (normalized.includes(alias)) return true;
  }
  return false;
}

// ── Rule Result ─────────────────────────────────────────────────

function makeIngContribution(
  ruleId: keyof typeof RULE_REGISTRY,
  triggeringIngredient: string,
  explanation: string,
  deduplicationKey: string,
  contributed: boolean,
  suppressionReason?: RuleContribution['suppressionReason'],
): RuleContribution {
  const def = RULE_REGISTRY[ruleId];
  return {
    ruleId,
    ruleVersion: def.version,
    category: def.category,
    triggeringField: 'ingredients',
    observedValue: triggeringIngredient,
    threshold: null,
    unit: '',
    severity: def.severity,
    scoreImpact: contributed ? def.scoreImpact : 0,
    explanation,
    evidenceRef: def.evidenceRef,
    deduplicationKey,
    contributedToScore: contributed,
    suppressionReason,
  };
}

// ── Ingredient Rule Evaluations ─────────────────────────────────

interface IngredientRuleResults {
  contributions: RuleContribution[];
}

/**
 * Evaluate all ingredient rules for a parsed ingredient list.
 * Returns deduplicated contributions.
 *
 * Deduplication policy:
 *  - ING_SUGAR_PRESENT fires at most once, for the first matched sugar alias.
 *  - ING_SUGAR_TOP3 fires at most once, for the first sugar alias in positions 0-2.
 *  - These two rules are independent (different evidence): position vs. presence.
 *  - ING_REFINED_GRAIN and ING_REFINED_GRAIN_TOP3: same policy as sugar pair.
 *  - ING_SWEETENING_SYRUP fires at most once per product (first matched syrup).
 *  - ING_WHOLE_GRAIN fires at most once.
 *  - ING_LEGUME fires at most once.
 *  - ING_NUT_SEED fires at most once.
 *  - ING_PHO fires at most once.
 *  - ING_HIGH_SODIUM_SOURCE fires at most once.
 */
export function evaluateIngredientRules(
  ingredients: readonly ParsedIngredient[],
): IngredientRuleResults {
  const contributions: RuleContribution[] = [];

  if (ingredients.length === 0) {
    return { contributions };
  }

  // ── Sugar Rules ────────────────────────────────────────────────
  let sugarPresentFired = false;
  let sugarTop3Fired = false;
  let syrupFired = false;

  for (const ing of ingredients) {
    const norm = ing.normalized;

    // Sweetening syrup (distinct from plain sugar aliases)
    if (!syrupFired && matchesAlias(norm, SWEETENING_SYRUP_ALIASES)) {
      syrupFired = true;
      sugarPresentFired = true; // syrup also counts as sugar present
      contributions.push(makeIngContribution(
        'ING_SWEETENING_SYRUP',
        ing.raw,
        `Sweetening syrup detected: "${ing.raw}" — associated with added sugar intake.`,
        'ING_SWEETENING_SYRUP',
        true,
      ));
      // Also check if it's in top 3
      if (!sugarTop3Fired && ing.position < 3) {
        sugarTop3Fired = true;
        contributions.push(makeIngContribution(
          'ING_SUGAR_TOP3',
          ing.raw,
          `Sweetening syrup "${ing.raw}" appears at position ${ing.position + 1} (top 3).`,
          'ING_SUGAR_TOP3',
          true,
        ));
      }
      continue;
    }

    // Regular sugar alias
    if (matchesAlias(norm, SUGAR_ALIASES)) {
      if (!sugarPresentFired) {
        sugarPresentFired = true;
        contributions.push(makeIngContribution(
          'ING_SUGAR_PRESENT',
          ing.raw,
          `Added sugar ingredient detected: "${ing.raw}".`,
          'ING_SUGAR_PRESENT',
          true,
        ));
      }
      if (!sugarTop3Fired && ing.position < 3) {
        sugarTop3Fired = true;
        contributions.push(makeIngContribution(
          'ING_SUGAR_TOP3',
          ing.raw,
          `Sugar ingredient "${ing.raw}" appears at position ${ing.position + 1} (top 3 ingredients).`,
          'ING_SUGAR_TOP3',
          true,
        ));
      }
    }
  }

  // ── Refined Grain Rules ────────────────────────────────────────
  let refinedGrainFired = false;
  let refinedGrainTop3Fired = false;

  for (const ing of ingredients) {
    const norm = ing.normalized;
    if (matchesAlias(norm, REFINED_GRAIN_ALIASES)) {
      if (!refinedGrainFired) {
        refinedGrainFired = true;
        contributions.push(makeIngContribution(
          'ING_REFINED_GRAIN',
          ing.raw,
          `Refined grain detected: "${ing.raw}".`,
          'ING_REFINED_GRAIN',
          true,
        ));
      }
      if (!refinedGrainTop3Fired && ing.position < 3) {
        refinedGrainTop3Fired = true;
        contributions.push(makeIngContribution(
          'ING_REFINED_GRAIN_TOP3',
          ing.raw,
          `Refined grain "${ing.raw}" appears at position ${ing.position + 1} (top 3 ingredients).`,
          'ING_REFINED_GRAIN_TOP3',
          true,
        ));
      }
    }
  }

  // ── Whole Grain ────────────────────────────────────────────────
  let wholeGrainFired = false;
  for (const ing of ingredients) {
    if (!wholeGrainFired && matchesAlias(ing.normalized, WHOLE_GRAIN_ALIASES)) {
      wholeGrainFired = true;
      contributions.push(makeIngContribution(
        'ING_WHOLE_GRAIN',
        ing.raw,
        `Whole grain ingredient detected: "${ing.raw}". +2 points.`,
        'ING_WHOLE_GRAIN',
        true,
      ));
    }
  }

  // ── Legume ─────────────────────────────────────────────────────
  let legumeFound = false;
  for (const ing of ingredients) {
    if (!legumeFound && matchesAlias(ing.normalized, LEGUME_ALIASES)) {
      legumeFound = true;
      contributions.push(makeIngContribution(
        'ING_LEGUME',
        ing.raw,
        `Legume ingredient detected: "${ing.raw}". +1 point.`,
        'ING_LEGUME',
        true,
      ));
    }
  }

  // ── Nut/Seed ───────────────────────────────────────────────────
  let nutSeedFound = false;
  for (const ing of ingredients) {
    if (!nutSeedFound && matchesAlias(ing.normalized, NUT_SEED_ALIASES)) {
      nutSeedFound = true;
      contributions.push(makeIngContribution(
        'ING_NUT_SEED',
        ing.raw,
        `Nut/seed ingredient detected: "${ing.raw}". +1 point.`,
        'ING_NUT_SEED',
        true,
      ));
    }
  }

  // ── PHO ────────────────────────────────────────────────────────
  let phoFound = false;
  for (const ing of ingredients) {
    if (!phoFound && matchesAlias(ing.normalized, PHO_ALIASES)) {
      phoFound = true;
      contributions.push(makeIngContribution(
        'ING_PHO',
        ing.raw,
        `Partially hydrogenated oil detected: "${ing.raw}". −15 points.`,
        'ING_PHO',
        true,
      ));
    }
  }

  // ── High-Sodium Source (informational; contextual support) ─────
  let highSodiumSourceFound = false;
  for (const ing of ingredients) {
    if (!highSodiumSourceFound && matchesAlias(ing.normalized, HIGH_SODIUM_SOURCE_ALIASES)) {
      highSodiumSourceFound = true;
      contributions.push(makeIngContribution(
        'ING_HIGH_SODIUM_SOURCE',
        ing.raw,
        `High-sodium ingredient detected: "${ing.raw}" — contextual supporting evidence.`,
        'ING_HIGH_SODIUM_SOURCE',
        true,
      ));
    }
  }

  return { contributions };
}

/**
 * Parse a raw ingredients text string into normalized ParsedIngredient list.
 * Preserves original text for auditability.
 */
export function parseIngredients(rawText: string): ParsedIngredient[] {
  if (!rawText || rawText.trim().length === 0) return [];

  // Split on commas and semicolons; handle parenthetical sub-ingredients simply
  const tokens = rawText
    .split(/[,;]/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);

  return tokens.map((raw, idx) => ({
    raw,
    normalized: normalizeIngredient(raw),
    position: idx,
  }));
}
