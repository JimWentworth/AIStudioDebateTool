import { X } from 'lucide-react';
import { resolvePublicAssetUrl } from '../lib/apiClient';

interface BlueprintModalProps {
  mode: 'blueprint' | 'reel' | null;
  onClose: () => void;
}

const PIPELINE_STAGES = [
  {
    step: '01',
    title: 'Walk-Up Prompt & Stance Framing',
    detail:
      'A visitor speaks or types any topic at the kiosk touchscreen. A fast framing call generates a short gallery title and two balanced, steel-manned opposing stances (Speaker B & Speaker A) so every debate starts with real tension.',
    tech: 'Web Speech API / Touchscreen Input → Gemini 4 Hydrogen structured JSON',
  },
  {
    step: '02',
    title: 'Listen-First Research Loop (5 Rounds)',
    detail:
      'Instead of generating the whole script upfront, each agent receives the exact transcript of the opponent’s previous turn, invokes live Google Search grounding to find up-to-date studies or news, and crafts a direct rebuttal with verifiable source URLs.',
    tech: 'Turn-by-Turn Orchestrator + Google Search Grounding + Background Pre-Fetch',
  },
  {
    step: '03',
    title: 'Beat Choreography & Visual Director',
    detail:
      'Each spoken turn is structured into 4–6 kinetic beats. Every beat pairs a bold display pull-quote, a clean spoken caption, a synchronized animated SVG diagram (scale, neural graph, audit scope, timeline, data bars), and a cited source link.',
    tech: 'Word-Weight Timeline Alignment + 8 Animated Flat-Vector Exhibit Diagrams',
  },
  {
    step: '04',
    title: 'Dual Synthetic Voices & Live Captions',
    detail:
      'Two distinct neural voices narrate each turn (Charon for Speaker B, Kore for Speaker A). As the WAV audio plays, a Web Audio AnalyserNode drives the boundary waveform while audio.currentTime locks captions and graphics to the spoken words.',
    tech: 'Gemini 3.8 Flash Lite TTS (WAV) + Web Audio API + Kiosk Idle Auto-Reset',
  },
];

export function BlueprintModal({ mode, onClose }: BlueprintModalProps) {
  if (!mode) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0B1B2B]/75 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'blueprint' ? 'How This Museum Exhibit Works' : 'Original Reference Debate Reel'}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#F9F4E8] text-[#0F1F2E] shadow-2xl border border-[#0F1F2E]/15 flex flex-col"
      >
        <div className="px-6 py-5 bg-[#0B1B2B] text-white flex items-center justify-between gap-4 sticky top-0 z-10">
          <div>
            <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#3FD3B0]">
              {mode === 'blueprint' ? 'Exhibition System Architecture' : 'Reference Artifact'}
            </p>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight">
              {mode === 'blueprint'
                ? 'How to Build an Interactive Museum Debate Kiosk'
                : 'Original AI Alignment Debate Reel'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {mode === 'blueprint' ? (
          <div className="p-6 sm:p-8 space-y-8">
            <p className="text-sm sm:text-base text-[#0F1F2E]/80 leading-relaxed">
              This prototype implements the exact real-time museum architecture live in the browser: replacing
              offline video rendering with a <strong>turn-by-turn streaming debate engine</strong> that researches
              each rebuttal while the previous speaker is still talking, so guests experience zero dead air.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {PIPELINE_STAGES.map((stage) => (
                <div
                  key={stage.step}
                  className="rounded-xl bg-white border border-[#0F1F2E]/12 p-5 space-y-2.5"
                >
                  <div className="font-mono text-xs font-bold tracking-[0.12em] text-[#158068]">
                    STAGE {stage.step}
                  </div>
                  <h3 className="text-base font-bold text-[#0F1F2E]">{stage.title}</h3>
                  <p className="text-xs sm:text-sm text-[#0F1F2E]/75 leading-relaxed">
                    {stage.detail}
                  </p>
                  <div className="pt-2 border-t border-[#0F1F2E]/10 font-mono text-[11px] text-[#0F1F2E]/60">
                    {stage.tech}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-[#E3EAEB] p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#0F1F2E]">
                Physical Museum Installation Checklist
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs sm:text-sm text-[#0F1F2E]/80">
                <li>• 55&quot;–65&quot; 4K gallery display + 15&quot; angled walk-up touchscreen plinth</li>
                <li>• Directional overhead sound dome or dual museum handsets for clean acoustics</li>
                <li>• Background pre-fetching hides research latency between Rounds 1–5</li>
                <li>• QR code / transcript export + 90-second idle auto-return to attract loop</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-4">
            <div className="rounded-xl overflow-hidden bg-[#0B1B2B] border border-[#0F1F2E]/15">
              <video
                src={resolvePublicAssetUrl('assets/aistudio/Al_Alignment_Debate_830ea4de.mp4')}
                controls
                playsInline
                className="w-full aspect-video bg-black"
              />
            </div>
            <p className="text-xs sm:text-sm text-[#0F1F2E]/75 leading-relaxed">
              This is the original offline-rendered debate video that inspired the pavilion&apos;s
              real-time interactive layout, color system, kinetic pull-quotes, animated vector diagrams,
              and live bottom captions.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
