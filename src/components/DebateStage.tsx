import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileText,
  Film,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  DebateBeat,
  DebateSession,
  DebateSource,
  DebateTurn,
  VisitorVoteTally,
} from '../types/debate';
import { formatRoundCode } from '../lib/debateEngine';
import { AudioWaveform } from './AudioWaveform';
import { ExhibitVisualStage } from './ExhibitVisualStage';

interface DebateStageProps {
  session: DebateSession;
  currentTurn: DebateTurn;
  currentTurnIndex: number;
  currentBeat: DebateBeat;
  currentBeatIndex: number;
  turnProgress: number; // 0 to 1
  isPlaying: boolean;
  voiceEnabled: boolean;
  audioLoading: boolean;
  audioLevels?: number[];
  isGeneratingNext: boolean;
  researchPhaseText?: string;
  generationError?: string | null;
  allSourcesCount: number;
  canGenerateMore: boolean;
  voteTally: VisitorVoteTally;
  onTogglePlay: () => void;
  onPrevBeat: () => void;
  onNextBeat: () => void;
  onSelectRound: (round: number) => void;
  onToggleVoice: () => void;
  onGenerateNextTurn: () => void;
  onOpenSources: () => void;
  onOpenTranscript: () => void;
  onOpenBlueprint: () => void;
  onOpenReel: () => void;
  onCastVote: (choice: 'A' | 'B' | 'TIE') => void;
  onRestartExhibit: () => void;
  onExit: () => void;
}

export function DebateStage({
  session,
  currentTurn,
  currentTurnIndex,
  currentBeat,
  currentBeatIndex,
  turnProgress,
  isPlaying,
  voiceEnabled,
  audioLoading,
  audioLevels,
  isGeneratingNext,
  researchPhaseText,
  generationError,
  allSourcesCount,
  canGenerateMore,
  voteTally,
  onTogglePlay,
  onPrevBeat,
  onNextBeat,
  onSelectRound,
  onToggleVoice,
  onGenerateNextTurn,
  onOpenSources,
  onOpenTranscript,
  onOpenBlueprint,
  onOpenReel,
  onCastVote,
  onRestartExhibit,
  onExit,
}: DebateStageProps) {
  const speaker = currentTurn.speaker;
  const accentColor =
    speaker === 'A' ? '#F48148' : speaker === 'B' ? '#3FD3B0' : '#F5C451';
  const speakerBadgeTextColor = '#0B1B2B';

  const activeSource: DebateSource | undefined =
    typeof currentBeat.sourceIndex === 'number'
      ? currentTurn.sources[currentBeat.sourceIndex]
      : currentTurn.sources[0];

  const rounds = Array.from({ length: session.totalRounds }, (_, i) => i + 1);
  const completedRounds = new Set(session.turns.map((t) => t.round));
  const totalVotes = voteTally.A + voteTally.B + voteTally.TIE;
  const isAtFinalVerdict = Boolean(currentTurn.isVerdict);

  return (
    <div
      className="min-h-screen flex flex-col bg-[#0B1B2B] text-[#0F1F2E]"
      data-testid="debate-stage"
      data-round={currentTurn.round}
      data-speaker={speaker}
    >
      {/* Top Broadcast / Museum Header Bar (#0B1B2B) */}
      <header className="w-full bg-[#0B1B2B] text-white px-5 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-4 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            aria-label="Return to exhibit lobby"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2.5 min-w-0 font-mono text-xs sm:text-sm tracking-[0.14em] uppercase">
            <span className="font-semibold text-white truncate max-w-[180px] sm:max-w-[260px]">
              {session.shortTitle}
            </span>
            <span className="text-white/35 hidden sm:inline" aria-hidden="true">/</span>
            <span className="text-white/75 whitespace-nowrap hidden sm:inline">THE DEBATE</span>
          </div>
        </div>

        {/* Center 5-Segment Round Progress Indicator (matches reference video) */}
        <nav
          aria-label="Debate rounds"
          className="hidden md:flex items-center gap-2"
        >
          {rounds.map((r) => {
            const isActive = !currentTurn.isVerdict && currentTurn.round === r;
            const isPast = currentTurn.isVerdict || r < currentTurn.round;
            const isAvailable = completedRounds.has(r);
            return (
              <button
                key={r}
                type="button"
                disabled={!isAvailable}
                onClick={() => onSelectRound(r)}
                aria-label={`Jump to Round ${r}`}
                aria-current={isActive ? 'step' : undefined}
                className={`h-2 rounded-full transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                  isAvailable ? 'cursor-pointer' : 'cursor-default'
                }`}
                style={{
                  width: isActive ? '44px' : '32px',
                  backgroundColor: isActive
                    ? accentColor
                    : isPast
                      ? `${accentColor}99`
                      : isAvailable
                        ? 'rgba(255,255,255,0.45)'
                        : 'rgba(255,255,255,0.18)',
                }}
              />
            );
          })}
        </nav>

        {/* Right Round Counter */}
        <div className="flex items-center gap-4 shrink-0">
          <span
            className="font-mono text-xs sm:text-sm font-semibold tracking-[0.12em] tabular-nums whitespace-nowrap"
            style={{ color: accentColor }}
            data-testid="round-counter"
          >
            {formatRoundCode(currentTurn.round, session.totalRounds, currentTurn.isVerdict)}
          </span>
        </div>
      </header>

      {/* Main Warm Archival Paper Stage (#F9F4E8) */}
      <main className="relative flex-1 bg-[#F9F4E8] px-5 sm:px-10 lg:px-16 py-6 sm:py-10 lg:py-12 flex flex-col justify-center">
        <div className="w-full max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-stretch">
          {/* Left Column: Speaker Tag, Kinetic Display Pull-Quote, Metadata */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-5 sm:gap-6">
            <div className="space-y-4 sm:space-y-6">
              {/* Speaker Nameplate (faithful to reference video) */}
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className="inline-flex items-center px-5 py-1.5 rounded-full text-xs sm:text-[13px] font-bold tracking-[0.14em] uppercase"
                  style={{
                    backgroundColor: accentColor,
                    color: speakerBadgeTextColor,
                  }}
                >
                  {currentTurn.speakerLabel}
                </span>
                <span className="text-xs sm:text-sm font-medium text-[#0F1F2E]/65">
                  {currentTurn.phaseLabel}
                  {speaker === 'B' && ` · ${session.speakers.B.roleTitle}`}
                  {speaker === 'A' && ` · ${session.speakers.A.roleTitle}`}
                </span>
              </div>

              {/* Giant Kinetic Pull-Quote */}
              <div className="min-h-[84px] sm:min-h-[168px] flex items-center">
                <AnimatePresence mode="wait">
                  <motion.h1
                    key={currentBeat.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-[-0.025em] leading-[1.08] text-[#0F1F2E] [text-wrap:balance]"
                    data-testid="active-headline"
                  >
                    {currentBeat.headline}
                  </motion.h1>
                </AnimatePresence>
              </div>

              {/* Short Accent Bar (matches reference video) */}
              <div
                className="w-12 h-1 rounded-full transition-colors duration-300"
                style={{ backgroundColor: accentColor }}
              />
            </div>

            {/* Bottom Metadata & Live Research / Verdict Status */}
            <div className="space-y-4">
              {isAtFinalVerdict && currentTurn.verdictSummary && (
                <div className="p-4 rounded-xl bg-[#0B1B2B]/[0.04] border border-[#0F1F2E]/10 space-y-3">
                  <p className="text-sm text-[#0F1F2E]/85 leading-relaxed">
                    {currentTurn.verdictSummary}
                  </p>
                  <div className="pt-2 border-t border-[#0F1F2E]/10 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#0F1F2E]/75">
                        Visitor Exhibit Poll — Which side had the stronger case?
                      </span>
                      <span className="font-mono text-[11px] text-[#0F1F2E]/55 tabular-nums">
                        {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onCastVote('B')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                          voteTally.userVote === 'B'
                            ? 'bg-[#3FD3B0] text-[#0B1B2B]'
                            : 'bg-white border border-[#0F1F2E]/15 text-[#0F1F2E] hover:bg-[#3FD3B0]/20'
                        }`}
                      >
                        Speaker B ({totalVotes > 0 ? Math.round((voteTally.B / totalVotes) * 100) : 0}%)
                      </button>
                      <button
                        type="button"
                        onClick={() => onCastVote('A')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                          voteTally.userVote === 'A'
                            ? 'bg-[#F48148] text-[#0B1B2B]'
                            : 'bg-white border border-[#0F1F2E]/15 text-[#0F1F2E] hover:bg-[#F48148]/20'
                        }`}
                      >
                        Speaker A ({totalVotes > 0 ? Math.round((voteTally.A / totalVotes) * 100) : 0}%)
                      </button>
                      <button
                        type="button"
                        onClick={() => onCastVote('TIE')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                          voteTally.userVote === 'TIE'
                            ? 'bg-[#0B1B2B] text-white'
                            : 'bg-white border border-[#0F1F2E]/15 text-[#0F1F2E] hover:bg-[#0B1B2B]/10'
                        }`}
                      >
                        Tie ({totalVotes > 0 ? Math.round((voteTally.TIE / totalVotes) * 100) : 0}%)
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {isGeneratingNext && (
                <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#0F1F2E]/75 font-medium">
                  <Loader2 className="w-4 h-4 animate-spin text-[#0B1B2B] shrink-0" />
                  <span>{researchPhaseText || 'Next speaker is listening & researching live sources...'}</span>
                </div>
              )}

              {generationError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-[#F48148]/15 border border-[#F48148]/50 text-xs sm:text-sm text-[#0F1F2E] flex items-center justify-between gap-3"
                >
                  <span>{generationError}</span>
                  <button
                    type="button"
                    onClick={onGenerateNextTurn}
                    className="px-3 py-1.5 rounded-lg bg-[#0B1B2B] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Retry Research
                  </button>
                </div>
              )}

              <div className="pt-3 border-t border-[#0F1F2E]/12 flex flex-wrap items-center justify-between gap-3 text-[11px] sm:text-xs font-mono tracking-[0.08em] uppercase text-[#0F1F2E]/60">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span>{session.isPreseeded ? 'ORIGINAL DIALOGUE' : 'LIVE WEB RESEARCH'}</span>
                  <span aria-hidden="true">/</span>
                  <span>{voiceEnabled ? 'SYNTHETIC VOICES' : 'CAPTION MODE'}</span>
                  <span aria-hidden="true">/</span>
                  <span className="tabular-nums">
                    BEAT {currentBeatIndex + 1} OF {currentTurn.beats.length}
                  </span>
                </div>
                {currentTurn.sources.length > 0 && (
                  <button
                    type="button"
                    onClick={onOpenSources}
                    className="text-[#0F1F2E] font-semibold hover:underline cursor-pointer whitespace-nowrap"
                  >
                    {currentTurn.sources.length} CITED {currentTurn.sources.length === 1 ? 'SOURCE' : 'SOURCES'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Animated Museum Visual Plinth */}
          <div className="lg:col-span-6 flex flex-col">
            <ExhibitVisualStage
              beat={currentBeat}
              speaker={speaker}
              activeSource={activeSource}
              isPlaying={isPlaying}
              onOpenSources={onOpenSources}
            />
          </div>
        </div>
      </main>

      {/* Boundary Audio Waveform straddling Stage and Caption Dock */}
      <div className="relative h-0 flex items-center justify-center z-20 pointer-events-none">
        <AudioWaveform
          speaker={speaker}
          active={isPlaying || audioLoading}
          levels={audioLevels}
        />
      </div>

      {/* Bottom Live Caption & Kiosk Control Dock (#0B1B2B) */}
      <footer className="relative bg-[#0B1B2B] text-white shrink-0">
        {/* Top Turn Progress Hairline */}
        <div className="w-full h-1 bg-white/10 overflow-hidden">
          <div
            className="h-full transition-all duration-200 ease-linear"
            style={{
              width: `${Math.max(2, Math.min(100, Math.round(turnProgress * 100)))}%`,
              backgroundColor: accentColor,
            }}
          />
        </div>

        {/* Live Closed-Captions Area */}
        <div className="max-w-[980px] mx-auto px-6 sm:px-10 pt-7 pb-4 min-h-[108px] flex items-center justify-center text-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={currentBeat.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="text-lg sm:text-xl lg:text-[22px] font-semibold leading-snug text-white tracking-[0.005em] [text-wrap:balance]"
              data-testid="live-caption"
            >
              {currentBeat.caption}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Kiosk Control Bar */}
        <div className="max-w-[1280px] mx-auto px-5 sm:px-10 pb-5 pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/10">
          {/* Left Playback Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onPrevBeat}
              disabled={currentTurnIndex === 0 && currentBeatIndex === 0}
              aria-label="Previous beat"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause debate' : 'Play debate'}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-lg font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              style={{
                backgroundColor: accentColor,
                color: '#0B1B2B',
              }}
            >
              {audioLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>{audioLoading ? 'Synthesizing...' : isPlaying ? 'Pause' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={onNextBeat}
              aria-label="Next beat"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onToggleVoice}
              aria-label={voiceEnabled ? 'Mute AI voices' : 'Enable AI voices'}
              className={`inline-flex items-center gap-1.5 px-3 h-10 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                voiceEnabled
                  ? 'bg-white/12 text-white hover:bg-white/18'
                  : 'text-white/65 hover:text-white hover:bg-white/10'
              }`}
            >
              {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span className="hidden sm:inline">{voiceEnabled ? 'Voice On' : 'Voice Off'}</span>
            </button>

            {canGenerateMore && !isGeneratingNext && (
              <button
                type="button"
                onClick={onGenerateNextTurn}
                className="inline-flex items-center gap-1.5 px-3 h-10 rounded-lg bg-white/10 hover:bg-white/16 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Research Next Turn</span>
              </button>
            )}

            {isAtFinalVerdict && (
              <button
                type="button"
                onClick={onRestartExhibit}
                className="inline-flex items-center gap-1.5 px-3 h-10 rounded-lg bg-white/10 hover:bg-white/16 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>
            )}
          </div>

          {/* Right Museum Utility Drawers */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onOpenSources}
              className="inline-flex items-center gap-1.5 px-3 h-10 rounded-lg text-xs font-medium text-white/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4" />
              <span>Sources ({allSourcesCount})</span>
            </button>

            <button
              type="button"
              onClick={onOpenTranscript}
              className="inline-flex items-center gap-1.5 px-3 h-10 rounded-lg text-xs font-medium text-white/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileText className="w-4 h-4" />
              <span>Transcript</span>
            </button>

            <button
              type="button"
              onClick={onOpenBlueprint}
              className="inline-flex items-center gap-1.5 px-3 h-10 rounded-lg text-xs font-medium text-white/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Cpu className="w-4 h-4" />
              <span className="hidden md:inline">How It Works</span>
            </button>

            {session.isPreseeded && (
              <button
                type="button"
                onClick={onOpenReel}
                className="inline-flex items-center gap-1.5 px-3 h-10 rounded-lg text-xs font-medium text-white/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Film className="w-4 h-4" />
                <span className="hidden md:inline">Original Reel</span>
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
