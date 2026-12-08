/**
 * NutriScan — Ingredient Text Editor & Correction Component
 *
 * Allows users to review, edit, and confirm scanned ingredient text:
 *  - Full editable text area
 *  - Displays parsed token stats (ingredients, additives, allergens)
 *  - Lists flagged/uncertain words for quick manual inspection
 *  - "Confirm Ingredients" button
 */
import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../ui/Button';
import { OCRConfidenceIndicator } from './OCRConfidenceIndicator';
import { parseScannedIngredients } from '../../services/ocr/ingredientOcrParser';
import type { ParsedIngredientScan } from '../../services/ocr/types';
import { colors } from '../../theme/colors';
import { fontFamily, fontSize } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

interface IngredientTextEditorProps {
  readonly initialText: string;
  readonly onConfirm: (confirmedText: string, parsedScan: ParsedIngredientScan) => void;
  readonly onRetake?: () => void;
  readonly onAddImage?: () => void;
}

export function IngredientTextEditor({
  initialText,
  onConfirm,
  onRetake,
  onAddImage,
}: IngredientTextEditorProps): React.JSX.Element {
  const [text, setText] = useState(initialText);

  // Re-parse when text changes
  const parsed = useMemo(() => {
    return parseScannedIngredients(text);
  }, [text]);

  const uncertainWords = useMemo(() => {
    return parsed.wordConfidences.filter((w) => w.isUncertain);
  }, [parsed]);

  const handleConfirm = useCallback(() => {
    if (text.trim().length > 0) {
      onConfirm(text.trim(), parsed);
    }
  }, [text, parsed, onConfirm]);

  return (
    <View style={styles.container} testID="ingredient-text-editor">
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Review Scanned Ingredients</Text>
        <Text style={styles.sectionSubtitle}>
          Check that the ingredient text matches the physical packaging. You can edit any mistakes below.
        </Text>
      </View>

      {/* Confidence Indicator */}
      <OCRConfidenceIndicator
        confidence={parsed.overallConfidence}
        level={parsed.confidenceLevel}
        uncertainWordsCount={uncertainWords.length}
      />

      {/* Summary stat chips */}
      <View style={styles.statRow}>
        <View style={styles.statChip}>
          <Ionicons name="nutrition-outline" size={14} color={colors.primary[700]} />
          <Text style={styles.statText}>{`${parsed.ingredients.length} Ingredients`}</Text>
        </View>

        {parsed.additives.length > 0 && (
          <View style={[styles.statChip, { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }]}>
            <Ionicons name="flask-outline" size={14} color="#92400E" />
            <Text style={[styles.statText, { color: '#92400E' }]}>
              {`${parsed.additives.length} Additives`}
            </Text>
          </View>
        )}

        {parsed.allergens.length > 0 && (
          <View style={[styles.statChip, { backgroundColor: '#FEE2E2', borderColor: '#FECACA' }]}>
            <Ionicons name="warning-outline" size={14} color="#991B1B" />
            <Text style={[styles.statText, { color: '#991B1B' }]}>
              {`${parsed.allergens.length} Allergens`}
            </Text>
          </View>
        )}
      </View>

      {/* Uncertain Words Panel */}
      {uncertainWords.length > 0 && (
        <View style={styles.uncertainContainer} testID="uncertain-words-panel">
          <Text style={styles.uncertainHeading}>
            Please review {uncertainWords.length} flagged word(s):
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.uncertainList}>
            {uncertainWords.map((token, idx) => (
              <View key={`${token.word}-${idx}`} style={styles.wordChip}>
                <Ionicons name="help-circle-outline" size={12} color="#B45309" />
                <Text style={styles.wordChipText}>{token.word}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Editable TextInput */}
      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Scanned Ingredients Text</Text>
        <TextInput
          style={styles.textInput}
          multiline
          numberOfLines={6}
          value={text}
          onChangeText={setText}
          placeholder="e.g. Wheat flour, sugar, palm oil, salt, leavening agent (E500)..."
          placeholderTextColor={colors.neutral[400]}
          textAlignVertical="top"
          testID="scanned-ingredients-input"
        />
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsContainer}>
        <Button
          title="Confirm Ingredients"
          onPress={handleConfirm}
          variant="primary"
          icon="checkmark-outline"
          fullWidth
          disabled={text.trim().length === 0}
          testID="confirm-ingredients-button"
        />

        <View style={styles.secondaryRow}>
          {onRetake && (
            <TouchableOpacity style={styles.secondaryButton} onPress={onRetake}>
              <Ionicons name="refresh-outline" size={16} color={colors.primary[600]} />
              <Text style={styles.secondaryButtonText}>Retake Photo</Text>
            </TouchableOpacity>
          )}

          {onAddImage && (
            <TouchableOpacity style={styles.secondaryButton} onPress={onAddImage}>
              <Ionicons name="add-circle-outline" size={16} color={colors.primary[600]} />
              <Text style={styles.secondaryButtonText}>Add Another Photo</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    gap: spacing.sm,
  },
  sectionHeader: {
    gap: 4,
  },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.md,
    color: colors.neutral[900],
  },
  sectionSubtitle: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.xs,
    color: colors.neutral[600],
    lineHeight: 18,
  },
  statRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: 2,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary[50],
    borderWidth: 1,
    borderColor: colors.primary[200],
  },
  statText: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: colors.primary[800],
  },
  uncertainContainer: {
    backgroundColor: '#FFFBEB',
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: '#FDE68A',
    gap: 4,
  },
  uncertainHeading: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: '#92400E',
  },
  uncertainList: {
    gap: 6,
    paddingVertical: 2,
  },
  wordChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  wordChipText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 11,
    color: '#78350F',
  },
  inputContainer: {
    gap: 4,
  },
  inputLabel: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
    color: colors.neutral[700],
  },
  textInput: {
    minHeight: 110,
    backgroundColor: colors.neutral[50],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.neutral[300],
    padding: spacing.sm,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.sm,
    color: colors.neutral[900],
    lineHeight: 20,
  },
  actionsContainer: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  secondaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: 4,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  secondaryButtonText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
    color: colors.primary[600],
  },
});
