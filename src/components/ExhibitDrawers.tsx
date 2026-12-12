import { Download, ExternalLink, X } from 'lucide-react';
import type { DebateSession, DebateSource } from '../types/debate';
import { formatTranscriptMarkdown } from '../lib/debateEngine';

interface ExhibitDrawersProps {
  activeDrawer: 'sources' | 'transcript' | null;
  session: DebateSession;
  allSources: DebateSource[];
  currentTurnIndex: number;
  currentBeatIndex: number;
  onSelectBeat: (turnIndex: number, beatIndex: number) => void;
  onClose: () => void;
}

export function ExhibitDrawers({
  activeDrawer,
  session,
  allSources,
  currentTurnIndex,
  currentBeatIndex,
  onSelectBeat,
  onClose,
}: ExhibitDrawersProps) {
  if (!activeDrawer) return null;

  const handleExportMarkdown = () => {
    const md = formatTranscriptMarkdown(session);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${session.shortTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-debate.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B1B2B]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={activeDrawer === 'sources' ? 'Verified Debate Sources' : 'Live Debate Transcript'}
    >
      <div className="flex-1" onClick={onClose} aria-hidden="true" />
      <aside className="w-full max-w-lg bg-[#F9F4E8] text-[#0F1F2E] h-full flex flex-col shadow-2xl border-l border-[#0F1F2E]/15">
        <div className="px-6 py-5 bg-[#0B1B2B] text-white flex items-center justify-between gap-4 shrink-0">
          <div>
            <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#3FD3B0]">
              {activeDrawer === 'sources' ? 'Grounded Citations' : 'Full Record'}
            </p>
            <h2 className="text-lg font-bold tracking-tight">
              {activeDrawer === 'sources'
                ? `Verified References (${allSources.length})`
                : 'Live Debate Transcript'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {activeDrawer === 'transcript' && (
              <button
                type="button"
                onClick={handleExportMarkdown}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/18 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export .md</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {activeDrawer === 'sources' ? (
            allSources.length === 0 ? (
              <p className="text-sm text-[#0F1F2E]/65">
                No external references have been cited yet. As rounds are researched, live web sources appear here.
              </p>
            ) : (
              <ul className="space-y-3">
                {allSources.map((src, idx) => (
                  <li
                    key={src.id}
                    className="rounded-xl bg-white border border-[#0F1F2E]/12 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[#0F1F2E]/55">
                      <span>
                        Ref {String(idx + 1).padStart(2, '0')} · Round {src.round} · Speaker {src.speaker}
                      </span>
                      <span className="truncate max-w-[140px]">{src.domain}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0F1F2E] leading-snug">
                      {src.title}
                    </h3>
                    {src.snippet && (
                      <p className="text-xs text-[#0F1F2E]/70 leading-relaxed">
                        {src.snippet}
                      </p>
                    )}
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1B2B] hover:underline pt-1"
                    >
                      <span>Open original source</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <div className="space-y-6">
              {session.turns.map((turn, tIdx) => {
                const speakerAccent =
                  turn.speaker === 'A'
                    ? '#B94816'
                    : turn.speaker === 'B'
                      ? '#158068'
                      : '#0F1F2E';
                return (
                  <section key={turn.id} className="space-y-2.5">
                    <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b border-[#0F1F2E]/12">
                      <span
                        className="font-mono text-xs font-bold tracking-[0.1em] uppercase"
                        style={{ color: speakerAccent }}
                      >
                        {turn.isVerdict ? 'FINAL VERDICT' : `ROUND 0${turn.round} · ${turn.speakerLabel}`}
                      </span>
                      <span className="text-xs text-[#0F1F2E]/55">{turn.phaseLabel}</span>
                    </div>
                    <div className="space-y-2">
                      {turn.beats.map((beat, bIdx) => {
                        const isActive =
                          tIdx === currentTurnIndex && bIdx === currentBeatIndex;
                        return (
                          <button
                            key={beat.id}
                            type="button"
                            onClick={() => {
                              onSelectBeat(tIdx, bIdx);
                              onClose();
                            }}
                            className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[#0B1B2B] text-white border-[#0B1B2B]'
                                : 'bg-white text-[#0F1F2E] border-[#0F1F2E]/10 hover:border-[#0B1B2B]/40'
                            }`}
                          >
                            <div className="text-xs font-bold mb-1 opacity-90">
                              {beat.headline}
                            </div>
                            <p className="text-xs leading-relaxed opacity-80">
                              {beat.caption}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
