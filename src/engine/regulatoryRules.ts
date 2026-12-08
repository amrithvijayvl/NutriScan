/**
 * NutriScan — Regulatory Alerts
 *
 * Regulatory findings are kept SEPARATE from the nutrition score.
 * A regulatory record requires: ingredient ID, jurisdiction, status,
 * authoritative source, and last-verified date.
 *
 * Rules:
 *  • No global banned=true flag.
 *  • Jurisdiction must be specified.
 *  • Regulatory action does not imply direct human health causation.
 *  • If jurisdiction, status, or source cannot be verified → show as unverified.
 *  • PHO triggers a regulatory alert in addition to its nutrition finding.
 */
import type { RegulatoryAlert, ParsedIngredient } from './types';
import { PHO_ALIASES } from './ingredientRules';

/** Regulatory record for partially hydrogenated oils */
const PHO_REGULATORY_RECORD: Omit<RegulatoryAlert, 'ruleId' | 'ingredientIdentifier' | 'aliases' | 'explanation' | 'verified'> = {
  jurisdiction: 'United States (FDA)',
  regulatoryStatus: 'Prohibited (GRAS status revoked)',
  applicableCategory: 'All food products',
  conditionsOfUse: 'No longer Generally Recognized as Safe (GRAS)',
  limit: 'Zero — not permitted in food',
  effectiveDate: '2018-06-18',
  complianceDate: '2021-01-01',
  authoritativeSource: 'FDA 21 CFR 101 / Federal Register Vol. 80, No. 116',
  evidenceClassification: 'Regulatory determination',
  lastVerifiedDate: '2024-01-01',
};

function hasIngredientMatch(ingredients: readonly ParsedIngredient[], aliases: ReadonlySet<string>): {
  found: boolean;
  matchedRaw: string;
} {
  for (const ing of ingredients) {
    const n = ing.normalized;
    if (aliases.has(n)) return { found: true, matchedRaw: ing.raw };
    for (const alias of aliases) {
      if (n.includes(alias)) return { found: true, matchedRaw: ing.raw };
    }
  }
  return { found: false, matchedRaw: '' };
}

export function evaluateRegulatoryAlerts(
  ingredients: readonly ParsedIngredient[],
): readonly RegulatoryAlert[] {
  const alerts: RegulatoryAlert[] = [];

  if (ingredients.length === 0) return alerts;

  // ── PHO Regulatory Alert ────────────────────────────────────────
  const pho = hasIngredientMatch(ingredients, PHO_ALIASES);
  if (pho.found) {
    alerts.push({
      ruleId: 'REG_PHO_RESTRICTED',
      ingredientIdentifier: 'partially-hydrogenated-oil',
      aliases: [...PHO_ALIASES],
      ...PHO_REGULATORY_RECORD,
      explanation:
        `Partially hydrogenated oil ("${pho.matchedRaw}") detected. ` +
        'PHO has had its GRAS status revoked by the FDA (effective 2018, compliance deadline 2021) ' +
        'and is prohibited in food products sold in the United States. ' +
        'Regulatory status may differ in other jurisdictions.',
      verified: true,
    });
  }

  return alerts;
}
