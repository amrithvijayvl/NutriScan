/**
 * NutriScan — Dietary Screening Rules
 *
 * Screens ingredients and allergens for common dietary categories.
 *
 * Result states:
 *  - MATCH: No disqualifying ingredients found in complete data
 *  - MISMATCH: Disqualifying ingredients found
 *  - ALERT: Potential concern but data is incomplete
 *  - UNKNOWN: Insufficient data to determine
 *
 * CRITICAL: These results are NOT allergy-safe certifications.
 * Missing ingredient data = UNKNOWN, never MATCH.
 * The disclaimer must always be displayed to the user.
 */
import type { DietaryFinding, DietaryCategory, ParsedIngredient } from './types';

// ── Ingredient Lists ────────────────────────────────────────────

const MEAT_ALIASES = new Set([
  'beef', 'pork', 'chicken', 'turkey', 'lamb', 'veal', 'duck', 'goose',
  'venison', 'bison', 'rabbit', 'ham', 'bacon', 'salami', 'sausage',
  'pepperoni', 'prosciutto', 'lard', 'gelatin', 'gelatine', 'meat',
  'poultry', 'fish', 'salmon', 'tuna', 'cod', 'shrimp', 'prawn',
  'shellfish', 'crab', 'lobster', 'anchovies', 'sardine',
]);

const DAIRY_ALIASES = new Set([
  'milk', 'cream', 'butter', 'cheese', 'yogurt', 'yoghurt', 'whey',
  'casein', 'lactose', 'ghee', 'skimmed milk', 'whole milk', 'skim milk',
  'dried milk', 'milk powder', 'milk solids', 'cream cheese', 'sour cream',
  'creme fraiche', 'kefir', 'buttermilk', 'condensed milk', 'evaporated milk',
]);

const EGG_ALIASES = new Set([
  'egg', 'eggs', 'whole egg', 'egg white', 'egg yolk', 'dried egg',
  'egg powder', 'egg solids', 'albumen', 'lysozyme',
]);

const GLUTEN_ALIASES = new Set([
  'wheat', 'wheat flour', 'whole wheat', 'barley', 'rye', 'oats', 'spelt',
  'kamut', 'einkorn', 'emmer', 'farro', 'semolina', 'durum', 'bulgur',
  'triticale', 'malt', 'malt extract', 'barley malt', 'barley malt extract',
  'wheat starch', 'wheat bran', 'wheat germ', 'breadcrumbs',
]);

const PEANUT_ALIASES = new Set([
  'peanut', 'peanuts', 'peanut butter', 'peanut oil', 'groundnut',
  'groundnuts', 'groundnut oil', 'arachis oil',
]);

const TREE_NUT_ALIASES = new Set([
  'almond', 'almonds', 'cashew', 'cashews', 'walnut', 'walnuts',
  'hazelnut', 'hazelnuts', 'pecan', 'pecans', 'pistachio', 'pistachios',
  'macadamia', 'brazil nut', 'brazil nuts', 'pine nut', 'pine nuts',
  'coconut', 'chestnut', 'chestnuts',
]);

const SOY_ALIASES = new Set([
  'soy', 'soya', 'soybean', 'soybeans', 'soy sauce', 'tamari', 'tofu',
  'tempeh', 'miso', 'edamame', 'soy flour', 'soy protein', 'soy lecithin',
  'soya lecithin', 'textured vegetable protein', 'tvp',
]);

/** Non-vegan ingredients (animals or animal products) */
const NON_VEGAN_ALIASES = new Set([
  ...MEAT_ALIASES,
  ...DAIRY_ALIASES,
  ...EGG_ALIASES,
  'honey', 'beeswax', 'carmine', 'cochineal', 'e120', 'gelatin', 'gelatine',
  'lanolin', 'shellac', 'isinglass', 'whey',
]);

function hasAny(normalized: string[], aliases: ReadonlySet<string>): { found: boolean; matches: string[] } {
  const matches: string[] = [];
  for (const n of normalized) {
    if (aliases.has(n)) {
      matches.push(n);
      continue;
    }
    for (const alias of aliases) {
      if (n.includes(alias)) {
        matches.push(alias);
        break;
      }
    }
  }
  return { found: matches.length > 0, matches: [...new Set(matches)] };
}

function screenCategory(
  category: DietaryCategory,
  allergenLabel: string,
  allergens: readonly string[],
  ingredients: readonly ParsedIngredient[],
  aliases: ReadonlySet<string>,
  hasData: boolean,
): DietaryFinding {
  // Check allergens first (authoritative from API)
  const allergenMatch = allergens.some((a) =>
    a.toLowerCase().includes(allergenLabel.toLowerCase())
  );
  if (allergenMatch) {
    return {
      category,
      result: 'MISMATCH',
      explanation: `Declared allergen found: ${allergenLabel}.`,
      evidence: [allergenLabel],
    };
  }

  if (!hasData) {
    return {
      category,
      result: 'UNKNOWN',
      explanation: 'Ingredient data is unavailable. Cannot screen for this category.',
      evidence: [],
    };
  }

  const normalized = ingredients.map((i) => i.normalized);
  const { found, matches } = hasAny(normalized, aliases);

  if (found) {
    return {
      category,
      result: 'MISMATCH',
      explanation: `${allergenLabel}-containing ingredient(s) detected.`,
      evidence: matches,
    };
  }

  return {
    category,
    result: 'MATCH',
    explanation: `No ${allergenLabel} ingredients detected in the available ingredient list. Always verify the physical label.`,
    evidence: [],
  };
}

export function evaluateDietaryScreening(
  ingredients: readonly ParsedIngredient[],
  allergens: readonly string[],
): readonly DietaryFinding[] {
  const hasData = ingredients.length > 0;
  const findings: DietaryFinding[] = [];

  // Vegan
  if (!hasData) {
    findings.push({
      category: 'vegan',
      result: 'UNKNOWN',
      explanation: 'Ingredient data unavailable.',
      evidence: [],
    });
  } else {
    const normalized = ingredients.map((i) => i.normalized);
    const { found, matches } = hasAny(normalized, NON_VEGAN_ALIASES);
    findings.push({
      category: 'vegan',
      result: found ? 'MISMATCH' : 'MATCH',
      explanation: found
        ? 'Animal-derived ingredient(s) detected.'
        : 'No animal-derived ingredients detected. Always verify the physical label.',
      evidence: matches,
    });
  }

  // Vegetarian (animal flesh + fish)
  if (!hasData) {
    findings.push({ category: 'vegetarian', result: 'UNKNOWN', explanation: 'Ingredient data unavailable.', evidence: [] });
  } else {
    const normalized = ingredients.map((i) => i.normalized);
    const { found, matches } = hasAny(normalized, MEAT_ALIASES);
    findings.push({
      category: 'vegetarian',
      result: found ? 'MISMATCH' : 'MATCH',
      explanation: found ? 'Meat or fish ingredient(s) detected.' : 'No meat or fish ingredients detected. Always verify the physical label.',
      evidence: matches,
    });
  }

  // Gluten
  findings.push(screenCategory('gluten', 'gluten', allergens, ingredients, GLUTEN_ALIASES, hasData));
  // Dairy
  findings.push(screenCategory('dairy', 'milk', allergens, ingredients, DAIRY_ALIASES, hasData));
  // Egg
  findings.push(screenCategory('egg', 'eggs', allergens, ingredients, EGG_ALIASES, hasData));
  // Peanut
  findings.push(screenCategory('peanut', 'peanuts', allergens, ingredients, PEANUT_ALIASES, hasData));
  // Tree nut
  findings.push(screenCategory('treeNut', 'nuts', allergens, ingredients, TREE_NUT_ALIASES, hasData));
  // Soy
  findings.push(screenCategory('soy', 'soybeans', allergens, ingredients, SOY_ALIASES, hasData));

  return findings;
}
