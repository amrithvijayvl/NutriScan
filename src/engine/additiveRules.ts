/**
 * NutriScan — Additive Rules Evaluator
 *
 * Scans parsed ingredients against the ADDITIVE_REGISTRY.
 *
 * Requirements:
 *  - E-numbers & INS numbers matched alongside common names.
 *  - Findings are INFORMATIONAL by default (preservatives, colours, sweeteners).
 *  - Objective evidence-based wording:
 *    • No cancer claims for nitrites/nitrates.
 *    • Non-sugar sweeteners not automatically labeled unsafe.
 *    • Sulfites flagged with allergen/asthma sensitivity threshold.
 *  - Any additive with an active regulatory restriction produces a
 *    distinct RegulatoryAlert, keeping regulatory notices separate from scoring.
 */

import type { AdditiveFinding, ParsedIngredient, RegulatoryAlert } from './types';
import { ADDITIVE_REGISTRY } from './additiveRegistry';

export function evaluateAdditives(ingredients: readonly ParsedIngredient[]): {
  readonly findings: readonly AdditiveFinding[];
  readonly regulatoryAlerts: readonly RegulatoryAlert[];
} {
  const findings: AdditiveFinding[] = [];
  const regulatoryAlerts: RegulatoryAlert[] = [];
  const matchedAdditiveIds = new Set<string>();

  if (ingredients.length === 0) {
    return { findings, regulatoryAlerts };
  }

  for (const ing of ingredients) {
    const normalized = ing.normalized;

    for (const def of ADDITIVE_REGISTRY) {
      if (matchedAdditiveIds.has(def.id)) continue;

      let matched = false;

      // 1. Direct alias match
      for (const alias of def.aliases) {
        if (normalized === alias || normalized.includes(alias)) {
          matched = true;
          break;
        }
      }

      if (matched) {
        matchedAdditiveIds.add(def.id);

        const isRegConcern = Boolean(def.regulatoryAlert);

        findings.push({
          code: def.code,
          name: def.name,
          functionalClass: def.functionalClass,
          severity: isRegConcern ? 'medium' : 'info',
          description: def.description,
          evidenceClassification: def.evidenceClassification,
          detectedFrom: ing.raw,
          isRegulatoryConcern: isRegConcern,
        });

        // If this additive has a documented regulatory alert in specific jurisdictions
        if (def.regulatoryAlert) {
          regulatoryAlerts.push({
            ruleId: 'REG_ADDITIVE_ALERT',
            ingredientIdentifier: def.id,
            aliases: [...def.aliases],
            ...def.regulatoryAlert,
          });
        }
      }
    }
  }

  return { findings, regulatoryAlerts };
}
