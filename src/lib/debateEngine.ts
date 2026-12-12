import type {
  BeatTimeRange,
  DebateBeat,
  DebateSession,
  DebateSource,
  DebateTurn,
  TurnDescriptor,
} from '../types/debate';

const MIN_BEAT_MS = 2600;
const MAX_BEAT_MS = 8500;
const WORDS_PER_MINUTE = 155;

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

export function estimateBeatDurationMs(caption: string): number {
  const words = countWords(caption);
  if (words === 0) return MIN_BEAT_MS;
  const rawMs = Math.round((words / WORDS_PER_MINUTE) * 60_000) + 650;
  return Math.max(MIN_BEAT_MS, Math.min(MAX_BEAT_MS, rawMs));
}

export function estimateTurnDurationMs(beats: DebateBeat[]): number {
  if (beats.length === 0) return MIN_BEAT_MS;
  return beats.reduce((sum, beat) => sum + estimateBeatDurationMs(beat.caption), 0);
}

/**
 * Distributes beat start/end timestamps across a turn's total duration
 * (either real WAV audio duration or estimated reading duration)
 * proportionally to each beat's word weight so captions & diagrams stay synced.
 */
export function computeBeatRanges(
  beats: DebateBeat[],
  totalDurationMs?: number,
): BeatTimeRange[] {
  if (beats.length === 0) return [];

  const weights = beats.map((beat) => Math.max(3, countWords(beat.caption) + 2));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const targetDuration =
    totalDurationMs && totalDurationMs > 0
      ? totalDurationMs
      : estimateTurnDurationMs(beats);

  let cursor = 0;
  return beats.map((beat, index) => {
    const isLast = index === beats.length - 1;
    const slice = isLast
      ? Math.max(0, targetDuration - cursor)
      : Math.round((weights[index] / totalWeight) * targetDuration);
    const startMs = cursor;
    const endMs = cursor + slice;
    cursor = endMs;
    return {
      beatId: beat.id,
      index,
      startMs,
      endMs,
    };
  });
}

export function findActiveBeatIndex(
  ranges: BeatTimeRange[],
  elapsedMs: number,
): number {
  if (ranges.length === 0) return 0;
  if (elapsedMs <= 0) return 0;
  for (let i = 0; i < ranges.length; i += 1) {
    if (elapsedMs < ranges[i].endMs) {
      return i;
    }
  }
  return ranges.length - 1;
}

/**
 * Computes the standard 5-round + verdict turn schedule for live debates.
 * Each round gives both speakers a chance to research and rebut (10 turns + 1 Verdict),
 * or concise 5-round alternating mode if requested.
 */
export function buildLiveTurnSchedule(totalRounds = 5): TurnDescriptor[] {
  const safeRounds = Math.max(1, Math.min(5, totalRounds));
  const schedule: TurnDescriptor[] = [];

  for (let r = 1; r <= safeRounds; r += 1) {
    const phaseB =
      r === 1
        ? 'Opening Statement'
        : r === safeRounds
          ? 'Closing Argument'
          : `Round ${r} Rebuttal`;
    const phaseA =
      r === 1
        ? 'Opening Counter-Case'
        : r === safeRounds
          ? 'Closing Rebuttal'
          : `Round ${r} Counter-Evidence`;

    schedule.push({
      round: r,
      speaker: 'B',
      phaseLabel: phaseB,
      isVerdict: false,
    });
    schedule.push({
      round: r,
      speaker: 'A',
      phaseLabel: phaseA,
      isVerdict: false,
    });
  }

  schedule.push({
    round: safeRounds,
    speaker: 'MODERATOR',
    phaseLabel: 'Evidential Verdict',
    isVerdict: true,
  });

  return schedule;
}

export function getNextTurnDescriptor(
  completedTurns: DebateTurn[],
  totalRounds = 5,
): TurnDescriptor | null {
  const schedule = buildLiveTurnSchedule(totalRounds);
  if (completedTurns.length >= schedule.length) {
    return null;
  }
  return schedule[completedTurns.length];
}

export function collectAllSources(turns: DebateTurn[]): DebateSource[] {
  const seen = new Set<string>();
  const result: DebateSource[] = [];
  for (const turn of turns) {
    for (const src of turn.sources) {
      const key = src.url.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        result.push(src);
      }
    }
  }
  return result;
}

export function formatRoundCode(round: number, totalRounds: number, isVerdict?: boolean): string {
  if (isVerdict) return 'VERDICT';
  const r = String(round).padStart(2, '0');
  const t = String(totalRounds).padStart(2, '0');
  return `ROUND ${r} / ${t}`;
}

export function formatTranscriptMarkdown(session: DebateSession): string {
  const lines: string[] = [
    `# ${session.shortTitle} — The Debate`,
    '',
    `**Topic:** ${session.topic}`,
    `**Speaker B (${session.speakers.B.name}):** ${session.speakers.B.stance}`,
    `**Speaker A (${session.speakers.A.name}):** ${session.speakers.A.stance}`,
    '',
    '---',
    '',
  ];

  for (const turn of session.turns) {
    const heading = turn.isVerdict
      ? `## Final Verdict (${turn.speakerLabel})`
      : `## Round ${turn.round} — ${turn.speakerLabel} (${turn.phaseLabel})`;
    lines.push(heading, '');
    for (const beat of turn.beats) {
      lines.push(`- **${beat.headline}** — ${beat.caption}`);
    }
    if (turn.sources.length > 0) {
      lines.push('', '_Sources cited:_');
      for (const src of turn.sources) {
        lines.push(`  - [${src.title}](${src.url}) (${src.domain})`);
      }
    }
    lines.push('');
  }

  return lines.join('\n');
}
