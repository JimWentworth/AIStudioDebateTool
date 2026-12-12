import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLiveTurnSchedule,
  collectAllSources,
  computeBeatRanges,
  estimateBeatDurationMs,
  findActiveBeatIndex,
  formatRoundCode,
  formatTranscriptMarkdown,
  getNextTurnDescriptor,
} from './debateEngine';
import {
  extractDomain,
  extractJsonFromModelText,
  normalizeGroundingSources,
  sanitizeVisualType,
} from './groundingParser';
import { resolveApiUrl, resolvePublicAssetUrl } from './apiClient';
import type { DebateBeat, DebateSession } from '../types/debate';

const sampleBeats: DebateBeat[] = [
  {
    id: 'b1',
    headline: 'First claim.',
    caption: 'Short opening sentence.',
    visualType: 'balance_scale',
    visualCaption: 'Weighing the evidence',
  },
  {
    id: 'b2',
    headline: 'Second detailed claim.',
    caption:
      'A much longer sentence with many words explaining the evidence and documented findings from independent audits.',
    visualType: 'evidence_checklist',
    visualCaption: 'Audit findings',
  },
  {
    id: 'b3',
    headline: 'Closing point.',
    caption: 'Over to you.',
    visualType: 'timing_clock',
    visualCaption: 'Closing',
  },
];

test('estimateBeatDurationMs scales with word count and clamps bounds', () => {
  const shortMs = estimateBeatDurationMs('Hi.');
  const longMs = estimateBeatDurationMs(
    'This is a substantially longer sentence designed to verify that reading duration increases smoothly with word count across multiple clauses.',
  );
  assert.ok(shortMs >= 2600);
  assert.ok(longMs > shortMs);
  assert.ok(longMs <= 8500);
});

test('computeBeatRanges spans exact target duration proportionally', () => {
  const ranges = computeBeatRanges(sampleBeats, 10_000);
  assert.equal(ranges.length, 3);
  assert.equal(ranges[0].startMs, 0);
  assert.equal(ranges[2].endMs, 10_000);
  assert.ok(ranges[1].endMs - ranges[1].startMs > ranges[0].endMs - ranges[0].startMs);
  assert.equal(findActiveBeatIndex(ranges, 0), 0);
  assert.equal(findActiveBeatIndex(ranges, ranges[1].startMs + 100), 1);
  assert.equal(findActiveBeatIndex(ranges, 9999), 2);
  assert.equal(findActiveBeatIndex(ranges, 15000), 2);
});

test('buildLiveTurnSchedule creates 5 rounds of B and A plus final verdict', () => {
  const schedule = buildLiveTurnSchedule(5);
  assert.equal(schedule.length, 11);
  assert.deepEqual(schedule[0], {
    round: 1,
    speaker: 'B',
    phaseLabel: 'Opening Statement',
    isVerdict: false,
  });
  assert.deepEqual(schedule[1], {
    round: 1,
    speaker: 'A',
    phaseLabel: 'Opening Counter-Case',
    isVerdict: false,
  });
  assert.equal(schedule[10].isVerdict, true);
  assert.equal(schedule[10].speaker, 'MODERATOR');

  const next = getNextTurnDescriptor([], 5);
  assert.equal(next?.round, 1);
  assert.equal(next?.speaker, 'B');
});

test('formatRoundCode formats padded rounds and verdict label', () => {
  assert.equal(formatRoundCode(1, 5, false), 'ROUND 01 / 05');
  assert.equal(formatRoundCode(5, 5, true), 'VERDICT');
});

test('extractJsonFromModelText handles clean JSON, fenced blocks, and prose-wrapped JSON', () => {
  assert.deepEqual(extractJsonFromModelText<{ a: number }>('{"a": 1}'), { a: 1 });
  assert.deepEqual(
    extractJsonFromModelText<{ ok: boolean }>('Here is the JSON:\n```json\n{"ok": true}\n```'),
    { ok: true },
  );
  assert.deepEqual(
    extractJsonFromModelText<{ k: string }>('Sure! {"k": "value"} Hope that helps.'),
    { k: 'value' },
  );
});

test('normalizeGroundingSources deduplicates URLs and rejects invalid schemes', () => {
  const normalized = normalizeGroundingSources(
    [
      { web: { uri: 'https://www.aisi.gov.uk/report', title: 'UK AISI Report' } },
      { web: { uri: 'https://www.aisi.gov.uk/report', title: 'Duplicate' } },
      { web: { uri: 'javascript:alert(1)', title: 'Bad URL' } },
      { web: { uri: 'https://anthropic.com/research', title: 'Anthropic Research' } },
    ],
    1,
    'B',
  );
  assert.equal(normalized.length, 2);
  assert.equal(normalized[0].domain, 'aisi.gov.uk');
  assert.equal(normalized[1].title, 'Anthropic Research');
  assert.equal(extractDomain('https://www.nature.com/articles/123'), 'nature.com');
  assert.equal(sanitizeVisualType('neural_network'), 'neural_network');
  assert.equal(sanitizeVisualType('unknown_chart', 'timing_clock'), 'timing_clock');
});

test('collectAllSources and formatTranscriptMarkdown produce clean output', () => {
  const session: DebateSession = {
    id: 'test-1',
    topic: 'Test Topic',
    shortTitle: 'TEST TOPIC',
    subtitle: 'Demo',
    totalRounds: 5,
    isPreseeded: true,
    createdAt: '2026-01-01T00:00:00Z',
    speakers: {
      B: {
        id: 'B',
        name: 'Speaker B',
        roleTitle: 'Skeptic',
        stance: 'Arguing caution',
        voiceName: 'Charon',
        voiceStyle: 'Measured',
      },
      A: {
        id: 'A',
        name: 'Speaker A',
        roleTitle: 'Optimist',
        stance: 'Arguing progress',
        voiceName: 'Kore',
        voiceStyle: 'Crisp',
      },
    },
    turns: [
      {
        id: 't1',
        round: 1,
        speaker: 'B',
        speakerLabel: 'SPEAKER B',
        phaseLabel: 'Opening',
        fullText: 'Short opening sentence.',
        beats: [sampleBeats[0]],
        sources: [
          {
            id: 's1',
            title: 'Reference One',
            url: 'https://example.org/ref1',
            domain: 'example.org',
            round: 1,
            speaker: 'B',
          },
        ],
      },
    ],
  };

  assert.equal(collectAllSources(session.turns).length, 1);
  const md = formatTranscriptMarkdown(session);
  assert.ok(md.includes('# TEST TOPIC — The Debate'));
  assert.ok(md.includes('[Reference One](https://example.org/ref1)'));
});

test('resolveApiUrl and resolvePublicAssetUrl support root and GitHub Pages subpaths', () => {
  assert.equal(resolveApiUrl('/api/health', ''), '/api/health');
  assert.equal(
    resolveApiUrl('/api/debate/turn', 'https://api.example.com/'),
    'https://api.example.com/api/debate/turn',
  );
  assert.equal(
    resolvePublicAssetUrl('assets/aistudio/video.mp4', './'),
    './assets/aistudio/video.mp4',
  );
  assert.equal(
    resolvePublicAssetUrl('/assets/aistudio/video.mp4', '/debate-pavilion/'),
    '/debate-pavilion/assets/aistudio/video.mp4',
  );
});

