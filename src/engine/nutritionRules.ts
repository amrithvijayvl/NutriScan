/**
 * NutriScan — Nutrition Rule Evaluators
 *
 * Evaluates all NUT_* rules from the rule registry.
 * Each evaluator is a pure function: (value) → RuleContribution.
 *
 * Critical design constraints:
 *  • undefined input → contribution with no score impact and suppressionReason
 *  • Exactly ONE band rule may contribute per nutrient
 *  • Tiered rules (fibre, protein, energy) use mutually exclusive tiers
 *  • Trans fat: missing data is NOT treated as zero
 *  • Sodium is derived from salt only when sodium is explicitly missing
 */
import type { RuleContribution, NormalizedNutrition } from './types';
import { RULE_REGISTRY, RULE_ENGINE_VERSION } from './ruleRegistry';

/** Build a non-contributing contribution when a value is missing */
function missingContribution(
  ruleId: keyof typeof RULE_REGISTRY,
  triggeringField: string,
): RuleContribution {
  const def = RULE_REGISTRY[ruleId];
  return {
    ruleId,
    ruleVersion: def.version,
    category: def.category,
    triggeringField,
    observedValue: null,
    threshold: null,
    unit: '',
    severity: 'info',
    scoreImpact: 0,
    explanation: `${triggeringField} data is unavailable — rule ${ruleId} not evaluated.`,
    evidenceRef: def.evidenceRef,
    deduplicationKey: ruleId,
    contributedToScore: false,
    suppressionReason: 'nutrition_value_missing',
  };
}

/** Build a contributing nutrition contribution */
function makeContribution(
  ruleId: keyof typeof RULE_REGISTRY,
  field: string,
  observed: number,
  threshold: number | null,
  unit: string,
  explanation: string,
  contributed: boolean,
  suppressionReason?: RuleContribution['suppressionReason'],
): RuleContribution {
  const def = RULE_REGISTRY[ruleId];
  return {
    ruleId,
    ruleVersion: def.version,
    category: def.category,
    triggeringField: field,
    observedValue: observed,
    threshold,
    unit,
    severity: def.severity,
    scoreImpact: contributed ? def.scoreImpact : 0,
    explanation,
    evidenceRef: def.evidenceRef,
    deduplicationKey: ruleId,
    contributedToScore: contributed,
    suppressionReason,
  };
}

// ── A. Total Sugars ─────────────────────────────────────────────
/**
 * Exactly one sugar band contributes.
 * Boundaries are:
 *   [0, 5)     → NUT_SUGAR_01 (0 pts)
 *   [5, 10]    → NUT_SUGAR_02 (-2 pts)
 *   (10, 22.5] → NUT_SUGAR_03 (-7 pts)
 *   (22.5, ∞)  → NUT_SUGAR_04 (-12 pts)
 */
export function evaluateSugars(nutrition: NormalizedNutrition): RuleContribution {
  const v = nutrition.sugars;

  if (v === undefined) {
    return missingContribution('NUT_SUGAR_01', 'sugars');
  }

  if (v < 5) {
    return makeContribution('NUT_SUGAR_01', 'sugars', v, 5, 'g/100g',
      `Sugars: ${v} g/100 g — lowest band (< 5 g). No penalty.`,
      false, 'threshold_not_met');
  }
  if (v <= 10) {
    return makeContribution('NUT_SUGAR_02', 'sugars', v, 10, 'g/100g',
      `Sugars: ${v} g/100 g — moderate band (5–10 g). −2 points.`,
      true);
  }
  if (v <= 22.5) {
    return makeContribution('NUT_SUGAR_03', 'sugars', v, 22.5, 'g/100g',
      `Sugars: ${v} g/100 g — high band (> 10–22.5 g). −7 points.`,
      true);
  }
  return makeContribution('NUT_SUGAR_04', 'sugars', v, 22.5, 'g/100g',
    `Sugars: ${v} g/100 g — very high band (> 22.5 g). −12 points.`,
    true);
}

// ── B. Saturated Fat ────────────────────────────────────────────
/**
 * Exactly one saturated fat band contributes.
 *   [0, 3)    → NUT_SATFAT_01 (0 pts)
 *   [3, 5]    → NUT_SATFAT_02 (-2 pts)
 *   (5, 10]   → NUT_SATFAT_03 (-7 pts)
 *   (10, ∞)   → NUT_SATFAT_04 (-12 pts)
 */
export function evaluateSaturatedFat(nutrition: NormalizedNutrition): RuleContribution {
  const v = nutrition.saturatedFat;

  if (v === undefined) {
    return missingContribution('NUT_SATFAT_01', 'saturatedFat');
  }

  if (v < 3) {
    return makeContribution('NUT_SATFAT_01', 'saturatedFat', v, 3, 'g/100g',
      `Saturated fat: ${v} g/100 g — lowest band (< 3 g). No penalty.`,
      false, 'threshold_not_met');
  }
  if (v <= 5) {
    return makeContribution('NUT_SATFAT_02', 'saturatedFat', v, 5, 'g/100g',
      `Saturated fat: ${v} g/100 g — moderate band (3–5 g). −2 points.`,
      true);
  }
  if (v <= 10) {
    return makeContribution('NUT_SATFAT_03', 'saturatedFat', v, 10, 'g/100g',
      `Saturated fat: ${v} g/100 g — high band (> 5–10 g). −7 points.`,
      true);
  }
  return makeContribution('NUT_SATFAT_04', 'saturatedFat', v, 10, 'g/100g',
    `Saturated fat: ${v} g/100 g — very high band (> 10 g). −12 points.`,
    true);
}

// ── C. Sodium ──────────────────────────────────────────────────
/**
 * Sodium is evaluated in mg/100g.
 * If sodium (mg) is not present but salt (g) is, derive sodium: sodium_mg = salt_g * 400.
 * Derivation is flagged.
 *
 * Exactly one sodium band contributes:
 *   [0, 120)       → NUT_SODIUM_01 (0 pts)
 *   [120, 300]     → NUT_SODIUM_02 (-1 pt)
 *   (300, 600]     → NUT_SODIUM_03 (-4 pts)
 *   (600, 1000]    → NUT_SODIUM_04 (-8 pts)
 *   (1000, ∞)      → NUT_SODIUM_05 (-12 pts)
 */
export function evaluateSodium(nutrition: NormalizedNutrition): {
  contribution: RuleContribution;
  derived: boolean;
} {
  // Prefer explicit sodium_mg value; derive from salt only as fallback
  let sodiumMg = nutrition.sodium;
  let derived = false;
  let field = 'sodium';

  if (sodiumMg === undefined && nutrition.salt !== undefined) {
    // salt is in g/100g; sodium_mg = salt_g * 400
    sodiumMg = nutrition.salt * 400;
    derived = true;
    field = 'salt (derived sodium)';
  }

  if (sodiumMg === undefined) {
    return { contribution: missingContribution('NUT_SODIUM_01', 'sodium'), derived: false };
  }

  const derivedNote = derived ? ' (derived from salt)' : '';

  if (sodiumMg < 120) {
    return {
      contribution: makeContribution('NUT_SODIUM_01', field, sodiumMg, 120, 'mg/100g',
        `Sodium: ${sodiumMg.toFixed(1)} mg/100 g${derivedNote} — lowest band (< 120 mg). No penalty.`,
        false, 'threshold_not_met'),
      derived,
    };
  }
  if (sodiumMg <= 300) {
    return {
      contribution: makeContribution('NUT_SODIUM_02', field, sodiumMg, 300, 'mg/100g',
        `Sodium: ${sodiumMg.toFixed(1)} mg/100 g${derivedNote} — moderate band (120–300 mg). −1 point.`,
        true),
      derived,
    };
  }
  if (sodiumMg <= 600) {
    return {
      contribution: makeContribution('NUT_SODIUM_03', field, sodiumMg, 600, 'mg/100g',
        `Sodium: ${sodiumMg.toFixed(1)} mg/100 g${derivedNote} — high band (> 300–600 mg). −4 points.`,
        true),
      derived,
    };
  }
  if (sodiumMg <= 1000) {
    return {
      contribution: makeContribution('NUT_SODIUM_04', field, sodiumMg, 1000, 'mg/100g',
        `Sodium: ${sodiumMg.toFixed(1)} mg/100 g${derivedNote} — very high band (> 600–1000 mg). −8 points.`,
        true),
      derived,
    };
  }
  return {
    contribution: makeContribution('NUT_SODIUM_05', field, sodiumMg, 1000, 'mg/100g',
      `Sodium: ${sodiumMg.toFixed(1)} mg/100 g${derivedNote} — extreme band (> 1000 mg). −12 points.`,
      true),
    derived,
  };
}

// ── D. Trans Fat ────────────────────────────────────────────────
/**
 * Trans fat: MUST NOT treat missing as zero.
 * Only applies -15 when the declared value is explicitly > 0.
 * Missing trans fat is returned as a missing contribution.
 */
export function evaluateTransFat(nutrition: NormalizedNutrition): RuleContribution {
  const v = nutrition.transFat;

  if (v === undefined) {
    const def = RULE_REGISTRY['NUT_TRANSFAT_01'];
    return {
      ruleId: 'NUT_TRANSFAT_01',
      ruleVersion: def.version,
      category: def.category,
      triggeringField: 'transFat',
      observedValue: null,
      threshold: 0,
      unit: 'g/100g',
      severity: 'info',
      scoreImpact: 0,
      explanation:
        'Trans fat data is not available for this product. ' +
        'Absence of data does NOT indicate zero trans fat.',
      evidenceRef: def.evidenceRef,
      deduplicationKey: 'NUT_TRANSFAT_01',
      contributedToScore: false,
      suppressionReason: 'nutrition_value_missing',
    };
  }

  if (v > 0) {
    return makeContribution('NUT_TRANSFAT_01', 'transFat', v, 0, 'g/100g',
      `Trans fat: ${v} g/100 g — declared trans fat present. −15 points.`,
      true);
  }

  // v === 0 exactly (declared zero)
  const def = RULE_REGISTRY['NUT_TRANSFAT_01'];
  return {
    ruleId: 'NUT_TRANSFAT_01',
    ruleVersion: def.version,
    category: def.category,
    triggeringField: 'transFat',
    observedValue: 0,
    threshold: 0,
    unit: 'g/100g',
    severity: 'info',
    scoreImpact: 0,
    explanation: 'Trans fat declared as 0 g/100 g. No penalty.',
    evidenceRef: def.evidenceRef,
    deduplicationKey: 'NUT_TRANSFAT_01',
    contributedToScore: false,
    suppressionReason: 'threshold_not_met',
  };
}

// ── E. Fibre ────────────────────────────────────────────────────
/**
 * Mutually exclusive tiers:
 *   fibre >= 6 g → NUT_FIBRE_02 (+4 pts) — only this rule contributes
 *   fibre >= 3 g → NUT_FIBRE_01 (+2 pts) — only when < 6 g
 *   fibre < 3 g  → no bonus
 */
export function evaluateFibre(nutrition: NormalizedNutrition): RuleContribution {
  const v = nutrition.fiber;

  if (v === undefined) {
    return missingContribution('NUT_FIBRE_01', 'fiber');
  }

  if (v >= 6) {
    return makeContribution('NUT_FIBRE_02', 'fiber', v, 6, 'g/100g',
      `Fibre: ${v} g/100 g — excellent tier (≥ 6 g). +4 points.`,
      true);
  }
  if (v >= 3) {
    return makeContribution('NUT_FIBRE_01', 'fiber', v, 3, 'g/100g',
      `Fibre: ${v} g/100 g — good tier (≥ 3 g, < 6 g). +2 points.`,
      true);
  }

  const def = RULE_REGISTRY['NUT_FIBRE_01'];
  return {
    ruleId: 'NUT_FIBRE_01',
    ruleVersion: def.version,
    category: def.category,
    triggeringField: 'fiber',
    observedValue: v,
    threshold: 3,
    unit: 'g/100g',
    severity: 'info',
    scoreImpact: 0,
    explanation: `Fibre: ${v} g/100 g — below minimum threshold (3 g). No bonus.`,
    evidenceRef: def.evidenceRef,
    deduplicationKey: 'NUT_FIBRE_01',
    contributedToScore: false,
    suppressionReason: 'threshold_not_met',
  };
}

// ── F. Protein ──────────────────────────────────────────────────
/**
 * Mutually exclusive tiers:
 *   protein >= 10 g → NUT_PROTEIN_02 (+2 pts) — only this rule
 *   protein >= 5 g  → NUT_PROTEIN_01 (+1 pt) — only when < 10 g
 *   protein < 5 g   → no bonus
 */
export function evaluateProtein(nutrition: NormalizedNutrition): RuleContribution {
  const v = nutrition.protein;

  if (v === undefined) {
    return missingContribution('NUT_PROTEIN_01', 'protein');
  }

  if (v >= 10) {
    return makeContribution('NUT_PROTEIN_02', 'protein', v, 10, 'g/100g',
      `Protein: ${v} g/100 g — high tier (≥ 10 g). +2 points.`,
      true);
  }
  if (v >= 5) {
    return makeContribution('NUT_PROTEIN_01', 'protein', v, 5, 'g/100g',
      `Protein: ${v} g/100 g — good tier (≥ 5 g, < 10 g). +1 point.`,
      true);
  }

  const def = RULE_REGISTRY['NUT_PROTEIN_01'];
  return {
    ruleId: 'NUT_PROTEIN_01',
    ruleVersion: def.version,
    category: def.category,
    triggeringField: 'protein',
    observedValue: v,
    threshold: 5,
    unit: 'g/100g',
    severity: 'info',
    scoreImpact: 0,
    explanation: `Protein: ${v} g/100 g — below threshold (5 g). No bonus.`,
    evidenceRef: def.evidenceRef,
    deduplicationKey: 'NUT_PROTEIN_01',
    contributedToScore: false,
    suppressionReason: 'threshold_not_met',
  };
}

// ── G. Energy Density ───────────────────────────────────────────
/**
 * Mutually exclusive: a product above 550 kcal gets -4 TOTAL (not -2 then -4).
 *   energy > 550 → NUT_ENERGY_02 (-4 pts) — only this rule
 *   energy > 400 and <= 550 → NUT_ENERGY_01 (-2 pts)
 *   energy <= 400 → no penalty
 */
export function evaluateEnergy(nutrition: NormalizedNutrition): RuleContribution {
  const v = nutrition.energyKcal;

  if (v === undefined) {
    return missingContribution('NUT_ENERGY_01', 'energyKcal');
  }

  if (v > 550) {
    return makeContribution('NUT_ENERGY_02', 'energyKcal', v, 550, 'kcal/100g',
      `Energy: ${v} kcal/100 g — very energy dense (> 550 kcal). −4 points.`,
      true);
  }
  if (v > 400) {
    return makeContribution('NUT_ENERGY_01', 'energyKcal', v, 400, 'kcal/100g',
      `Energy: ${v} kcal/100 g — energy dense (> 400–550 kcal). −2 points.`,
      true);
  }

  const def = RULE_REGISTRY['NUT_ENERGY_01'];
  return {
    ruleId: 'NUT_ENERGY_01',
    ruleVersion: def.version,
    category: def.category,
    triggeringField: 'energyKcal',
    observedValue: v,
    threshold: 400,
    unit: 'kcal/100g',
    severity: 'info',
    scoreImpact: 0,
    explanation: `Energy: ${v} kcal/100 g — not energy dense (≤ 400 kcal). No penalty.`,
    evidenceRef: def.evidenceRef,
    deduplicationKey: 'NUT_ENERGY_01',
    contributedToScore: false,
    suppressionReason: 'threshold_not_met',
  };
}

/** Run all nutrition rules and return all contributions */
export function evaluateAllNutrition(nutrition: NormalizedNutrition): {
  contributions: readonly RuleContribution[];
  sodiumDerived: boolean;
} {
  const sodiumResult = evaluateSodium(nutrition);
  return {
    contributions: [
      evaluateSugars(nutrition),
      evaluateSaturatedFat(nutrition),
      sodiumResult.contribution,
      evaluateTransFat(nutrition),
      evaluateFibre(nutrition),
      evaluateProtein(nutrition),
      evaluateEnergy(nutrition),
    ],
    sodiumDerived: sodiumResult.derived,
  };
}

// Re-export version for traceability
export { RULE_ENGINE_VERSION };
