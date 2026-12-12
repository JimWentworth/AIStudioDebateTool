import { ExternalLink } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { DebateBeat, DebateSource, SpeakerId } from '../types/debate';

interface ExhibitVisualStageProps {
  beat: DebateBeat;
  speaker: SpeakerId;
  activeSource?: DebateSource;
  isPlaying: boolean;
  onOpenSources: () => void;
}

const INK = '#0F1F2E';
const TEAL = '#3FD3B0';
const CORAL = '#F48148';
const GOLD = '#F5C451';

function getSpeakerColor(speaker: SpeakerId): string {
  if (speaker === 'A') return CORAL;
  if (speaker === 'B') return TEAL;
  return GOLD;
}

function BalanceScaleSvg({ tilt = 0 }: { tilt?: number }) {
  // tilt: +1 tips teal right pan down slightly, -1 tips orange left pan down
  const angle = tilt * 6;
  return (
    <svg
      viewBox="0 0 360 280"
      className="w-full h-full max-w-[330px] max-h-[260px]"
      role="img"
      aria-label="Animated balance scale weighing both arguments"
    >
      {/* Base */}
      <line x1="120" y1="238" x2="240" y2="238" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <line x1="180" y1="74" x2="180" y2="236" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      {/* Tilting beam assembly */}
      <motion.g
        style={{ transformOrigin: '180px 76px' }}
        animate={{ rotate: [angle - 1.8, angle + 1.8, angle - 1.8] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <line x1="78" y1="76" x2="282" y2="76" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        {/* Left strings + Orange pan */}
        <line x1="88" y1="76" x2="54" y2="154" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        <line x1="88" y1="76" x2="122" y2="154" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        <path
          d="M 48 154 L 128 154 A 40 36 0 0 1 48 154 Z"
          fill={CORAL}
          stroke={INK}
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        {/* Right strings + Teal pan */}
        <line x1="272" y1="76" x2="238" y2="154" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        <line x1="272" y1="76" x2="306" y2="154" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        <path
          d="M 232 154 L 312 154 A 40 36 0 0 1 232 154 Z"
          fill={TEAL}
          stroke={INK}
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
      </motion.g>
      {/* Center pivot */}
      <circle cx="180" cy="76" r="10" fill={GOLD} stroke={INK} strokeWidth="4.5" />
    </svg>
  );
}

function EvidenceChecklistSvg({
  accent,
  points,
}: {
  accent: string;
  points?: string[];
}) {
  const rows = points && points.length > 0 ? points.slice(0, 3) : null;
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3">
      <svg
        viewBox="0 0 320 230"
        className="w-full max-w-[260px] h-auto"
        role="img"
        aria-label="Archival evidence checklist document"
      >
        {/* Back offset sheet */}
        <rect
          x="84"
          y="30"
          width="162"
          height="182"
          rx="12"
          fill={accent}
          stroke={INK}
          strokeWidth="4"
        />
        {/* Front ivory document */}
        <rect
          x="68"
          y="16"
          width="162"
          height="182"
          rx="12"
          fill="#FAF6EC"
          stroke={INK}
          strokeWidth="4"
        />
        {[0, 1, 2].map((row) => {
          const cy = 62 + row * 46;
          return (
            <motion.g
              key={row}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: row * 0.14, duration: 0.35 }}
            >
              <circle cx="98" cy={cy} r="13" fill={accent} stroke={INK} strokeWidth="3" />
              <path
                d={`M ${92} ${cy} L ${96.5} ${cy + 4.5} L ${104.5} ${cy - 4.5}`}
                fill="none"
                stroke={INK}
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <line x1="122" y1={cy - 4} x2="206" y2={cy - 4} stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
              <line x1="122" y1={cy + 8} x2="180" y2={cy + 8} stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
            </motion.g>
          );
        })}
      </svg>
      {rows && (
        <ul className="w-full max-w-[300px] space-y-1.5 text-left px-2">
          {rows.map((pt, i) => (
            <li
              key={i}
              className="flex items-start gap-2 text-xs font-medium text-[#0F1F2E]/85 leading-snug"
            >
              <span
                className="mt-1 inline-block w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: accent }}
              />
              <span>{pt}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function WarningAlertSvg() {
  return (
    <svg
      viewBox="0 0 320 260"
      className="w-full h-full max-w-[280px] max-h-[235px]"
      role="img"
      aria-label="Warning alert hazard symbol"
    >
      <motion.g
        style={{ transformOrigin: '160px 140px' }}
        animate={{ scale: [1, 1.03, 1] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path
          d="M 160 28 L 284 228 Q 290 238 278 238 L 42 238 Q 30 238 36 228 Z"
          fill={GOLD}
          stroke={INK}
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <line x1="160" y1="98" x2="160" y2="168" stroke={INK} strokeWidth="14" strokeLinecap="round" />
        <circle cx="160" cy="202" r="9.5" fill={INK} />
      </motion.g>
    </svg>
  );
}

const NET_LAYERS = [
  [
    { x: 52, y: 78 },
    { x: 52, y: 138 },
    { x: 52, y: 198 },
  ],
  [
    { x: 124, y: 52 },
    { x: 124, y: 108 },
    { x: 124, y: 168 },
    { x: 124, y: 224 },
  ],
  [
    { x: 204, y: 52 },
    { x: 204, y: 108 },
    { x: 204, y: 168 },
    { x: 204, y: 224 },
  ],
  [
    { x: 276, y: 78 },
    { x: 276, y: 138 },
    { x: 276, y: 198 },
  ],
];

function NeuralNetworkSvg({ accent }: { accent: string }) {
  const edges: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  for (let l = 0; l < NET_LAYERS.length - 1; l += 1) {
    for (const a of NET_LAYERS[l]) {
      for (const b of NET_LAYERS[l + 1]) {
        edges.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
      }
    }
  }

  return (
    <svg
      viewBox="0 0 328 276"
      className="w-full h-full max-w-[330px] max-h-[260px]"
      role="img"
      aria-label="Animated neural network architecture diagram"
    >
      {edges.map((e, i) => (
        <line
          key={i}
          x1={e.x1}
          y1={e.y1}
          x2={e.x2}
          y2={e.y2}
          stroke="#475569"
          strokeOpacity="0.45"
          strokeWidth="1.6"
        />
      ))}
      {/* Animated signal packets traveling left to right */}
      {[0, 3, 6].map((edgeIdx, pIdx) => {
        const e = edges[edgeIdx * 4 % edges.length];
        return (
          <motion.circle
            key={`sig-${pIdx}`}
            r="4.5"
            fill={GOLD}
            stroke={INK}
            strokeWidth="1.5"
            animate={{
              cx: [e.x1, e.x2],
              cy: [e.y1, e.y2],
              opacity: [0, 1, 0],
            }}
            transition={{
              duration: 1.9 + pIdx * 0.4,
              repeat: Infinity,
              delay: pIdx * 0.55,
              ease: 'easeInOut',
            }}
          />
        );
      })}
      {NET_LAYERS.map((layer, lIdx) =>
        layer.map((node, nIdx) => {
          const filled = (lIdx + nIdx) % 2 === 0;
          return (
            <motion.circle
              key={`${lIdx}-${nIdx}`}
              cx={node.x}
              cy={node.y}
              r="11.5"
              fill={filled ? accent : '#FFFFFF'}
              stroke={INK}
              strokeWidth="2.8"
              animate={filled ? { scale: [1, 1.08, 1] } : undefined}
              transition={{
                duration: 2.4,
                repeat: Infinity,
                delay: (lIdx + nIdx) * 0.2,
              }}
            />
          );
        }),
      )}
    </svg>
  );
}

function MagnifyingAuditSvg({
  accent,
  isPlaying,
}: {
  accent: string;
  isPlaying: boolean;
}) {
  const barHeights = [20, 34, 52, 64, 42, 60, 48, 28];
  return (
    <svg
      viewBox="0 0 340 276"
      className="w-full h-full max-w-[330px] max-h-[260px]"
      role="img"
      aria-label="Magnifying glass auditing neural network signal patterns"
    >
      {/* Background subtle network */}
      <g opacity="0.55">
        {NET_LAYERS[0].map((a, i) =>
          NET_LAYERS[1].map((b, j) => (
            <line
              key={`bg-${i}-${j}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="#64748B"
              strokeWidth="1.4"
            />
          )),
        )}
        {NET_LAYERS[2].map((a, i) =>
          NET_LAYERS[3].map((b, j) => (
            <line
              key={`bg2-${i}-${j}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="#64748B"
              strokeWidth="1.4"
            />
          )),
        )}
        {[...NET_LAYERS[0], ...NET_LAYERS[3]].map((node, idx) => (
          <circle
            key={`bg-n-${idx}`}
            cx={node.x}
            cy={node.y}
            r="9.5"
            fill={idx % 2 === 0 ? accent : '#FFFFFF'}
            stroke={INK}
            strokeWidth="2.2"
          />
        ))}
      </g>

      {/* Magnifying glass handle */}
      <line
        x1="210"
        y1="176"
        x2="264"
        y2="232"
        stroke={INK}
        strokeWidth="15"
        strokeLinecap="round"
      />
      <line
        x1="210"
        y1="176"
        x2="264"
        y2="232"
        stroke="#FFFFFF"
        strokeWidth="5"
        strokeLinecap="round"
      />

      {/* Lens outer bezel */}
      <circle cx="164" cy="128" r="68" fill="#FAF6EC" stroke={INK} strokeWidth="6" />
      {/* Dark interior scope */}
      <circle cx="164" cy="128" r="54" fill={INK} />

      {/* Live audio/activation bars inside lens */}
      {barHeights.map((h, i) => {
        const x = 126 + i * 10.8;
        return (
          <motion.rect
            key={i}
            x={x}
            y={128 - h / 2}
            width="5.5"
            height={h}
            rx="2.75"
            fill={accent}
            style={{ transformOrigin: `${x + 2.75}px 128px` }}
            animate={
              isPlaying
                ? { scaleY: [0.45, 1.05, 0.55, 0.95, 0.45] }
                : { scaleY: 0.75 }
            }
            transition={{
              duration: 1.4 + (i % 3) * 0.25,
              repeat: Infinity,
              delay: i * 0.08,
              ease: 'easeInOut',
            }}
          />
        );
      })}
    </svg>
  );
}

function TimingClockSvg({ accent }: { accent: string }) {
  const ticks = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg
      viewBox="0 0 300 260"
      className="w-full h-full max-w-[270px] max-h-[245px]"
      role="img"
      aria-label="Animated clock illustrating pacing and timing gap"
    >
      <circle cx="150" cy="130" r="96" fill="#FFFFFF" stroke={INK} strokeWidth="6" />
      {ticks.map((deg) => {
        const rad = ((deg - 90) * Math.PI) / 180;
        const r1 = deg % 90 === 0 ? 73 : 80;
        const r2 = 88;
        return (
          <line
            key={deg}
            x1={150 + Math.cos(rad) * r1}
            y1={130 + Math.sin(rad) * r1}
            x2={150 + Math.cos(rad) * r2}
            y2={130 + Math.sin(rad) * r2}
            stroke={INK}
            strokeWidth={deg % 90 === 0 ? '4.5' : '2.8'}
            strokeLinecap="round"
          />
        );
      })}
      {/* Hour hand */}
      <motion.line
        x1="150"
        y1="130"
        x2="110"
        y2="104"
        stroke={INK}
        strokeWidth="7"
        strokeLinecap="round"
        style={{ transformOrigin: '150px 130px' }}
        animate={{ rotate: [0, 360] }}
        transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
      />
      {/* Fast accent hand */}
      <motion.line
        x1="150"
        y1="130"
        x2="150"
        y2="62"
        stroke={accent}
        strokeWidth="5.5"
        strokeLinecap="round"
        style={{ transformOrigin: '150px 130px' }}
        animate={{ rotate: [0, 360] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
      />
      <circle cx="150" cy="130" r="8" fill={INK} />
    </svg>
  );
}

function DataComparisonSvg({
  beat,
  accent,
}: {
  beat: DebateBeat;
  accent: string;
}) {
  const metrics =
    beat.visualMetrics && beat.visualMetrics.length > 0
      ? beat.visualMetrics
      : [
          { label: 'Observed pace', value: 82, unit: '%', accent: 'B' as const },
          { label: 'Counter benchmark', value: 34, unit: '%', accent: 'A' as const },
        ];
  const maxVal = Math.max(...metrics.map((m) => Math.abs(m.value)), 1);

  return (
    <div className="w-full max-w-[320px] px-3 py-4 space-y-5">
      {metrics.map((m, idx) => {
        const pct = Math.max(12, Math.min(100, Math.round((Math.abs(m.value) / maxVal) * 100)));
        const fill = m.accent === 'A' ? CORAL : m.accent === 'B' ? TEAL : accent;
        return (
          <div key={idx} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3 text-xs font-semibold text-[#0F1F2E]">
              <span className="truncate">{m.label}</span>
              <span className="font-mono tabular-nums text-sm font-bold shrink-0">
                {m.value}
                {m.unit ? ` ${m.unit}` : ''}
              </span>
            </div>
            <div className="h-7 w-full rounded-lg bg-[#FAF6EC] border-2 border-[#0F1F2E] overflow-hidden p-0.5">
              <motion.div
                className="h-full rounded-[4px]"
                style={{ backgroundColor: fill }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: pct / 100 }}
                transition={{ duration: 0.65, delay: idx * 0.14, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function GlobeNetworkSvg({ accent }: { accent: string }) {
  const nodes = [
    { x: 112, y: 88 },
    { x: 192, y: 78 },
    { x: 222, y: 144 },
    { x: 158, y: 184 },
    { x: 96, y: 150 },
    { x: 160, y: 124 },
  ];
  return (
    <svg
      viewBox="0 0 320 260"
      className="w-full h-full max-w-[290px] max-h-[245px]"
      role="img"
      aria-label="Global distributed network diagram"
    >
      <circle cx="160" cy="130" r="94" fill="#FAF6EC" stroke={INK} strokeWidth="5" />
      <ellipse cx="160" cy="130" rx="46" ry="94" fill="none" stroke="#94A3B8" strokeWidth="2" />
      <line x1="66" y1="130" x2="254" y2="130" stroke="#94A3B8" strokeWidth="2" />
      <path d="M 80 86 Q 160 106 240 86" fill="none" stroke="#94A3B8" strokeWidth="1.8" />
      <path d="M 80 174 Q 160 154 240 174" fill="none" stroke="#94A3B8" strokeWidth="1.8" />
      {nodes.slice(0, 5).map((n, i) => (
        <line
          key={`arc-${i}`}
          x1={n.x}
          y1={n.y}
          x2={nodes[5].x}
          y2={nodes[5].y}
          stroke={INK}
          strokeWidth="2.4"
          strokeDasharray="4 4"
        />
      ))}
      {nodes.map((n, i) => (
        <motion.circle
          key={i}
          cx={n.x}
          cy={n.y}
          r={i === 5 ? 11 : 8}
          fill={i % 2 === 0 ? accent : GOLD}
          stroke={INK}
          strokeWidth="3"
          animate={{ scale: [1, 1.12, 1] }}
          transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.25 }}
        />
      ))}
    </svg>
  );
}

export function ExhibitVisualStage({
  beat,
  speaker,
  activeSource,
  isPlaying,
  onOpenSources,
}: ExhibitVisualStageProps) {
  const accent = getSpeakerColor(speaker);

  return (
    <div
      className="relative flex flex-col justify-between h-full min-h-[290px] rounded-2xl bg-[#E3EAEB] p-6 sm:p-7 overflow-hidden"
      data-testid="exhibit-visual-plinth"
    >
      {/* Diagram viewport */}
      <div className="flex-1 flex items-center justify-center min-h-[220px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${beat.id}-${beat.visualType}`}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="w-full h-full flex items-center justify-center"
          >
            {beat.visualType === 'balance_scale' && (
              <BalanceScaleSvg tilt={beat.scaleTilt ?? (speaker === 'B' ? 1 : -1)} />
            )}
            {beat.visualType === 'evidence_checklist' && (
              <EvidenceChecklistSvg accent={accent} points={beat.visualPoints} />
            )}
            {beat.visualType === 'warning_alert' && <WarningAlertSvg />}
            {beat.visualType === 'neural_network' && <NeuralNetworkSvg accent={accent} />}
            {beat.visualType === 'magnifying_audit' && (
              <MagnifyingAuditSvg accent={accent} isPlaying={isPlaying} />
            )}
            {beat.visualType === 'timing_clock' && <TimingClockSvg accent={accent} />}
            {beat.visualType === 'data_comparison' && (
              <DataComparisonSvg beat={beat} accent={accent} />
            )}
            {beat.visualType === 'globe_network' && <GlobeNetworkSvg accent={accent} />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Museum Figure Caption + Active Verified Source */}
      <div className="mt-4 pt-3 border-t border-[#0F1F2E]/10 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono text-[#0F1F2E]/70 tracking-tight truncate">
          {beat.visualCaption}
        </span>
        {activeSource && (
          <button
            type="button"
            onClick={onOpenSources}
            className="inline-flex items-center gap-1.5 font-medium text-[#0F1F2E] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B1B2B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="truncate max-w-[180px]">Ref: {activeSource.domain}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
