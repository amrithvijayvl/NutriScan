/**
 * NutriScan — Score Calculator Tests
 *
 * Verifies:
 * - Deterministic arithmetic
 * - Negative cap (-60)
 * - Positive cap (+15)
 * - Clamping to [0, 100]
 * - Missing/Invalid data handling (null score)
 */

import {
  calculateGeneralScore,
  buildScoreBreakdown,
  getTopReasons,
} from '../../src/engine/scoreCalculator';
import type { RuleContribution } from '../../src/engine/types';

function mockContribution(
  ruleId: string,
  impact: number,
  contributedToScore: boolean = true,
): RuleContribution {
  return {
    ruleId: ruleId as any,
    ruleVersion: '1.0.0',
    category: 'nutrition',
    triggeringField: 'test',
    observedValue: 10,
    threshold: 5,
    unit: 'g',
    severity: impact < 0 ? 'high' : 'info',
    scoreImpact: impact,
    explanation: `Test reason for ${ruleId}`,
    evidenceRef: 'test',
    deduplicationKey: ruleId,
    contributedToScore,
  };
}

describe('Score Calculator', () => {
  it('returns baseline 100 with zero contributions', () => {
    const score = calculateGeneralScore([], 'HIGH');
    const breakdown = buildScoreBreakdown([]);
    expect(score).toBe(100);
    expect(breakdown.cappedNegativeContribution).toBe(0);
    expect(breakdown.cappedPositiveContribution).toBe(0);
  });

  it('caps negative contributions at -60', () => {
    const contributions: RuleContribution[] = [
      mockContribution('NUT_SUGAR_04', -25),
      mockContribution('NUT_SATFAT_04', -25),
      mockContribution('NUT_SODIUM_05', -25), // sum = -75
    ];

    const score = calculateGeneralScore(contributions, 'HIGH');
    const breakdown = buildScoreBreakdown(contributions);

    expect(breakdown.rawNegativeSum).toBe(-75);
    expect(breakdown.cappedNegativeContribution).toBe(-60);
    expect(score).toBe(40); // 100 - 60
  });

  it('caps positive contributions at +15', () => {
    const contributions: RuleContribution[] = [
      mockContribution('NUT_FIBRE_02', +10),
      mockContribution('NUT_PROTEIN_02', +10), // sum = +20
    ];

    const score = calculateGeneralScore(contributions, 'HIGH');
    const breakdown = buildScoreBreakdown(contributions);

    expect(breakdown.rawPositiveSum).toBe(20);
    expect(breakdown.cappedPositiveContribution).toBe(15);
    expect(score).toBe(100); // 100 + 15 clamped to 100
  });

  it('correctly balances negative and positive impacts within caps', () => {
    const contributions: RuleContribution[] = [
      mockContribution('NUT_SUGAR_03', -10),
      mockContribution('NUT_FIBRE_01', +5),
    ];

    const score = calculateGeneralScore(contributions, 'HIGH');
    const breakdown = buildScoreBreakdown(contributions);

    expect(breakdown.cappedNegativeContribution).toBe(-10);
    expect(breakdown.cappedPositiveContribution).toBe(5);
    expect(score).toBe(95); // 100 - 10 + 5
  });

  it('calculates expected score for checklist test case: -31 negative, +6 positive -> 75', () => {
    const contributions: RuleContribution[] = [
      mockContribution('NUT_SUGAR_04', -12),
      mockContribution('NUT_SATFAT_04', -12),
      mockContribution('ING_SUGAR_PRESENT', -3),
      mockContribution('ING_SUGAR_TOP3', -3),
      mockContribution('ING_REFINED_GRAIN', -1), // sum negative = -31
      mockContribution('NUT_FIBRE_02', +4),
      mockContribution('ING_WHOLE_GRAIN', +2),   // sum positive = +6
    ];

    const score = calculateGeneralScore(contributions, 'HIGH');
    const breakdown = buildScoreBreakdown(contributions);

    expect(breakdown.rawNegativeSum).toBe(-31);
    expect(breakdown.cappedNegativeContribution).toBe(-31);
    expect(breakdown.rawPositiveSum).toBe(6);
    expect(breakdown.cappedPositiveContribution).toBe(6);
    expect(score).toBe(75); // 100 - 31 + 6 = 75
  });

  it('ignores unapplied (suppressed/informational) contributions in score sum', () => {
    const contributions: RuleContribution[] = [
      mockContribution('NUT_SUGAR_03', -10, true),
      mockContribution('ING_SODIUM_INFO', -15, false), // unapplied
      mockContribution('NUT_FIBRE_01', +5, true),
    ];

    const score = calculateGeneralScore(contributions, 'HIGH');
    const breakdown = buildScoreBreakdown(contributions);

    expect(breakdown.cappedNegativeContribution).toBe(-10);
    expect(breakdown.cappedPositiveContribution).toBe(5);
    expect(score).toBe(95);
  });

  it('clamps final score to minimum 0', () => {
    const contributions: RuleContribution[] = [
      mockContribution('EXTREME_1', -50),
      mockContribution('EXTREME_2', -50),
    ];
    const score = calculateGeneralScore(contributions, 'HIGH');
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });

  it('returns null score when confidence is INVALID', () => {
    const contributions: RuleContribution[] = [mockContribution('NUT_SUGAR_03', -10)];
    const score = calculateGeneralScore(contributions, 'INVALID');
    expect(score).toBeNull();
  });

  it('sorts top reasons by magnitude', () => {
    const contributions: RuleContribution[] = [
      mockContribution('NUT_SUGAR_02', -2),
      mockContribution('NUT_SUGAR_04', -12),
      mockContribution('NUT_SODIUM_03', -4),
    ];
    const topNegative = getTopReasons(contributions, 'negative', 2);
    expect(topNegative).toHaveLength(2);
    expect(topNegative[0]?.ruleId).toBe('NUT_SUGAR_04');
    expect(topNegative[1]?.ruleId).toBe('NUT_SODIUM_03');
  });
});
