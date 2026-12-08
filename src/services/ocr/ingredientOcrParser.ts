/**
 * NutriScan — Ingredient OCR Parser
 *
 * Extracts structured ingredient data from scanned packaging text:
 *  - Preserves original sequence and order
 *  - Detects and parses sub-ingredients in brackets/parentheses
 *  - Identifies additives and E-numbers from registry
 *  - Detects allergen declarations
 *  - Extracts precautionary statements ("May contain...", "Produced in...")
 *  - Word-level confidence estimation & uncertain word highlighting
 */
import { ADDITIVE_REGISTRY } from '../../engine/additiveRegistry';
import type {
  ParsedIngredientScan,
  SubIngredientGroup,
  DetectedAdditive,
  WordConfidenceToken,
  OCRConfidenceLevel,
} from './types';

/** Standard food allergens to detect in declarations */
const COMMON_ALLERGEN_TERMS = [
  'milk',
  'dairy',
  'egg',
  'eggs',
  'peanut',
  'peanuts',
  'tree nut',
  'tree nuts',
  'almond',
  'almonds',
  'hazelnut',
  'hazelnuts',
  'walnut',
  'walnuts',
  'cashew',
  'cashews',
  'pecan',
  'pecans',
  'brazil nut',
  'brazil nuts',
  'pistachio',
  'pistachios',
  'macadamia',
  'macadamias',
  'wheat',
  'gluten',
  'barley',
  'rye',
  'oats',
  'soy',
  'soya',
  'soybean',
  'soybeans',
  'fish',
  'crustacean',
  'crustaceans',
  'shellfish',
  'mollusc',
  'molluscs',
  'shrimp',
  'crab',
  'lobster',
  'sesame',
  'sesame seeds',
  'celery',
  'mustard',
  'lupin',
  'sulphite',
  'sulphites',
  'sulfite',
  'sulfites',
  'sulfur dioxide',
  'sulphur dioxide',
];

/** Precautionary statement trigger patterns */
const PRECAUTIONARY_PATTERNS = [
  /may contain\s*(?:traces of)?\s*([^.;\n]+)/i,
  /produced in (?:a|an) (?:facility|environment|factory) that (?:also )?(?:handles|processes)\s*([^.;\n]+)/i,
  /made on lines that (?:also )?handle\s*([^.;\n]+)/i,
  /not suitable for (?:someone with|people with|those with|consumers with)\s*([^.;\n]+)/i,
  /packed in an environment that handles\s*([^.;\n]+)/i,
];

/** Ingredient list header stripping patterns */
const INGREDIENT_HEADER_REGEX = /^(?:ingredients?|zutaten|ingr[eé]dients?|ingredientes|состав|composed of|recipe):\s*/i;

/** Strip leading ingredient headers */
export function cleanIngredientHeader(text: string): string {
  return text.replace(INGREDIENT_HEADER_REGEX, '').trim();
}

/** Check if a word appears garbled or uncertain from OCR */
function assessWordConfidence(rawWord: string): WordConfidenceToken {
  const clean = rawWord.trim().replace(/[.,;:[\]()]/g, '');

  if (!clean || clean.length === 0) {
    return { word: rawWord, confidence: 100, isUncertain: false };
  }

  // Pure punctuation or symbols
  if (/^[^a-zA-Z0-9%]+$/.test(clean)) {
    return {
      word: rawWord,
      confidence: 30,
      isUncertain: true,
      reason: 'Isolated punctuation or symbol',
    };
  }

  // Digit inside alphabetic word (e.g., "sug4r", "w0ter", "c4ndy")
  if (/[a-zA-Z]+\d+[a-zA-Z]+/.test(clean)) {
    return {
      word: rawWord,
      confidence: 35,
      isUncertain: true,
      reason: 'Character-number substitution detected',
    };
  }

  // Non-ASCII strange symbols or garbled noise
  if (/[|~^`_{}§±#]/.test(clean)) {
    return {
      word: rawWord,
      confidence: 40,
      isUncertain: true,
      reason: 'Scanner artifact symbol detected',
    };
  }

  // Single isolated consonant (unlikely in ingredient list unless E code)
  if (/^[bcdfghjklmnpqrstvwxyzBCDFGHJKLMNPQRSTVWXYZ]$/.test(clean)) {
    return {
      word: rawWord,
      confidence: 45,
      isUncertain: true,
      reason: 'Isolated consonant fragment',
    };
  }

  // High proportion of non-alphabetic chars
  const letters = (clean.match(/[a-zA-Z]/g) || []).length;
  if (clean.length >= 4 && letters / clean.length < 0.5 && !clean.match(/^\d+%/)) {
    return {
      word: rawWord,
      confidence: 50,
      isUncertain: true,
      reason: 'Unusually low letter ratio',
    };
  }

  return { word: rawWord, confidence: 95, isUncertain: false };
}

/** Split ingredient text into tokens respecting nested parentheses */
export function splitIngredientList(rawText: string): string[] {
  const items: string[] = [];
  let current = '';
  let parenDepth = 0;

  for (let i = 0; i < rawText.length; i++) {
    const char = rawText[i];
    if (char === '(' || char === '[') {
      parenDepth++;
      current += char;
    } else if (char === ')' || char === ']') {
      if (parenDepth > 0) parenDepth--;
      current += char;
    } else if ((char === ',' || char === ';' || char === '•' || char === '·') && parenDepth === 0) {
      const trimmed = current.trim();
      if (trimmed) items.push(trimmed);
      current = '';
    } else if (char === '.' && parenDepth === 0) {
      // Period usually marks end of ingredients list
      const trimmed = current.trim();
      if (trimmed) items.push(trimmed);
      current = '';
      break;
    } else {
      current += char;
    }
  }

  const trailing = current.trim();
  if (trailing) items.push(trailing);

  return items;
}

/** Extract sub-ingredients in brackets from an item */
function extractSubIngredients(item: string): { parent: string; subIngredients: string[] } | null {
  const match = item.match(/^([^(]+)\s*\(([^)]+)\)$/);
  if (!match || !match[1] || !match[2]) return null;

  // Pure percentage inside parentheses (e.g. "Hazelnuts (15%)") is a quantity, not sub-ingredients
  if (/^\s*(?:about\s*)?[0-9]+(?:\.[0-9]+)?\s*%\s*$/i.test(match[2])) {
    return null;
  }

  const parent = match[1].trim();
  const subList = match[2]
    .split(/[,;•·]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  return {
    parent,
    subIngredients: subList,
  };
}

/**
 * Scan text against additive registry to identify E-numbers and chemical names.
 */
function findAdditives(text: string): DetectedAdditive[] {
  const detected: DetectedAdditive[] = [];
  const lower = text.toLowerCase();
  const addedCodes = new Set<string>();

  // 1. Direct E-number regex check (e.g. E171, E621, E 621, INS 621)
  const eMatches = text.matchAll(/\b(?:E|INS)\s*([0-9]{3,4}[a-z]?)\b/gi);
  for (const match of eMatches) {
    const rawNum = match[1];
    if (!rawNum) continue;
    const lookupCode = `E${rawNum.toUpperCase()}`;
    const registryEntry = ADDITIVE_REGISTRY.find(
      (a) => a.code?.toUpperCase() === lookupCode || a.insNumber?.toUpperCase() === rawNum.toUpperCase(),
    );
    const canonicalCode = registryEntry?.code ?? `E${rawNum}`;
    const key = canonicalCode.toUpperCase();
    if (!addedCodes.has(key)) {
      addedCodes.add(key);
      detected.push({
        code: canonicalCode,
        name: registryEntry ? registryEntry.name : `Additive (${canonicalCode})`,
        functionalClass: registryEntry?.functionalClass,
        isRestricted: Boolean(registryEntry?.regulatoryAlert),
      });
    }
  }

  // 2. Named additive check against registry names and aliases
  for (const additive of ADDITIVE_REGISTRY) {
    if (additive.code && addedCodes.has(additive.code)) continue;

    const namesToCheck = [additive.name.toLowerCase(), ...additive.aliases.map((a) => a.toLowerCase())];
    for (const name of namesToCheck) {
      if (name.length >= 4 && lower.includes(name)) {
        if (!additive.code || !addedCodes.has(additive.code)) {
          if (additive.code) addedCodes.add(additive.code);
          detected.push({
            code: additive.code,
            name: additive.name,
            functionalClass: additive.functionalClass,
            isRestricted: Boolean(additive.regulatoryAlert),
          });
          break;
        }
      }
    }
  }

  return detected;
}

/** Extract percentage declaration from ingredient text (e.g. "Cocoa (45%)", "Hazelnuts 12%") */
function extractIngredientPercentage(item: string): { name: string; percentage?: number } {
  const percentMatch = item.match(/^(.*?)(?:\s*\(([0-9]+(?:\.[0-9]+)?)\s*%\)|\s+([0-9]+(?:\.[0-9]+)?)\s*%\s*$)/i);
  if (percentMatch) {
    const rawNum = percentMatch[2] ?? percentMatch[3];
    if (rawNum) {
      const parsed = parseFloat(rawNum);
      if (!isNaN(parsed)) {
        return {
          name: (percentMatch[1] || item).trim(),
          percentage: parsed,
        };
      }
    }
  }
  return { name: item };
}

/**
 * Extract allergen declarations from text
 */
function findAllergens(text: string): string[] {
  const allergens = new Set<string>();
  const lower = text.toLowerCase();

  // 1. "Contains: milk, soy, wheat..."
  const containsMatch = text.match(/(?:contains|allergens?|allergy advice):\s*([^.\n;]+)/i);
  if (containsMatch && containsMatch[1]) {
    const declaration = containsMatch[1].toLowerCase();
    for (const term of COMMON_ALLERGEN_TERMS) {
      if (declaration.includes(term)) {
        allergens.add(term);
      }
    }
  }

  // 2. Direct matches in text (e.g. bolded words or standard allergens)
  for (const term of COMMON_ALLERGEN_TERMS) {
    const regex = new RegExp(`\\b${term}\\b`, 'i');
    if (regex.test(lower)) {
      allergens.add(term);
    }
  }

  return Array.from(allergens);
}

/**
 * Extract precautionary statements ("May contain...", "Produced in...")
 */
function findPrecautionaryStatements(text: string): string[] {
  const statements: string[] = [];
  for (const pattern of PRECAUTIONARY_PATTERNS) {
    const match = text.match(pattern);
    if (match && match[0]) {
      statements.push(match[0].trim());
    }
  }
  return statements;
}

/**
 * Main parser entry: parses raw ingredient OCR string into structured result.
 */
export function parseScannedIngredients(rawText: string): ParsedIngredientScan {
  const cleanedHeader = cleanIngredientHeader(rawText.trim());

  // Split into words for token confidence assessment
  const rawWords = cleanedHeader.split(/\s+/).filter(Boolean);
  const wordConfidences = rawWords.map(assessWordConfidence);

  const uncertainCount = wordConfidences.filter((w) => w.isUncertain).length;
  const totalWords = Math.max(1, wordConfidences.length);
  const penalty = Math.min(60, Math.round((uncertainCount / totalWords) * 100));
  const overallConfidence = Math.max(20, 100 - penalty);

  let confidenceLevel: OCRConfidenceLevel = 'high';
  if (overallConfidence < 60) {
    confidenceLevel = 'low';
  } else if (overallConfidence < 80) {
    confidenceLevel = 'medium';
  }

  // Parse items preserving order, percentages, and compound sub-groups
  const rawItems = splitIngredientList(cleanedHeader);
  const ingredients: string[] = [];
  const subIngredients: SubIngredientGroup[] = [];
  const ingredientPercentages: Record<string, number> = {};
  const compoundIngredients: string[] = [];

  for (const item of rawItems) {
    const sub = extractSubIngredients(item);
    if (sub) {
      const { name, percentage } = extractIngredientPercentage(sub.parent);
      ingredients.push(name);
      subIngredients.push(sub);
      compoundIngredients.push(name);
      if (percentage !== undefined) {
        ingredientPercentages[name] = percentage;
      }
    } else {
      const { name, percentage } = extractIngredientPercentage(item);
      ingredients.push(name);
      if (percentage !== undefined) {
        ingredientPercentages[name] = percentage;
      }
    }
  }

  const additives = findAdditives(cleanedHeader);
  const allergens = findAllergens(cleanedHeader);
  const precautionaryStatements = findPrecautionaryStatements(rawText);

  // Group additives and functional classes (preservatives, colours, sweeteners, emulsifiers)
  const functionalGroups = {
    preservatives: [] as string[],
    colours: [] as string[],
    sweeteners: [] as string[],
    emulsifiers: [] as string[],
  };

  for (const add of additives) {
    const label = add.name || add.code || '';
    if (!label) continue;
    if (add.functionalClass === 'preservative' && !functionalGroups.preservatives.includes(label)) {
      functionalGroups.preservatives.push(label);
    } else if (add.functionalClass === 'colour' && !functionalGroups.colours.includes(label)) {
      functionalGroups.colours.push(label);
    } else if (add.functionalClass === 'sweetener' && !functionalGroups.sweeteners.includes(label)) {
      functionalGroups.sweeteners.push(label);
    } else if (add.functionalClass === 'emulsifier' && !functionalGroups.emulsifiers.includes(label)) {
      functionalGroups.emulsifiers.push(label);
    }
  }

  // Also extract explicit functional group declarations e.g. "Preservative (202)", "Colour: Caramel IV"
  const explicitFunctionalPatterns = [
    { group: 'preservatives' as const, regex: /(?:preservatives?)\s*(?::|\()([^);.\n]+)/gi },
    { group: 'colours' as const, regex: /(?:colou?rs?|colou?ring agents?)\s*(?::|\()([^);.\n]+)/gi },
    { group: 'sweeteners' as const, regex: /(?:sweeteners?)\s*(?::|\()([^);.\n]+)/gi },
    { group: 'emulsifiers' as const, regex: /(?:emulsifiers?)\s*(?::|\()([^);.\n]+)/gi },
  ];

  for (const { group, regex } of explicitFunctionalPatterns) {
    const matches = cleanedHeader.matchAll(regex);
    for (const match of matches) {
      if (match && match[1]) {
        const terms = match[1]
          .split(/[,;•·]/)
          .map((t) => t.trim().replace(/[)\]]/g, ''))
          .filter((t) => t.length > 1);
        for (const term of terms) {
          if (!functionalGroups[group].includes(term)) {
            functionalGroups[group].push(term);
          }
        }
      }
    }
  }

  return {
    rawText,
    ingredients,
    subIngredients,
    additives,
    allergens,
    precautionaryStatements,
    ingredientPercentages: Object.keys(ingredientPercentages).length > 0 ? ingredientPercentages : undefined,
    compoundIngredients: compoundIngredients.length > 0 ? compoundIngredients : undefined,
    functionalGroups,
    wordConfidences,
    overallConfidence,
    confidenceLevel,
  };
}
