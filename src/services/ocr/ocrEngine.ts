/**
 * NutriScan — On-Device ML Kit OCR Engine
 *
 * Direct integration with Google ML Kit Text Recognition:
 *  - Native on-device OCR using @react-native-ml-kit/text-recognition
 *  - Offline capability with no external image uploads
 *  - Multi-image sequential processing with line deduplication
 *  - Graceful diagnostics when running in non-native or testing environments
 */
import { NativeModules } from 'react-native';
import TextRecognition, {
  TextRecognitionScript,
  type TextRecognitionResult,
  type TextBlock,
  type TextLine,
} from '@react-native-ml-kit/text-recognition';
import { logger } from '../../lib/logger';

export interface OcrProcessingResult {
  readonly success: boolean;
  readonly fullText: string;
  readonly blocks: readonly TextBlock[];
  readonly lines: readonly TextLine[];
  readonly isNativeOcr: boolean;
  readonly error?: string;
  readonly confidenceScore?: number; // 0-100 estimated from text density & structure
}

/** Check if native Google ML Kit module is compiled and available in current runtime */
export function isNativeOcrAvailable(): boolean {
  return Boolean(NativeModules && NativeModules.TextRecognition);
}

/**
 * Execute real on-device text recognition on a captured photo file URI.
 *
 * @param imageUri - Local file path (e.g. file:///... or local cache path)
 * @param script - TextRecognitionScript (default LATIN)
 */
export async function recognizePackagingImage(
  imageUri: string,
  script: TextRecognitionScript = TextRecognitionScript.LATIN,
): Promise<OcrProcessingResult> {
  if (!imageUri || imageUri.trim().length === 0) {
    return {
      success: false,
      fullText: '',
      blocks: [],
      lines: [],
      isNativeOcr: false,
      error: 'Invalid or empty image URI provided for OCR.',
    };
  }

  // Check if native ML Kit is present
  if (!isNativeOcrAvailable()) {
    logger.warn(
      'Google ML Kit native text recognition is not linked in this runtime environment.',
      {
        imageUri,
        runtime: 'Managed/ExpoGo/Jest without custom native prebuild',
      },
    );

    return {
      success: false,
      fullText: '',
      blocks: [],
      lines: [],
      isNativeOcr: false,
      error:
        'Google ML Kit text recognition is not available in Expo Go. Enter the packaging details manually, or use a custom development build with ML Kit installed.',
    };
  }

  try {
    // Normalise file URI for ML Kit
    const normalizedUri = imageUri.startsWith('file://') ? imageUri : `file://${imageUri}`;
    const result: TextRecognitionResult = await TextRecognition.recognize(normalizedUri, script);

    const fullText = (result.text || '').trim();
    const blocks = result.blocks || [];
    const lines = blocks.flatMap((b) => b.lines || []);

    // Calculate baseline confidence based on word counts and structure
    const totalLines = lines.length;
    const nonEmptyLines = lines.filter((l) => l.text.trim().length > 0).length;
    const lineRatio = totalLines > 0 ? nonEmptyLines / totalLines : 0;
    const estimatedConfidence = Math.min(98, Math.max(30, Math.round(lineRatio * 90 + 5)));

    return {
      success: true,
      fullText,
      blocks,
      lines,
      isNativeOcr: true,
      confidenceScore: estimatedConfidence,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown OCR error';
    logger.error('Failed to run on-device text recognition with ML Kit', {
      imageUri,
      error: message,
    });

    return {
      success: false,
      fullText: '',
      blocks: [],
      lines: [],
      isNativeOcr: true,
      error: message,
    };
  }
}

/**
 * Process multiple captured packaging images in sequence (e.g. for long ingredient lists
 * or multiple panels of a box).
 *
 * Concatenates lines, removes accidental duplicate lines across photo overlaps,
 * and maintains reading order.
 */
export async function recognizeMultiplePackagingImages(
  imageUris: readonly string[],
): Promise<OcrProcessingResult> {
  if (imageUris.length === 0) {
    return {
      success: false,
      fullText: '',
      blocks: [],
      lines: [],
      isNativeOcr: isNativeOcrAvailable(),
      error: 'No image URIs provided.',
    };
  }

  if (imageUris.length === 1) {
    return recognizePackagingImage(imageUris[0]!);
  }

  const combinedBlocks: TextBlock[] = [];
  const combinedLines: TextLine[] = [];
  const textSections: string[] = [];
  let isNative = true;

  for (let i = 0; i < imageUris.length; i++) {
    const uri = imageUris[i]!;
    const res = await recognizePackagingImage(uri);
    if (!res.isNativeOcr) {
      isNative = false;
    }

    if (res.success && res.fullText.length > 0) {
      combinedBlocks.push(...res.blocks);
      combinedLines.push(...res.lines);
      textSections.push(res.fullText);
    }
  }

  if (textSections.length === 0) {
    return {
      success: false,
      fullText: '',
      blocks: [],
      lines: [],
      isNativeOcr: isNative,
      error: 'No text was recognized across captured packaging images.',
    };
  }

  // Deduplicate overlapping lines between adjacent photos
  const mergedText = deduplicateOverlappingText(textSections);

  return {
    success: true,
    fullText: mergedText,
    blocks: combinedBlocks,
    lines: combinedLines,
    isNativeOcr: isNative,
    confidenceScore: 85,
  };
}

/**
 * Merges multi-image text sections while filtering out repeated lines
 * that appear at the bottom of one photo and top of the next photo.
 */
export function deduplicateOverlappingText(sections: readonly string[]): string {
  if (sections.length <= 1) return sections[0] ?? '';

  let result = sections[0]!;

  for (let i = 1; i < sections.length; i++) {
    const currentSection = sections[i]!;
    const prevLines = result
      .split('\n')
      .map((l) => l.trim().toLowerCase())
      .filter(Boolean);
    const currLines = currentSection.split('\n');

    const nonOverlapping: string[] = [];
    for (const rawLine of currLines) {
      const clean = rawLine.trim().toLowerCase();
      // Skip if exactly matches any of the last 3 lines of the previous text
      const recentPrevLines = prevLines.slice(-3);
      if (clean && recentPrevLines.includes(clean)) {
        continue;
      }
      nonOverlapping.push(rawLine);
    }

    result = `${result}\n${nonOverlapping.join('\n')}`.trim();
  }

  return result;
}
