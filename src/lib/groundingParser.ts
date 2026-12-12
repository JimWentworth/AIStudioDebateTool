import type { DebateSource, SpeakerId, VisualType } from '../types/debate';

const VALID_VISUAL_TYPES: ReadonlySet<VisualType> = new Set<VisualType>([
  'balance_scale',
  'evidence_checklist',
  'warning_alert',
  'neural_network',
  'magnifying_audit',
  'timing_clock',
  'data_comparison',
  'globe_network',
]);

export function sanitizeVisualType(raw: unknown, fallback: VisualType = 'balance_scale'): VisualType {
  if (typeof raw === 'string' && VALID_VISUAL_TYPES.has(raw as VisualType)) {
    return raw as VisualType;
  }
  return fallback;
}

/**
 * Safely extracts and parses a JSON object from model text that may contain
 * markdown code fences or leading/trailing commentary (common when combining
 * Google Search grounding with structured JSON instructions).
 */
export function extractJsonFromModelText<T>(rawText: string): T {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('Empty model response');
  }

  // Try direct parse first
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    // Strip ```json ... ``` code fences if present
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch && fenceMatch[1]) {
      try {
        return JSON.parse(fenceMatch[1].trim()) as T;
      } catch {
        // continue to brace extraction
      }
    }

    // Extract outermost JSON object
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const candidate = trimmed.slice(firstBrace, lastBrace + 1);
      return JSON.parse(candidate) as T;
    }

    throw new Error('Could not extract valid JSON from model response');
  }
}

export interface RawGroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
}

export function extractDomain(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return 'web';
  }
}

export function normalizeGroundingSources(
  chunks: RawGroundingChunk[] | undefined,
  round: number,
  speaker: SpeakerId,
  idPrefix = 'src',
): DebateSource[] {
  if (!Array.isArray(chunks) || chunks.length === 0) return [];
  const seen = new Set<string>();
  const sources: DebateSource[] = [];

  for (const chunk of chunks) {
    const uri = chunk?.web?.uri?.trim();
    if (!uri) continue;
    if (!uri.startsWith('http://') && !uri.startsWith('https://')) continue;
    const key = uri.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const domain = extractDomain(uri);
    const title = chunk?.web?.title?.trim() || domain;
    sources.push({
      id: `${idPrefix}-${round}-${speaker}-${sources.length + 1}`,
      title,
      url: uri,
      domain,
      round,
      speaker,
    });
  }

  return sources;
}
