import { useState } from 'react';
import {
  ArrowRight,
  Cpu,
  Film,
  Loader2,
  Mic,
  MicOff,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CURATED_TOPICS, type CuratedTopicPrompt } from '../data/featuredDebate';

interface KioskLobbyProps {
  voiceEnabled: boolean;
  isStartingLive: boolean;
  startError: string | null;
  onToggleVoice: () => void;
  onStartCustomDebate: (topic: string) => void;
  onLaunchFeaturedExhibit: () => void;
  onOpenBlueprint: () => void;
  onOpenReel: () => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function KioskLobby({
  voiceEnabled,
  isStartingLive,
  startError,
  onToggleVoice,
  onStartCustomDebate,
  onLaunchFeaturedExhibit,
  onOpenBlueprint,
  onOpenReel,
}: KioskLobbyProps) {
  const [topicInput, setTopicInput] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);

  const featuredTopic = CURATED_TOPICS[0];
  const livePrompts = CURATED_TOPICS.slice(1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = topicInput.trim();
    if (cleaned.length < 4) {
      setValidationError('Please enter a debate question or topic (at least 4 characters).');
      return;
    }
    setValidationError(null);
    onStartCustomDebate(cleaned);
  };

  const handleVoicePrompt = () => {
    setMicNote(null);
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicNote('Voice dictation is unavailable in this browser. Type your topic below.');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setIsListeningMic(true);
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setTopicInput(transcript);
          setValidationError(null);
        }
      };
      rec.onerror = () => {
        setMicNote('Could not capture audio. Please type your topic directly.');
        setIsListeningMic(false);
      };
      rec.onend = () => {
        setIsListeningMic(false);
      };
      rec.start();
    } catch {
      setIsListeningMic(false);
      setMicNote('Microphone access was declined. Please type your topic below.');
    }
  };

  const handleSelectCurated = (item: CuratedTopicPrompt) => {
    if (item.isFeaturedReplay) {
      onLaunchFeaturedExhibit();
    } else {
      setTopicInput(item.topic);
      setValidationError(null);
      onStartCustomDebate(item.topic);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F4E8] text-[#0F1F2E]">
      {/* Strict 3-Zone Top Bar Contract (#0B1B2B) */}
      <header className="w-full bg-[#0B1B2B] text-white border-b border-white/10">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            The Debate Pavilion
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-white/75"
          >
            <a
              href="#featured"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Featured Exhibit
            </a>
            <a
              href="#topics"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Curated Topics
            </a>
            <button
              type="button"
              onClick={onOpenBlueprint}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={onOpenReel}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Original Reel
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onLaunchFeaturedExhibit}
              className="px-4 py-2 rounded-lg bg-[#3FD3B0] hover:bg-[#32be9d] text-[#0B1B2B] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Launch Exhibit
            </button>
          </div>
        </div>
      </header>

      {/* Main Gallery Canvas */}
      <main id="top" className="flex-1 w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-10 sm:py-14 space-y-16">
        {/* Hero Split: Walk-up Topic Kiosk + Featured Exhibit Showcase */}
        <section
          id="featured"
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch"
        >
          {/* Left Column: Walk-Up Museum Topic Form */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <p className="font-mono text-xs tracking-[0.14em] uppercase text-[#0F1F2E]/60">
                Interactive Gallery Station · 5-Round Live Researched Debate
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-[-0.028em] leading-[1.06] text-[#0F1F2E] [text-wrap:balance]">
                Give two AI minds a contested question. Watch the evidence unfold.
              </h1>
              <p className="text-base sm:text-lg text-[#0F1F2E]/75 max-w-2xl leading-relaxed">
                Enter any topic below. Two opposing AI agents listen closely to each other across five rounds,
                search the live web for current sources, project synchronized diagrams, and narrate with distinct
                synthetic voices and live captions.
              </p>
            </div>

            {/* Walk-up Kiosk Input Form */}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-2">
                <label
                  htmlFor="kiosk-topic-input"
                  className="block text-sm font-semibold text-[#0F1F2E]"
                >
                  Propose a debate topic for the pavilion
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <input
                      id="kiosk-topic-input"
                      type="text"
                      value={topicInput}
                      onChange={(e) => {
                        setTopicInput(e.target.value);
                        if (validationError) setValidationError(null);
                      }}
                      placeholder="e.g. Should cities ban private cars downtown?"
                      disabled={isStartingLive}
                      aria-invalid={Boolean(validationError)}
                      aria-describedby={validationError ? 'topic-error' : undefined}
                      className="w-full h-13 pl-4 pr-12 rounded-xl bg-white border border-[#0F1F2E]/20 text-[#0F1F2E] placeholder:text-[#0F1F2E]/40 text-base focus:outline-none focus:border-[#0B1B2B] focus:ring-2 focus:ring-[#3FD3B0]/50 transition-all"
                    />
                    <button
                      type="button"
                      onClick={handleVoicePrompt}
                      disabled={isStartingLive}
                      aria-label={isListeningMic ? 'Listening for voice topic' : 'Speak debate topic'}
                      title="Speak debate topic"
                      className={`absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                        isListeningMic
                          ? 'bg-[#F48148] text-[#0B1B2B]'
                          : 'text-[#0F1F2E]/60 hover:text-[#0F1F2E] hover:bg-[#0F1F2E]/5'
                      }`}
                    >
                      {isListeningMic ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isStartingLive}
                    className="h-13 px-6 rounded-xl bg-[#0B1B2B] hover:bg-[#142c44] disabled:opacity-60 text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isStartingLive ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Framing &amp; Researching...</span>
                      </>
                    ) : (
                      <>
                        <span>Start Live Debate</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>

              {validationError && (
                <p id="topic-error" role="alert" className="text-sm font-medium text-[#B94816]">
                  {validationError}
                </p>
              )}

              {micNote && (
                <p className="text-xs font-medium text-[#0F1F2E]/65">{micNote}</p>
              )}

              {startError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-[#F48148]/15 border border-[#F48148]/45 text-sm text-[#0F1F2E]"
                >
                  {startError}
                </div>
              )}

              {/* Subtle Kiosk Audio & Reference Controls */}
              <div className="pt-1 flex flex-wrap items-center gap-5 text-xs sm:text-sm text-[#0F1F2E]/70">
                <button
                  type="button"
                  onClick={onToggleVoice}
                  className="inline-flex items-center gap-2 font-medium text-[#0F1F2E] hover:opacity-80 transition-opacity cursor-pointer"
                >
                  {voiceEnabled ? (
                    <Volume2 className="w-4 h-4 text-[#158068]" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#0F1F2E]/50" />
                  )}
                  <span>
                    Synthetic AI Voices: {voiceEnabled ? 'On (Charon & Kore)' : 'Muted (Captions Only)'}
                  </span>
                </button>
                <span aria-hidden="true" className="text-[#0F1F2E]/25">·</span>
                <span>Google Search Grounding Enabled</span>
              </div>
            </form>
          </div>

          {/* Right Column: Featured Pre-Seeded Exhibit Card (matching Reference Video) */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="flex-1 rounded-2xl bg-[#0B1B2B] text-white p-6 sm:p-7 flex flex-col justify-between gap-6 border border-[#0B1B2B]">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 font-mono text-xs tracking-[0.12em] uppercase">
                  <span className="text-[#3FD3B0] font-semibold">Featured Complete Replay</span>
                  <span className="text-white/55 tabular-nums">05 ROUNDS + VERDICT</span>
                </div>

                {/* Mini Stage Preview Visual */}
                <div className="rounded-xl bg-[#E3EAEB] p-5 flex items-center justify-between gap-4 text-[#0F1F2E]">
                  <div className="space-y-2.5 flex-1 min-w-0">
                    <span className="inline-block px-3 py-1 rounded-full bg-[#3FD3B0] text-[#0B1B2B] font-bold text-[10px] tracking-[0.14em] uppercase">
                      SPEAKER B
                    </span>
                    <p className="text-lg sm:text-xl font-extrabold leading-tight tracking-tight text-[#0F1F2E]">
                      I&apos;m arguing alignment is falling behind.
                    </p>
                    <div className="w-8 h-0.5 bg-[#3FD3B0]" />
                  </div>
                  <svg
                    viewBox="0 0 140 120"
                    className="w-24 h-20 shrink-0"
                    aria-hidden="true"
                  >
                    <line x1="40" y1="104" x2="100" y2="104" stroke="#0F1F2E" strokeWidth="4.5" strokeLinecap="round" />
                    <line x1="70" y1="30" x2="70" y2="102" stroke="#0F1F2E" strokeWidth="4" strokeLinecap="round" />
                    <line x1="26" y1="32" x2="114" y2="32" stroke="#0F1F2E" strokeWidth="4" strokeLinecap="round" />
                    <line x1="30" y1="32" x2="18" y2="66" stroke="#0F1F2E" strokeWidth="2.5" />
                    <line x1="30" y1="32" x2="42" y2="66" stroke="#0F1F2E" strokeWidth="2.5" />
                    <path d="M 14 66 L 46 66 A 16 15 0 0 1 14 66 Z" fill="#F48148" stroke="#0F1F2E" strokeWidth="3" />
                    <line x1="110" y1="32" x2="98" y2="66" stroke="#0F1F2E" strokeWidth="2.5" />
                    <line x1="110" y1="32" x2="122" y2="66" stroke="#0F1F2E" strokeWidth="2.5" />
                    <path d="M 94 66 L 126 66 A 16 15 0 0 1 94 66 Z" fill="#3FD3B0" stroke="#0F1F2E" strokeWidth="3" />
                    <circle cx="70" cy="32" r="5.5" fill="#F5C451" stroke="#0F1F2E" strokeWidth="2.8" />
                  </svg>
                </div>

                <div className="space-y-2">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    {featuredTopic.shortTitle}: Keeping Pace or Falling Behind?
                  </h2>
                  <p className="text-sm text-white/75 leading-relaxed">
                    {featuredTopic.summary}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={onLaunchFeaturedExhibit}
                  className="flex-1 min-w-[180px] h-11 px-4 rounded-xl bg-[#3FD3B0] hover:bg-[#32be9d] text-[#0B1B2B] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Play Interactive Exhibit</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenReel}
                  className="h-11 px-4 rounded-xl bg-white/10 hover:bg-white/16 text-white font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Film className="w-4 h-4" />
                  <span>Original Reel</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Curated Museum Topics Section */}
        <section id="topics" className="space-y-6 pt-6 border-t border-[#0F1F2E]/12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono text-xs tracking-[0.12em] uppercase text-[#0F1F2E]/55">
                01. Live Research Prompts
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F2E]">
                Or select a curated gallery debate
              </h2>
            </div>
            <p className="text-sm text-[#0F1F2E]/65">
              Each selection frames two stances and researches fresh web citations per round.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {livePrompts.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={isStartingLive}
                onClick={() => handleSelectCurated(item)}
                className="group text-left rounded-2xl bg-white border border-[#0F1F2E]/12 hover:border-[#0B1B2B] p-6 flex flex-col justify-between gap-5 transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[#0B1B2B]"
              >
                <div className="space-y-3">
                  <div className="text-xs font-medium text-[#0F1F2E]/55">
                    {item.category} · 5 Rounds
                  </div>
                  <h3 className="text-lg font-bold leading-snug text-[#0F1F2E] group-hover:text-[#0B1B2B]">
                    {item.topic}
                  </h3>
                  <p className="text-sm text-[#0F1F2E]/70 leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#0F1F2E]/10 space-y-2 text-xs">
                  <div className="flex items-start gap-2 text-[#0F1F2E]/80">
                    <span className="font-mono font-bold text-[#158068] shrink-0">B:</span>
                    <span>{item.stanceB}</span>
                  </div>
                  <div className="flex items-start gap-2 text-[#0F1F2E]/80">
                    <span className="font-mono font-bold text-[#B94816] shrink-0">A:</span>
                    <span>{item.stanceA}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Museum Architecture Strip (Answering "How would we build something like that?") */}
        <section className="pt-6 border-t border-[#0F1F2E]/12">
          <div className="rounded-2xl bg-[#E3EAEB] p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="font-mono text-xs tracking-[0.12em] uppercase text-[#0F1F2E]/60">
                02. Exhibition Architecture Blueprint
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-[#0F1F2E]">
                How this interactive museum installation works under the hood
              </h2>
              <p className="text-sm sm:text-base text-[#0F1F2E]/75 leading-relaxed">
                Explore the 4-stage pipeline turning a visitor&apos;s spoken prompt into a live 5-round
                researched debate with pre-fetched counter-arguments, synchronized SVG motion graphics,
                dual synthetic voices, and clickable citations.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenBlueprint}
              className="px-5 py-3 rounded-xl bg-[#0B1B2B] hover:bg-[#142c44] text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Cpu className="w-4 h-4" />
              <span>View Museum Blueprint</span>
            </button>
          </div>
        </section>
      </main>

      <footer className="w-full border-t border-[#0F1F2E]/12 py-6 px-6 sm:px-10 text-xs text-[#0F1F2E]/55">
        <div className="max-w-[1280px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <span>The Debate Pavilion · Interactive Exhibition Prototype</span>
          <span>Live Web Grounding · Dual Synthetic Voices · Synchronized Visual Plinth</span>
        </div>
      </footer>
    </div>
  );
}
