import type { SpeakerId } from '../types/debate';

interface AudioWaveformProps {
  speaker: SpeakerId;
  active: boolean;
  levels?: number[];
}

const BAR_WEIGHTS = [
  0.18, 0.28, 0.42, 0.35, 0.58, 0.72, 0.48, 0.85, 0.95, 0.68, 1.0,
  0.82, 0.92, 0.74, 0.56, 0.66, 0.44, 0.32, 0.24, 0.18,
];

export function AudioWaveform({ speaker, active, levels }: AudioWaveformProps) {
  const color =
    speaker === 'A' ? '#F48148' : speaker === 'B' ? '#3FD3B0' : '#F5C451';

  return (
    <div
      className="flex items-center justify-center gap-[3px] h-9 px-3"
      aria-hidden="true"
      data-testid="audio-waveform"
    >
      {BAR_WEIGHTS.map((weight, idx) => {
        const liveLevel = levels && levels[idx] !== undefined ? levels[idx] : null;
        const heightPx = active
          ? liveLevel !== null
            ? Math.max(6, Math.round(liveLevel * 36))
            : Math.max(7, Math.round(weight * 34))
          : Math.max(4, Math.round(weight * 16));

        return (
          <span
            key={idx}
            className="w-[3.5px] rounded-full transition-transform duration-150"
            style={{
              height: `${heightPx}px`,
              backgroundColor: color,
              animation:
                active && liveLevel === null
                  ? `wave-bar ${0.55 + (idx % 5) * 0.14}s ease-in-out ${(idx % 7) * 0.07}s infinite`
                  : undefined,
              opacity: active ? 1 : 0.78,
            }}
          />
        );
      })}
    </div>
  );
}
