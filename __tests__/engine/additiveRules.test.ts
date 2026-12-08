/**
 * NutriScan — Additive Rules Tests
 *
 * Verifies:
 * - Additive registry contains names, aliases, and INS/E-numbers
 * - Functional classes (preservatives, colours, sweeteners, etc.)
 * - Regulatory jurisdiction representation (e.g. Titanium dioxide EU vs US)
 * - Preservative and colour presence are informational by default
 * - Non-sugar sweeteners not automatically labeled unsafe
 * - Nitrite/nitrate detection does not create unproven cancer claims
 * - Sulfite alerts are evidence-based
 * - Regulatory actions are reported separately
 */

import { evaluateAdditives } from '../../src/engine/additiveRules';
import { parseIngredients } from '../../src/engine/ingredientRules';
import { ADDITIVE_REGISTRY } from '../../src/engine/additiveRegistry';

describe('Additive Rules Evaluator', () => {
  it('contains comprehensive registry with names, codes, and functional classes', () => {
    expect(ADDITIVE_REGISTRY.length).toBeGreaterThanOrEqual(10);
    const e171 = ADDITIVE_REGISTRY.find((a) => a.code === 'E171');
    expect(e171).toBeDefined();
    expect(e171?.functionalClass).toBe('colour');
    expect(e171?.aliases).toContain('ins 171');
  });

  it('detects titanium dioxide (E171) and produces a jurisdiction-specific regulatory alert (EU)', () => {
    const ingredients = parseIngredients('Sugar, Titanium dioxide (E171), Palm oil');
    const { findings, regulatoryAlerts } = evaluateAdditives(ingredients);

    const finding = findings.find((f) => f.code === 'E171');
    expect(finding).toBeDefined();
    expect(finding?.name).toBe('Titanium dioxide');
    expect(finding?.isRegulatoryConcern).toBe(true);

    const regAlert = regulatoryAlerts.find((r) => r.ingredientIdentifier === 'ADD_TITANIUM_DIOXIDE');
    expect(regAlert).toBeDefined();
    expect(regAlert?.jurisdiction).toContain('European Union');
    expect(regAlert?.authoritativeSource).toContain('Regulation (EU) 2022/63');
  });

  it('detects sodium nitrite (E250) factually without unscientific cancer claims', () => {
    const ingredients = parseIngredients('Pork, Water, Salt, Sodium nitrite');
    const { findings, regulatoryAlerts } = evaluateAdditives(ingredients);

    const nitrite = findings.find((f) => f.name.includes('nitrite'));
    expect(nitrite).toBeDefined();
    expect(nitrite?.functionalClass).toBe('preservative');
    expect(nitrite?.severity).toBe('info');
    expect(nitrite?.description.toLowerCase()).not.toContain('causes cancer');
    expect(nitrite?.description.toLowerCase()).toContain('preservative');
    expect(regulatoryAlerts).toHaveLength(0); // Standard preservative, not banned
  });

  it('detects tartrazine (E102 / Yellow 5) as informational artificial colour', () => {
    const ingredients = parseIngredients('Water, Sugar, Yellow 5 (Tartrazine), Citric acid');
    const { findings } = evaluateAdditives(ingredients);

    const tartrazine = findings.find((f) => f.code === 'E102');
    expect(tartrazine).toBeDefined();
    expect(tartrazine?.functionalClass).toBe('colour');
    expect(tartrazine?.severity).toBe('info');
  });

  it('detects non-sugar sweeteners objectively without labeling them unsafe', () => {
    const ingredients = parseIngredients('Carbonated water, Aspartame, Acesulfame potassium');
    const { findings } = evaluateAdditives(ingredients);

    const aspartame = findings.find((f) => f.code === 'E951');
    const aceK = findings.find((f) => f.code === 'E950');

    expect(aspartame).toBeDefined();
    expect(aspartame?.functionalClass).toBe('sweetener');
    expect(aspartame?.description).not.toContain('unsafe');
    expect(aspartame?.description).toContain('sweetener');

    expect(aceK).toBeDefined();
    expect(aceK?.functionalClass).toBe('sweetener');
  });

  it('detects sulfites and provides evidence-based sensitivity warning', () => {
    const ingredients = parseIngredients('Dried apricots, Preservative: sulfur dioxide');
    const { findings } = evaluateAdditives(ingredients);

    const sulfite = findings.find((f) => f.code === 'E220');
    expect(sulfite).toBeDefined();
    expect(sulfite?.description).toContain('sensitive asthmatic individuals');
    expect(sulfite?.evidenceClassification).toContain('FDA 21 CFR 101.100');
  });

  it('handles E-numbers and INS numbers in ingredients text', () => {
    const ingredients = parseIngredients('Flour, INS 621, E202, E320');
    const { findings } = evaluateAdditives(ingredients);

    expect(findings.some((f) => f.code === 'E621')).toBe(true); // MSG
    expect(findings.some((f) => f.code === 'E202')).toBe(true); // Potassium sorbate
    expect(findings.some((f) => f.code === 'E320')).toBe(true); // BHA
  });
});
