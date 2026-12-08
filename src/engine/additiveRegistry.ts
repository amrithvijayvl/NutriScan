/**
 * NutriScan — Additive Registry
 *
 * Authoritative registry of food additives with:
 *  - E-numbers & INS numbers
 *  - Common names & alias variants
 *  - Functional classes (preservatives, colours, sweeteners, emulsifiers, etc.)
 *  - Evidence-based classification
 *  - Jurisdiction-specific regulatory status
 *
 * Clinical & Regulatory Safeguards:
 *  - Preservatives and colours are INFORMATIONAL by default (scoreImpact = 0).
 *  - Non-sugar sweeteners are NOT automatically labeled unsafe.
 *  - Nitrites/nitrates do NOT automatically generate unvalidated cancer claims;
 *    they are documented factually for antimicrobial/curing function.
 *  - Sulfite alerts are evidence-based regarding hypersensitivity/asthma thresholds.
 *  - Regulatory prohibitions (e.g. Titanium dioxide in EU) are reported
 *    via regulatory alerts with jurisdiction specified, NEVER as worldwide blanket bans.
 */

import type { RegulatoryAlert } from './types';

export type AdditiveFunctionalClass =
  | 'preservative'
  | 'colour'
  | 'sweetener'
  | 'emulsifier'
  | 'flavour_enhancer'
  | 'antioxidant'
  | 'acidity_regulator'
  | 'stabilizer';

export interface AdditiveDefinition {
  readonly id: string;
  readonly code?: string;       // e.g. 'E171'
  readonly insNumber?: string;  // e.g. '171'
  readonly name: string;
  readonly aliases: readonly string[];
  readonly functionalClass: AdditiveFunctionalClass;
  readonly description: string;
  readonly evidenceClassification: string;
  /** If this additive has active restrictions in specific jurisdictions */
  readonly regulatoryAlert?: Omit<RegulatoryAlert, 'ruleId' | 'ingredientIdentifier' | 'aliases'>;
}

export const ADDITIVE_REGISTRY: readonly AdditiveDefinition[] = [
  // ── 1. Titanium Dioxide (E171) ──────────────────────────────────
  {
    id: 'ADD_TITANIUM_DIOXIDE',
    code: 'E171',
    insNumber: '171',
    name: 'Titanium dioxide',
    aliases: ['titanium dioxide', 'e171', 'e-171', 'ins 171', 'ins171', 'ci 77891'],
    functionalClass: 'colour',
    description: 'White mineral colouring agent used to impart opacity.',
    evidenceClassification: 'EFSA review 2021 / FDA 21 CFR 73.575',
    regulatoryAlert: {
      jurisdiction: 'European Union (EFSA)',
      regulatoryStatus: 'Prohibited as food additive since 2022 (Regulation EU 2022/63)',
      applicableCategory: 'Food products in the EU',
      conditionsOfUse: 'Banned in EU; still permitted with limits in US and other jurisdictions',
      authoritativeSource: 'Commission Regulation (EU) 2022/63 / EFSA Journal 2021;19(5):6585',
      evidenceClassification: 'Regulatory determination (EU)',
      lastVerifiedDate: '2024-01-01',
      explanation:
        'Titanium dioxide (E171) is no longer permitted as a food additive in the European Union following an EFSA review regarding particle accumulation. It remains permitted within limits in the United States (FDA 21 CFR 73.575).',
      verified: true,
    },
  },

  // ── 2. Sodium Nitrite (E250) & Sodium Nitrate (E251) ───────────
  {
    id: 'ADD_SODIUM_NITRITE',
    code: 'E250',
    insNumber: '250',
    name: 'Sodium nitrite',
    aliases: ['sodium nitrite', 'e250', 'e-250', 'ins 250', 'ins250', 'curing salt'],
    functionalClass: 'preservative',
    description: 'Preservative and curing agent used in processed meats to inhibit Clostridium botulinum and preserve colour.',
    evidenceClassification: 'Codex Alimentarius / EFSA 2017 Opinion',
  },
  {
    id: 'ADD_SODIUM_NITRATE',
    code: 'E251',
    insNumber: '251',
    name: 'Sodium nitrate',
    aliases: ['sodium nitrate', 'e251', 'e-251', 'ins 251', 'ins251', 'chile saltpeter'],
    functionalClass: 'preservative',
    description: 'Preservative and colour fixative used in cured and fermented meats.',
    evidenceClassification: 'Codex Alimentarius / EFSA 2017 Opinion',
  },

  // ── 3. Tartrazine (E102) ───────────────────────────────────────
  {
    id: 'ADD_TARTRAZINE',
    code: 'E102',
    insNumber: '102',
    name: 'Tartrazine',
    aliases: ['tartrazine', 'fd&c yellow no 5', 'yellow 5', 'e102', 'e-102', 'ins 102', 'ins102', 'ci 19140'],
    functionalClass: 'colour',
    description: 'Synthetic lemon yellow azo dye used in foods and beverages. Subject to warning label in EU regarding activity/attention in children.',
    evidenceClassification: 'Regulation (EC) No 1333/2008 Annex V / FDA 21 CFR 74.705',
  },

  // ── 4. Non-Sugar Sweeteners ────────────────────────────────────
  {
    id: 'ADD_ASPARTAME',
    code: 'E951',
    insNumber: '951',
    name: 'Aspartame',
    aliases: ['aspartame', 'e951', 'e-951', 'ins 951', 'ins951', 'nutrasweet', 'equal'],
    functionalClass: 'sweetener',
    description: 'Intense low-calorie sweetener. Contains phenylalanine (requires warning for individuals with phenylketonuria/PKU).',
    evidenceClassification: 'WHO/JECFA 2023 / FDA 21 CFR 172.804',
  },
  {
    id: 'ADD_SUCRALOSE',
    code: 'E955',
    insNumber: '955',
    name: 'Sucralose',
    aliases: ['sucralose', 'e955', 'e-955', 'ins 955', 'ins955', 'splenda'],
    functionalClass: 'sweetener',
    description: 'Zero-calorie artificial sweetener derived from sucrose.',
    evidenceClassification: 'FDA 21 CFR 172.831 / EFSA ANS Panel 2017',
  },
  {
    id: 'ADD_ACESULFAME_K',
    code: 'E950',
    insNumber: '950',
    name: 'Acesulfame potassium',
    aliases: ['acesulfame potassium', 'acesulfame k', 'ace-k', 'e950', 'e-950', 'ins 950', 'ins950'],
    functionalClass: 'sweetener',
    description: 'Calorie-free sugar substitute frequently blended with other sweeteners.',
    evidenceClassification: 'FDA 21 CFR 172.800 / JECFA',
  },

  // ── 5. Sulfites ────────────────────────────────────────────────
  {
    id: 'ADD_SULFUR_DIOXIDE',
    code: 'E220',
    insNumber: '220',
    name: 'Sulfur dioxide / Sulfites',
    aliases: [
      'sulfur dioxide', 'sulphur dioxide', 'e220', 'e-220', 'ins 220', 'ins220',
      'sodium sulfite', 'sodium bisulfite', 'sodium metabisulfite', 'e221', 'e222', 'e223',
      'potassium metabisulfite', 'e224', 'potassium sulfite', 'e228',
    ],
    functionalClass: 'preservative',
    description: 'Antimicrobial and antioxidant preservative. Declared allergen because it can trigger bronchospasm in sensitive asthmatic individuals (> 10 mg/kg threshold).',
    evidenceClassification: 'FDA 21 CFR 101.100 / EU FIC Regulation No 1169/2011',
  },

  // ── 6. Monosodium Glutamate (MSG) ──────────────────────────────
  {
    id: 'ADD_MSG',
    code: 'E621',
    insNumber: '621',
    name: 'Monosodium glutamate',
    aliases: ['monosodium glutamate', 'msg', 'e621', 'e-621', 'ins 621', 'ins621', 'sodium glutamate'],
    functionalClass: 'flavour_enhancer',
    description: 'Sodium salt of glutamic acid used to impart umami flavour.',
    evidenceClassification: 'FDA GRAS / JECFA',
  },

  // ── 7. Antioxidants / Synthetic Preservatives ──────────────────
  {
    id: 'ADD_BHA',
    code: 'E320',
    insNumber: '320',
    name: 'Butylated hydroxyanisole (BHA)',
    aliases: ['butylated hydroxyanisole', 'bha', 'e320', 'e-320', 'ins 320', 'ins320'],
    functionalClass: 'antioxidant',
    description: 'Synthetic antioxidant used to prevent rancidity and oxidation of fats and oils.',
    evidenceClassification: 'Codex Stan 192-1995 / FDA 21 CFR 172.110',
  },
  {
    id: 'ADD_BHT',
    code: 'E321',
    insNumber: '321',
    name: 'Butylated hydroxytoluene (BHT)',
    aliases: ['butylated hydroxytoluene', 'bht', 'e321', 'e-321', 'ins 321', 'ins321'],
    functionalClass: 'antioxidant',
    description: 'Synthetic antioxidant used to preserve freshness and retard fat rancidity.',
    evidenceClassification: 'Codex Stan 192-1995 / FDA 21 CFR 172.115',
  },

  // ── 8. Common Mild Preservatives ───────────────────────────────
  {
    id: 'ADD_POTASSIUM_SORBATE',
    code: 'E202',
    insNumber: '202',
    name: 'Potassium sorbate',
    aliases: ['potassium sorbate', 'e202', 'e-202', 'ins 202', 'ins202', 'sorbic acid', 'e200'],
    functionalClass: 'preservative',
    description: 'Widely used antifungal and antimicrobial preservative with established safety profile.',
    evidenceClassification: 'FDA GRAS (21 CFR 182.3640) / EFSA 2015',
  },
  {
    id: 'ADD_SODIUM_BENZOATE',
    code: 'E211',
    insNumber: '211',
    name: 'Sodium benzoate',
    aliases: ['sodium benzoate', 'e211', 'e-211', 'ins 211', 'ins211', 'benzoic acid', 'e210'],
    functionalClass: 'preservative',
    description: 'Common antimicrobial preservative active in acidic foods and beverages.',
    evidenceClassification: 'FDA GRAS (21 CFR 184.1733) / EFSA 2016',
  },
];
