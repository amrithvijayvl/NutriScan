/**
 * NutriScan — Rule Engine Domain Types
 *
 * All types used by the evaluation engine.
 * The engine is independent of React Native — these types have no UI dependencies.
 *
 * Design rules:
 *  • Every field that can be missing is explicitly typed as optional or null.
 *  • No implicit defaults. Absence is different from zero.
 *  • Score is only ever calculated from contributions — never stored in UI state.
 */

// ── Rule Metadata ───────────────────────────────────────────────

/** All valid rule identifier strings */
export type RuleId =
  // Nutrition
  | 'NUT_SUGAR_01'
  | 'NUT_SUGAR_02'
  | 'NUT_SUGAR_03'
  | 'NUT_SUGAR_04'
  | 'NUT_SATFAT_01'
  | 'NUT_SATFAT_02'
  | 'NUT_SATFAT_03'
  | 'NUT_SATFAT_04'
  | 'NUT_SODIUM_01'
  | 'NUT_SODIUM_02'
  | 'NUT_SODIUM_03'
  | 'NUT_SODIUM_04'
  | 'NUT_SODIUM_05'
  | 'NUT_TRANSFAT_01'
  | 'NUT_FIBRE_01'
  | 'NUT_FIBRE_02'
  | 'NUT_PROTEIN_01'
  | 'NUT_PROTEIN_02'
  | 'NUT_ENERGY_01'
  | 'NUT_ENERGY_02'
  // Ingredient
  | 'ING_SUGAR_PRESENT'
  | 'ING_SUGAR_TOP3'
  | 'ING_REFINED_GRAIN'
  | 'ING_REFINED_GRAIN_TOP3'
  | 'ING_WHOLE_GRAIN'
  | 'ING_LEGUME'
  | 'ING_NUT_SEED'
  | 'ING_PHO'
  | 'ING_SWEETENING_SYRUP'
  | 'ING_HIGH_SODIUM_SOURCE'
  // Data quality
  | 'DQ_NO_INGREDIENTS'
  | 'DQ_MISSING_CORE_NUTRIENTS'
  | 'DQ_OCR_LOW_CONFIDENCE'
  | 'DQ_NUMERIC_AMBIGUITY'
  | 'DQ_IMPOSSIBLE_RELATION'
  | 'DQ_SOURCE_STALE'
  | 'DQ_UNIT_MISMATCH'
  // Health patterns
  | 'HP_HIGH_SUGAR_LOW_FIBRE'
  | 'HP_HIGH_SODIUM'
  | 'HP_HIGH_SATFAT'
  | 'HP_TRANS_FAT_OR_PHO'
  | 'HP_LOW_FIBRE'
  | 'HP_ENERGY_DENSE_LOW_FIBRE'
  | 'HP_MULTI_PROCESSED_SIGNAL'
  // Dietary screening
  | 'DIET_VEGAN'
  | 'DIET_VEGETARIAN'
  | 'DIET_GLUTEN'
  | 'DIET_DAIRY'
  | 'DIET_EGG'
  | 'DIET_PEANUT'
  | 'DIET_TREE_NUT'
  | 'DIET_SOY'
  // Profile — Diabetes
  | 'PROF_DIA_SUGAR_HIGH'
  | 'PROF_DIA_SUGAR_VERY_HIGH'
  | 'PROF_DIA_ADDED_SUGAR'
  | 'PROF_DIA_SSB'
  | 'PROF_DIA_REFINED_CARB'
  | 'PROF_DIA_LOW_FIBRE'
  | 'PROF_DIA_HIGH_CARB_LOW_FIBRE'
  | 'PROF_DIA_HIGHLY_PROCESSED'
  // Profile — Blood Pressure
  | 'PROF_BP_SODIUM_HIGH'
  | 'PROF_BP_SODIUM_VERY_HIGH'
  | 'PROF_BP_SODIUM_EXTREME'
  | 'PROF_BP_SALT_HIGH'
  | 'PROF_BP_SODIUM_SOURCE'
  | 'PROF_BP_PROCESSED_HIGH_SODIUM'
  // Profile — Cholesterol
  | 'PROF_CHOL_SATFAT_HIGH'
  | 'PROF_CHOL_SATFAT_VERY_HIGH'
  | 'PROF_CHOL_TRANSFAT'
  | 'PROF_CHOL_LOW_FIBRE'
  | 'PROF_CHOL_PALM_COCONUT'
  | 'PROF_CHOL_PROCESSED_MEAT'
  | 'PROF_CHOL_DIETARY_CHOLESTEROL'
  // Profile — Weight Management
  | 'PROF_WT_ENERGY_DENSE'
  | 'PROF_WT_VERY_ENERGY_DENSE'
  | 'PROF_WT_HIGH_SUGAR'
  | 'PROF_WT_SUGAR_SWEETENED_DRINK'
  | 'PROF_WT_LOW_FIBRE'
  | 'PROF_WT_LOW_PROTEIN_HIGH_ENERGY'
  | 'PROF_WT_NON_SUGAR_SWEETENER'
  // Regulatory
  | 'REG_PHO_RESTRICTED'
  | 'REG_ADDITIVE_ALERT'
  | 'REG_ADDITIVE_INFO';

/** Category of a rule */
export type RuleCategory =
  | 'nutrition'
  | 'ingredient'
  | 'dataQuality'
  | 'healthPattern'
  | 'dietary'
  | 'profileDiabetes'
  | 'profileBloodPressure'
  | 'profileCholesterol'
  | 'profileWeight'
  | 'regulatory';

/** Severity of a finding */
export type Severity = 'high' | 'medium' | 'low' | 'info';

// ── Input Product Model ─────────────────────────────────────────

/**
 * Normalized nutrition values for engine input.
 * All values are per 100g (solid) or per 100ml (liquid).
 * undefined = data not present (never treated as 0).
 */
export interface NormalizedNutrition {
  readonly energyKcal?: number;
  readonly fat?: number;
  readonly saturatedFat?: number;
  readonly transFat?: number; // May not be in OFf — requires explicit check
  readonly carbohydrates?: number;
  readonly sugars?: number;
  readonly fiber?: number;
  readonly protein?: number;
  readonly salt?: number;   // g/100g
  readonly sodium?: number; // mg/100g — sodium = salt * 400 if derived
}

/** Structured ingredient entry after tokenization */
export interface ParsedIngredient {
  readonly raw: string;           // Original text token
  readonly normalized: string;    // Lowercased, trimmed, punctuation removed
  readonly position: number;      // 0-indexed position in list
}

/**
 * Canonical product input for the engine.
 * The engine does not touch the raw OFf Product — it works only from this.
 */
export interface EngineProductInput {
  readonly barcode: string;
  readonly name?: string;
  readonly brand?: string;
  /** Is this product a beverage? Affects some threshold interpretations. */
  readonly isBeverage?: boolean;
  readonly nutrition: NormalizedNutrition;
  /** Parsed, ordered ingredient list. Empty array = no ingredients at all. */
  readonly ingredients: readonly ParsedIngredient[];
  /** Raw ingredients text (preserved for auditability) */
  readonly ingredientsText?: string;
  /** Allergen tags from API (cleaned strings) */
  readonly allergens: readonly string[];
  /** Seconds since the data was last updated (undefined = unknown) */
  readonly dataAgeSeconds?: number;
  /** Data source identifier */
  readonly dataSource: string;
  /** ISO timestamp when evaluation was requested */
  readonly evaluatedAt: string;
}

// ── Rule Contribution Ledger ────────────────────────────────────

/** Why a contribution was suppressed in the ledger */
export type DeduplicationReason =
  | 'superseded_by_higher_tier'     // e.g., energy > 550 supersedes > 400
  | 'cap_applied'                   // contribution capped at boundary
  | 'ingredient_already_penalized'  // repeated alias deduplicated
  | 'nutrition_value_missing'       // field was undefined
  | 'threshold_not_met'             // value was in lowest band (0 impact)
  | 'policy_suppressed';            // explicit overlap policy suppressed this

/**
 * A single evaluated rule contribution.
 * Every matched or evaluated rule must produce one of these.
 */
export interface RuleContribution {
  readonly ruleId: RuleId;
  readonly ruleVersion: string;
  readonly category: RuleCategory;
  /** Which field or ingredient triggered this rule */
  readonly triggeringField: string;
  /** The observed value (numeric or string) */
  readonly observedValue: number | string | null;
  /** The threshold that was compared against */
  readonly threshold: number | string | null;
  /** Unit of the observed value */
  readonly unit: string;
  readonly severity: Severity;
  /** Points added to the score (negative = penalty, positive = bonus, 0 = informational) */
  readonly scoreImpact: number;
  readonly explanation: string;
  /** Reference to specification section or evidence */
  readonly evidenceRef: string;
  /**
   * Key used for deduplication. Two contributions with the same key
   * will be reconciled by the ledger — only one will contribute.
   */
  readonly deduplicationKey: string;
  /** Whether this contribution was included in the final score */
  readonly contributedToScore: boolean;
  /** Reason it was not included (when contributedToScore is false) */
  readonly suppressionReason?: DeduplicationReason;
}

// ── Data Quality ────────────────────────────────────────────────

export type DataQualityFlag =
  | 'DQ_NO_INGREDIENTS'
  | 'DQ_MISSING_CORE_NUTRIENTS'
  | 'DQ_NUMERIC_AMBIGUITY'
  | 'DQ_IMPOSSIBLE_RELATION'
  | 'DQ_SOURCE_STALE'
  | 'DQ_UNIT_MISMATCH'
  | 'DQ_NEGATIVE_VALUE';

export interface DataQualityIssue {
  readonly flag: DataQualityFlag;
  readonly field: string;
  readonly detail: string;
  readonly severity: Severity;
}

/** Overall data confidence level */
export type DataConfidence = 'HIGH' | 'MEDIUM' | 'LOW' | 'INVALID';

export interface DataQualityResult {
  readonly confidence: DataConfidence;
  readonly issues: readonly DataQualityIssue[];
  /** Fraction of core nutrient fields that are present (0–1) */
  readonly coreNutrientCompleteness: number;
  /** Whether ingredient data is available for ingredient rules */
  readonly ingredientsAvailable: boolean;
}

// ── Dietary Screening ───────────────────────────────────────────

export type DietaryCategory =
  | 'vegan'
  | 'vegetarian'
  | 'gluten'
  | 'dairy'
  | 'egg'
  | 'peanut'
  | 'treeNut'
  | 'soy';

export type DietaryScreeningResult = 'MATCH' | 'MISMATCH' | 'ALERT' | 'UNKNOWN';

export interface DietaryFinding {
  readonly category: DietaryCategory;
  readonly result: DietaryScreeningResult;
  readonly explanation: string;
  /** Ingredients or allergens that triggered this finding */
  readonly evidence: readonly string[];
}

// ── Additive Findings ───────────────────────────────────────────

export interface AdditiveFinding {
  readonly code?: string;
  readonly name: string;
  readonly functionalClass: string;
  readonly severity: Severity;
  readonly description: string;
  readonly evidenceClassification: string;
  readonly detectedFrom: string;
  readonly isRegulatoryConcern: boolean;
}

// ── Regulatory Alerts ───────────────────────────────────────────

export interface RegulatoryAlert {
  readonly ruleId: RuleId;
  readonly ingredientIdentifier: string;
  readonly aliases: readonly string[];
  readonly jurisdiction: string;
  readonly regulatoryStatus: string;
  readonly applicableCategory?: string;
  readonly conditionsOfUse?: string;
  readonly limit?: string;
  readonly effectiveDate?: string;
  readonly complianceDate?: string;
  readonly authoritativeSource: string;
  readonly evidenceClassification: string;
  readonly lastVerifiedDate: string;
  readonly explanation: string;
  /** True only when jurisdiction, status, and source are all verified */
  readonly verified: boolean;
}

// ── Health Patterns ─────────────────────────────────────────────

export interface HealthPatternFinding {
  readonly ruleId: RuleId;
  readonly label: string;
  readonly severity: Severity;
  readonly explanation: string;
  /** Evidence fields/values that triggered this pattern */
  readonly evidence: readonly string[];
  /**
   * Pattern rules do NOT add to the score unless their score impact is
   * explicitly defined. For patterns, scoreImpact is always 0 unless
   * spec defines otherwise.
   */
  readonly scoreImpact: 0;
}

// ── Profile Rules ───────────────────────────────────────────────

export type HealthProfile =
  | 'general'
  | 'diabetes'
  | 'highBloodPressure'
  | 'highCholesterol'
  | 'weightManagement';

export interface ProfileFinding {
  readonly ruleId: RuleId;
  readonly profile: HealthProfile;
  readonly label: string;
  readonly severity: Severity;
  readonly explanation: string;
  readonly evidence: readonly string[];
}

// ── Score Bands ─────────────────────────────────────────────────

export type ScoreBandKey = 'high' | 'moderate' | 'lower' | 'low';

export interface ScoreBandConfig {
  readonly key: ScoreBandKey;
  readonly minScore: number;
  readonly maxScore: number;
  readonly label: string;
  readonly colorHex: string;
  readonly textColorHex: string;
}

// ── Final Evaluation Result ─────────────────────────────────────

/**
 * The complete, immutable result of running the engine on a product.
 * This is the single source of truth for the UI — all displays are
 * derived from this object.
 */
export interface EvaluationResult {
  readonly barcode: string;
  readonly evaluatedAt: string;
  readonly ruleEngineVersion: string;
  readonly dataSource: string;

  /** Validated data quality assessment (run before scoring) */
  readonly dataQuality: DataQualityResult;

  /**
   * General Score (0–100).
   * Only present when confidence is HIGH or MEDIUM (with caveats).
   * null when confidence is INVALID or too low to score.
   */
  readonly generalScore: number | null;

  /**
   * The score band for the general score.
   * null when generalScore is null.
   */
  readonly scoreBand: ScoreBandConfig | null;

  /**
   * The complete ledger of all rule contributions.
   * Includes both contributing and suppressed entries.
   */
  readonly contributions: readonly RuleContribution[];

  /**
   * Contributions that actually affected the score (contributedToScore = true).
   * Derived from contributions for convenience.
   */
  readonly activeContributions: readonly RuleContribution[];

  /** Sum of negative impacts before cap */
  readonly rawNegativeSum: number;
  /** Negative contribution after applying -60 cap */
  readonly cappedNegativeContribution: number;
  /** Sum of positive impacts before cap */
  readonly rawPositiveSum: number;
  /** Positive contribution after applying +15 cap */
  readonly cappedPositiveContribution: number;

  /** Health pattern findings (informational, no additional score impact) */
  readonly healthPatterns: readonly HealthPatternFinding[];

  /** Dietary screening results per category */
  readonly dietaryFindings: readonly DietaryFinding[];

  /**
   * Profile-specific findings for the selected session profile.
   * Empty array when profile is 'general'.
   */
  readonly profileFindings: readonly ProfileFinding[];

  /**
   * Session profile that was active during evaluation.
   * Always 'general' for unselected state.
   */
  readonly activeProfile: HealthProfile;

  /**
   * Personalized score — UNAVAILABLE in this version.
   * Profile numeric weights are not yet calibrated.
   * Kept as null with an explicit explanation.
   */
  readonly personalizedScore: null;
  readonly personalizedScoreUnavailableReason: string;

  /** Regulatory alerts (separate from score) */
  readonly regulatoryAlerts: readonly RegulatoryAlert[];

  /** Additive findings (informational by default) */
  readonly additiveFindings: readonly AdditiveFinding[];

  /**
   * Top reasons driving the score, derived from active contributions.
   * Ordered by absolute impact (highest first).
   */
  readonly topNegativeReasons: readonly RuleContribution[];
  readonly topPositiveReasons: readonly RuleContribution[];
}
