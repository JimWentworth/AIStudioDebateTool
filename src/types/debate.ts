export type SpeakerId = 'B' | 'A' | 'MODERATOR';

export type VisualType =
  | 'balance_scale'
  | 'evidence_checklist'
  | 'warning_alert'
  | 'neural_network'
  | 'magnifying_audit'
  | 'timing_clock'
  | 'data_comparison'
  | 'globe_network';

export interface VisualMetric {
  label: string;
  value: number;
  unit?: string;
  accent?: 'B' | 'A' | 'neutral';
}

export interface DebateBeat {
  id: string;
  headline: string;
  caption: string;
  visualType: VisualType;
  visualCaption: string;
  /** Optional structured items for checklist or bar comparison diagrams */
  visualPoints?: string[];
  visualMetrics?: VisualMetric[];
  /** Optional tilt direction for balance scale (-1 favors A, 0 balanced, 1 favors B) */
  scaleTilt?: number;
  /** Index into turn.sources if this beat cites a specific source */
  sourceIndex?: number;
}

export interface DebateSource {
  id: string;
  title: string;
  url: string;
  domain: string;
  round: number;
  speaker: SpeakerId;
  snippet?: string;
}

export interface DebateTurn {
  id: string;
  round: number;
  isVerdict?: boolean;
  speaker: SpeakerId;
  speakerLabel: string;
  phaseLabel: string;
  fullText: string;
  researchQuery?: string;
  beats: DebateBeat[];
  sources: DebateSource[];
  /** Data URI or object URL for synthesized WAV audio if generated */
  audioUrl?: string;
  audioDurationMs?: number;
  /** For Verdict turns: which side had the stronger evidential case */
  verdictWinner?: 'A' | 'B' | 'TIE';
  verdictSummary?: string;
}

export interface SpeakerProfile {
  id: 'A' | 'B';
  name: string;
  roleTitle: string;
  stance: string;
  voiceName: string;
  voiceStyle: string;
}

export interface DebateSession {
  id: string;
  topic: string;
  shortTitle: string;
  subtitle: string;
  totalRounds: number;
  isPreseeded: boolean;
  createdAt: string;
  speakers: {
    B: SpeakerProfile;
    A: SpeakerProfile;
  };
  turns: DebateTurn[];
}

export interface TurnDescriptor {
  round: number;
  speaker: SpeakerId;
  phaseLabel: string;
  isVerdict: boolean;
}

export interface BeatTimeRange {
  beatId: string;
  index: number;
  startMs: number;
  endMs: number;
}

export interface VisitorVoteTally {
  A: number;
  B: number;
  TIE: number;
  userVote?: 'A' | 'B' | 'TIE';
}
