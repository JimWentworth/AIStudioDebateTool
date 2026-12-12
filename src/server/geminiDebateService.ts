import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  DebateBeat,
  DebateTurn,
  SpeakerId,
  SpeakerProfile,
  VisualMetric,
} from '../types/debate.ts';
import {
  extractJsonFromModelText,
  normalizeGroundingSources,
  sanitizeVisualType,
} from '../lib/groundingParser.ts';

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add a Gemini API key in Settings > Secrets to generate live researched debates and voices.',
    );
  }
  return key;
}

let cachedAi: GoogleGenAI | null = null;
let cachedTtsAi: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = getApiKey();
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

function getTtsClient(): GoogleGenAI {
  const apiKey = getApiKey();
  if (!cachedTtsAi) {
    // speechMetadata and speechConfig require v1beta (SDK 3.0+ defaults to v1).
    cachedTtsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsAi;
}

export interface SetupDebateResult {
  shortTitle: string;
  subtitle: string;
  speakers: {
    B: SpeakerProfile;
    A: SpeakerProfile;
  };
}

export async function setupDebateTopic(topic: string): Promise<SetupDebateResult> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Frame this topic for an engaging, balanced 5-round museum interactive debate between two sharp, intellectually honest AI debaters (Speaker B opens first, Speaker A responds):

Topic: "${topic}"

Create:
- shortTitle: 2 to 4 crisp words in ALL CAPS for the exhibit header (e.g. "AI ALIGNMENT", "CAR-FREE CITIES").
- subtitle: one concise curatorial sentence describing the core tension.
- speakerB: roleTitle (2-4 words) and stance (one crisp sentence arguing the opening proposition or skeptical thesis).
- speakerA: roleTitle (2-4 words) and stance (one crisp sentence arguing the strongest counter-thesis).`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          shortTitle: { type: Type.STRING },
          subtitle: { type: Type.STRING },
          speakerBRole: { type: Type.STRING },
          speakerBStance: { type: Type.STRING },
          speakerARole: { type: Type.STRING },
          speakerAStance: { type: Type.STRING },
        },
        required: [
          'shortTitle',
          'subtitle',
          'speakerBRole',
          'speakerBStance',
          'speakerARole',
          'speakerAStance',
        ],
      },
    },
  });

  const parsed = extractJsonFromModelText<{
    shortTitle: string;
    subtitle: string;
    speakerBRole: string;
    speakerBStance: string;
    speakerARole: string;
    speakerAStance: string;
  }>(response.text ?? '{}');

  return {
    shortTitle: (parsed.shortTitle || topic.slice(0, 28)).toUpperCase(),
    subtitle: parsed.subtitle || 'Live researched dialogue between two distinct viewpoints.',
    speakers: {
      B: {
        id: 'B',
        name: 'Speaker B',
        roleTitle: parsed.speakerBRole || 'Opening Thesis',
        stance: parsed.speakerBStance || 'Presenting the opening argument.',
        voiceName: 'Charon',
        voiceStyle: 'Measured, articulate, analytical debater',
      },
      A: {
        id: 'A',
        name: 'Speaker A',
        roleTitle: parsed.speakerARole || 'Counter-Thesis',
        stance: parsed.speakerAStance || 'Presenting the counter-argument.',
        voiceName: 'Kore',
        voiceStyle: 'Crisp, poised, incisive debater',
      },
    },
  };
}

export interface GenerateTurnInput {
  topic: string;
  shortTitle: string;
  speakers: {
    B: SpeakerProfile;
    A: SpeakerProfile;
  };
  history: Array<{
    round: number;
    speaker: SpeakerId;
    speakerLabel: string;
    fullText: string;
  }>;
  round: number;
  totalRounds: number;
  speaker: SpeakerId;
  phaseLabel: string;
  isVerdict: boolean;
}

interface RawBeatPayload {
  headline?: string;
  caption?: string;
  visualType?: string;
  visualCaption?: string;
  visualPoints?: string[];
  visualMetrics?: VisualMetric[];
  scaleTilt?: number;
}

interface RawTurnPayload {
  researchQuery?: string;
  verdictWinner?: 'A' | 'B' | 'TIE';
  verdictSummary?: string;
  beats?: RawBeatPayload[];
}

export async function generateDebateTurn(input: GenerateTurnInput): Promise<DebateTurn> {
  const ai = getAiClient();

  const transcriptContext =
    input.history.length === 0
      ? 'No prior rounds yet. You are opening Round 1.'
      : input.history
          .map(
            (h) =>
              `[Round ${h.round} - ${h.speakerLabel}]: ${h.fullText}`,
          )
          .join('\n\n');

  const activeProfile =
    input.speaker === 'B'
      ? input.speakers.B
      : input.speaker === 'A'
        ? input.speakers.A
        : null;

  const roleDirective = input.isVerdict
    ? `You are delivering the final EVIDENTIAL VERDICT for a museum debate exhibit.
Evaluate both Speaker B (${input.speakers.B.stance}) and Speaker A (${input.speakers.A.stance}) honestly.
Identify where each side conceded or improved, contrast vision vs. documented real-world evidence, and declare a narrow winner ("B", "A", or "TIE").`
    : `You are ${activeProfile?.name} (${activeProfile?.roleTitle}).
Your position: ${activeProfile?.stance}
Opponent's position: ${input.speaker === 'B' ? input.speakers.A.stance : input.speakers.B.stance}
Current stage: Round ${input.round} of ${input.totalRounds} (${input.phaseLabel}).

Rules for museum-grade live debate:
1. LISTEN CLOSELY to the opponent's most recent turn and directly rebut or concede specific points before advancing new evidence.
2. USE GOOGLE SEARCH to bring up recent, real-world documented facts, studies, statistics, or current events from 2024-2026 to ground your argument.
3. Speak naturally in punchy, spoken-word conversational prose (95 to 145 words total across 4 beats). No bullet-list robotics, no filler.`;

  const prompt = `Topic: "${input.topic}"

Debate transcript so far:
${transcriptContext}

${roleDirective}

Return ONLY a valid JSON object (no markdown commentary outside the JSON) matching this exact structure:
{
  "researchQuery": "short description of what you searched to ground this turn",
  ${input.isVerdict ? `"verdictWinner": "B" | "A" | "TIE",\n  "verdictSummary": "2-sentence curatorial summary of why this side carried the evidential weight",` : ''}
  "beats": [
    {
      "headline": "2 to 7 bold display words pulled from or framing the spoken sentence (like a keynote pull-quote)",
      "caption": "1 to 2 spoken sentences (18-36 words) that flow naturally when read aloud as audio narration",
      "visualType": "one of: balance_scale | evidence_checklist | warning_alert | neural_network | magnifying_audit | timing_clock | data_comparison | globe_network",
      "visualCaption": "FIG. XX — short 3 to 6 word museum figure caption",
      "visualPoints": ["optional 3 short phrases when visualType is evidence_checklist"],
      "visualMetrics": [{"label": "short label", "value": 42, "unit": "%", "accent": "B"}],
      "scaleTilt": 1
    }
  ]
}

Provide exactly 4 beats for this turn, choosing varied visualType values that genuinely match the metaphor in each spoken beat.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      tools: [{ googleSearch: {} }],
    },
  });

  const parsed = extractJsonFromModelText<RawTurnPayload>(response.text ?? '{}');

  const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  const sources = normalizeGroundingSources(
    rawChunks as Array<{ web?: { uri?: string; title?: string } }> | undefined,
    input.round,
    input.speaker,
    `live-r${input.round}`,
  );

  const rawBeats = Array.isArray(parsed.beats) && parsed.beats.length > 0
    ? parsed.beats
    : [
        {
          headline: input.phaseLabel,
          caption: (response.text ?? 'Presenting evidence for this round.').slice(0, 260),
          visualType: 'balance_scale',
          visualCaption: 'FIG. 01 — Key Argument',
        },
      ];

  const beats: DebateBeat[] = rawBeats.slice(0, 6).map((b, idx) => {
    const visualType = sanitizeVisualType(b.visualType, idx % 2 === 0 ? 'balance_scale' : 'magnifying_audit');
    const cleanPoints = Array.isArray(b.visualPoints)
      ? b.visualPoints.filter((p): p is string => typeof p === 'string' && p.trim().length > 0).slice(0, 3)
      : undefined;
    const cleanMetrics = Array.isArray(b.visualMetrics)
      ? b.visualMetrics
          .filter(
            (m): m is VisualMetric =>
              typeof m?.label === 'string' && typeof m?.value === 'number' && Number.isFinite(m.value),
          )
          .slice(0, 4)
      : undefined;

    return {
      id: `r${input.round}-${input.speaker.toLowerCase()}-${idx + 1}-${Date.now()}`,
      headline: (b.headline || input.phaseLabel).trim(),
      caption: (b.caption || '').trim(),
      visualType,
      visualCaption: (b.visualCaption || `FIG. 0${idx + 1} — Exhibit Diagram`).trim(),
      visualPoints: cleanPoints && cleanPoints.length > 0 ? cleanPoints : undefined,
      visualMetrics: cleanMetrics && cleanMetrics.length > 0 ? cleanMetrics : undefined,
      scaleTilt: typeof b.scaleTilt === 'number' ? Math.max(-1, Math.min(1, b.scaleTilt)) : undefined,
      sourceIndex: sources.length > 0 ? idx % sources.length : undefined,
    };
  });

  const fullText = beats.map((b) => b.caption).join(' ');

  return {
    id: `turn-r${input.round}-${input.speaker.toLowerCase()}-${Date.now()}`,
    round: input.round,
    isVerdict: input.isVerdict,
    speaker: input.speaker,
    speakerLabel: input.isVerdict
      ? 'VERDICT'
      : input.speaker === 'B'
        ? 'SPEAKER B'
        : 'SPEAKER A',
    phaseLabel: input.phaseLabel,
    researchQuery: parsed.researchQuery,
    fullText,
    beats,
    sources,
    verdictWinner: input.isVerdict ? parsed.verdictWinner ?? 'TIE' : undefined,
    verdictSummary: input.isVerdict ? parsed.verdictSummary : undefined,
  };
}

export async function synthesizeSpeechWav(
  text: string,
  speaker: SpeakerId,
): Promise<{ audioBase64: string; mimeType: string }> {
  const ttsAi = getTtsClient();
  const voiceName =
    speaker === 'B' ? 'Charon' : speaker === 'A' ? 'Kore' : 'Fenrir';
  const style =
    speaker === 'B'
      ? 'Deep, calm, authoritative museum debate narrator'
      : speaker === 'A'
        ? 'Clear, crisp, incisive museum debate narrator'
        : 'Balanced, thoughtful documentary moderator';

  const response = await ttsAi.models.generateContent({
    model: 'gemini-3.8-flash-lite-tts',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text,
            speechMetadata: {
              style,
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  });

  const base64Audio =
    response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

  if (!base64Audio) {
    throw new Error('Speech synthesis returned no audio payload.');
  }

  return {
    audioBase64: base64Audio,
    mimeType: 'audio/wav',
  };
}
