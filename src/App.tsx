import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FEATURED_AI_ALIGNMENT_SESSION } from './data/featuredDebate';
import {
  collectAllSources,
  computeBeatRanges,
  estimateTurnDurationMs,
  findActiveBeatIndex,
  getNextTurnDescriptor,
} from './lib/debateEngine';
import { resolveApiUrl } from './lib/apiClient';
import type { DebateSession, DebateTurn, SpeakerId, VisitorVoteTally } from './types/debate';
import { KioskLobby } from './components/KioskLobby';
import { DebateStage } from './components/DebateStage';
import { ExhibitDrawers } from './components/ExhibitDrawers';
import { BlueprintModal } from './components/BlueprintModal';

const POLL_STORAGE_PREFIX = 'debate_pavilion_poll_v1_';

function loadVoteTally(sessionId: string): VisitorVoteTally {
  try {
    const raw = window.localStorage.getItem(`${POLL_STORAGE_PREFIX}${sessionId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as VisitorVoteTally;
      if (
        typeof parsed.A === 'number' &&
        typeof parsed.B === 'number' &&
        typeof parsed.TIE === 'number'
      ) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  // Seed balanced baseline visitor counts on the featured museum exhibit
  if (sessionId === FEATURED_AI_ALIGNMENT_SESSION.id) {
    return { B: 28, A: 21, TIE: 6 };
  }
  return { B: 0, A: 0, TIE: 0 };
}

function saveVoteTally(sessionId: string, tally: VisitorVoteTally) {
  try {
    window.localStorage.setItem(`${POLL_STORAGE_PREFIX}${sessionId}`, JSON.stringify(tally));
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const [session, setSession] = useState<DebateSession | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      return FEATURED_AI_ALIGNMENT_SESSION;
    }
    return null;
  });

  const [currentTurnIndex, setCurrentTurnIndex] = useState(0);
  const [currentBeatIndex, setCurrentBeatIndex] = useState(0);
  const [turnProgress, setTurnProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioLevels, setAudioLevels] = useState<number[] | undefined>(undefined);

  const [isStartingLive, setIsStartingLive] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [isGeneratingNext, setIsGeneratingNext] = useState(false);
  const [researchPhaseText, setResearchPhaseText] = useState<string | undefined>(undefined);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const [activeDrawer, setActiveDrawer] = useState<'sources' | 'transcript' | null>(null);
  const [activeModal, setActiveModal] = useState<'blueprint' | 'reel' | null>(null);
  const [backendAvailable, setBackendAvailable] = useState<boolean>(true);
  const [voteTally, setVoteTally] = useState<VisitorVoteTally>(() =>
    loadVoteTally(FEATURED_AI_ALIGNMENT_SESSION.id),
  );

  // Audio playback & caching refs
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const timerStartRef = useRef<number>(0);
  const elapsedOffsetRef = useRef<number>(0);
  const activeTurnIdRef = useRef<string>('');
  const prefetchingTurnCountRef = useRef<number>(-1);

  const currentTurn: DebateTurn | null = session
    ? session.turns[Math.min(currentTurnIndex, session.turns.length - 1)] ?? null
    : null;

  const currentBeat = currentTurn
    ? currentTurn.beats[Math.min(currentBeatIndex, currentTurn.beats.length - 1)] ??
      currentTurn.beats[0]
    : null;

  const allSources = useMemo(
    () => (session ? collectAllSources(session.turns) : []),
    [session],
  );

  const nextTurnDescriptor = useMemo(() => {
    if (!session || session.isPreseeded) return null;
    return getNextTurnDescriptor(session.turns, session.totalRounds);
  }, [session]);

  const stopAudio = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setAudioLevels(undefined);
  }, []);

  // Detect whether the Express backend is reachable (false on pure static GitHub Pages)
  useEffect(() => {
    let active = true;
    const probeBackend = async () => {
      try {
        const res = await fetch(resolveApiUrl('/api/health'), {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
        if (!active) return;
        if (!res.ok) {
          setBackendAvailable(false);
          return;
        }
        const contentType = res.headers.get('content-type') || '';
        setBackendAvailable(contentType.includes('application/json'));
      } catch {
        if (active) setBackendAvailable(false);
      }
    };
    void probeBackend();
    return () => {
      active = false;
    };
  }, []);

  // Load poll state whenever session switches
  useEffect(() => {
    if (session) {
      setVoteTally(loadVoteTally(session.id));
    }
  }, [session?.id]);

  // Generate the next live turn on demand (or pre-fetch in background)
  const requestNextTurn = useCallback(
    async (targetSession: DebateSession, isBackground = false) => {
      const descriptor = getNextTurnDescriptor(targetSession.turns, targetSession.totalRounds);
      if (!descriptor) return;

      if (prefetchingTurnCountRef.current === targetSession.turns.length) {
        return;
      }
      prefetchingTurnCountRef.current = targetSession.turns.length;

      setIsGeneratingNext(true);
      setGenerationError(null);
      setResearchPhaseText(
        descriptor.isVerdict
          ? 'Weighing both cases & compiling final evidential verdict...'
          : `${descriptor.speaker === 'B' ? 'Speaker B' : 'Speaker A'} is listening & researching live sources for Round ${descriptor.round}...`,
      );

      try {
        const res = await fetch(resolveApiUrl('/api/debate/turn'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: targetSession.topic,
            shortTitle: targetSession.shortTitle,
            speakers: targetSession.speakers,
            history: targetSession.turns.map((t) => ({
              round: t.round,
              speaker: t.speaker,
              speakerLabel: t.speakerLabel,
              fullText: t.fullText,
            })),
            round: descriptor.round,
            totalRounds: targetSession.totalRounds,
            speaker: descriptor.speaker,
            phaseLabel: descriptor.phaseLabel,
            isVerdict: descriptor.isVerdict,
          }),
        });

        const data = (await res.json()) as { turn?: DebateTurn; error?: string };
        if (!res.ok || !data.turn) {
          throw new Error(data.error || 'Could not generate next debate round.');
        }

        const newTurn = data.turn;
        setSession((prev) => {
          if (!prev || prev.id !== targetSession.id) return prev;
          if (prev.turns.some((t) => t.id === newTurn.id)) return prev;
          return {
            ...prev,
            turns: [...prev.turns, newTurn],
          };
        });

        if (!isBackground) {
          setCurrentTurnIndex(targetSession.turns.length);
          setCurrentBeatIndex(0);
          setTurnProgress(0);
          elapsedOffsetRef.current = 0;
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Research request failed.';
        setGenerationError(message);
      } finally {
        setIsGeneratingNext(false);
        setResearchPhaseText(undefined);
        prefetchingTurnCountRef.current = -1;
      }
    },
    [],
  );

  // Launch custom live topic from Kiosk Lobby
  const handleStartCustomDebate = async (topic: string) => {
    if (!backendAvailable) {
      setStartError(
        'Live web-researched custom debates require the Node backend (run via GitHub Codespaces, local `npm run dev`, or set VITE_API_BASE_URL). You can play the complete 5-round Featured Exhibit directly on GitHub Pages.',
      );
      return;
    }

    setIsStartingLive(true);
    setStartError(null);
    stopAudio();

    try {
      const setupRes = await fetch(resolveApiUrl('/api/debate/setup'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic }),
      });
      const setupData = (await setupRes.json()) as {
        shortTitle?: string;
        subtitle?: string;
        speakers?: DebateSession['speakers'];
        error?: string;
      };
      if (!setupRes.ok || !setupData.speakers || !setupData.shortTitle) {
        throw new Error(setupData.error || 'Failed to frame debate topic.');
      }

      const firstTurnRes = await fetch(resolveApiUrl('/api/debate/turn'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          shortTitle: setupData.shortTitle,
          speakers: setupData.speakers,
          history: [],
          round: 1,
          totalRounds: 5,
          speaker: 'B',
          phaseLabel: 'Opening Statement',
          isVerdict: false,
        }),
      });
      const firstTurnData = (await firstTurnRes.json()) as {
        turn?: DebateTurn;
        error?: string;
      };
      if (!firstTurnRes.ok || !firstTurnData.turn) {
        throw new Error(firstTurnData.error || 'Failed to research Round 1.');
      }

      const newSession: DebateSession = {
        id: `live-${Date.now()}`,
        topic,
        shortTitle: setupData.shortTitle,
        subtitle: setupData.subtitle || 'Live Researched Debate',
        totalRounds: 5,
        isPreseeded: false,
        createdAt: new Date().toISOString(),
        speakers: setupData.speakers,
        turns: [firstTurnData.turn],
      };

      setSession(newSession);
      setCurrentTurnIndex(0);
      setCurrentBeatIndex(0);
      setTurnProgress(0);
      elapsedOffsetRef.current = 0;
      setGenerationError(null);
      setIsPlaying(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to start live debate.';
      setStartError(message);
    } finally {
      setIsStartingLive(false);
    }
  };

  const handleLaunchFeaturedExhibit = () => {
    stopAudio();
    setStartError(null);
    setGenerationError(null);
    setSession(FEATURED_AI_ALIGNMENT_SESSION);
    setCurrentTurnIndex(0);
    setCurrentBeatIndex(0);
    setTurnProgress(0);
    elapsedOffsetRef.current = 0;
    setIsPlaying(true);
  };

  // Synthesize or retrieve cached Gemini TTS WAV for a turn (skipped in pure static GitHub Pages mode)
  const fetchTurnAudioUrl = useCallback(
    async (turn: DebateTurn): Promise<string | null> => {
      if (!backendAvailable) return null;
      const cached = audioCacheRef.current.get(turn.id);
      if (cached) return cached;

      try {
        setAudioLoading(true);
        const res = await fetch(resolveApiUrl('/api/debate/tts'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: turn.fullText,
            speaker: turn.speaker,
          }),
        });
        if (!res.ok) {
          return null;
        }
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (!data.audioBase64) return null;

        const binary = atob(data.audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          bytes[i] = binary.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
        const url = URL.createObjectURL(blob);
        audioCacheRef.current.set(turn.id, url);
        return url;
      } catch {
        return null;
      } finally {
        setAudioLoading(false);
      }
    },
    [backendAvailable],
  );

  // Advance to next turn or trigger next research round automatically
  const advanceAfterTurnComplete = useCallback(() => {
    if (!session) return;
    const nextIdx = currentTurnIndex + 1;
    if (nextIdx < session.turns.length) {
      setCurrentTurnIndex(nextIdx);
      setCurrentBeatIndex(0);
      setTurnProgress(0);
      elapsedOffsetRef.current = 0;
    } else if (!session.isPreseeded && getNextTurnDescriptor(session.turns, session.totalRounds)) {
      setIsPlaying(false);
      void requestNextTurn(session, false).then(() => {
        setIsPlaying(true);
      });
    } else {
      setIsPlaying(false);
      setTurnProgress(1);
    }
  }, [session, currentTurnIndex, requestNextTurn]);

  // Background pre-fetch next live turn when playing the last available turn
  useEffect(() => {
    if (!session || session.isPreseeded || !isPlaying || isGeneratingNext) return;
    if (currentTurnIndex === session.turns.length - 1 && nextTurnDescriptor) {
      void requestNextTurn(session, true);
    }
  }, [session, isPlaying, isGeneratingNext, currentTurnIndex, nextTurnDescriptor, requestNextTurn]);

  // Main Playback & Synchronization Loop (Voice WAV or Silent Caption Pacing)
  useEffect(() => {
    if (!session || !currentTurn || !isPlaying) {
      stopAudio();
      return;
    }

    let cancelled = false;
    let rafId = 0;
    const turnId = currentTurn.id;
    activeTurnIdRef.current = turnId;

    const runBrowserSpeechOrSilentTimeline = (useBrowserSpeech: boolean) => {
      const totalMs = estimateTurnDurationMs(currentTurn.beats);
      const ranges = computeBeatRanges(currentTurn.beats, totalMs);
      const beatStart = ranges[currentBeatIndex]?.startMs ?? 0;
      elapsedOffsetRef.current = beatStart;
      timerStartRef.current = performance.now();

      const speakBeat = (caption: string, speakerId: SpeakerId) => {
        if (!useBrowserSpeech || typeof window === 'undefined' || !('speechSynthesis' in window)) {
          return;
        }
        try {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(caption);
          utterance.rate = speakerId === 'A' ? 1.04 : 0.96;
          utterance.pitch = speakerId === 'A' ? 1.12 : 0.86;
          window.speechSynthesis.speak(utterance);
        } catch {
          // Ignore browser speech errors
        }
      };

      let lastSpokenIndex = -1;
      if (useBrowserSpeech && currentTurn.beats[currentBeatIndex]) {
        lastSpokenIndex = currentBeatIndex;
        speakBeat(currentTurn.beats[currentBeatIndex].caption, currentTurn.speaker);
      }

      const tick = (now: number) => {
        if (cancelled) return;
        const elapsed = elapsedOffsetRef.current + (now - timerStartRef.current);
        if (elapsed >= totalMs) {
          setTurnProgress(1);
          advanceAfterTurnComplete();
          return;
        }
        const nextBeatIdx = findActiveBeatIndex(ranges, elapsed);
        if (nextBeatIdx !== lastSpokenIndex && currentTurn.beats[nextBeatIdx]) {
          lastSpokenIndex = nextBeatIdx;
          speakBeat(currentTurn.beats[nextBeatIdx].caption, currentTurn.speaker);
        }
        setCurrentBeatIndex(nextBeatIdx);
        setTurnProgress(elapsed / totalMs);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };

    const startAudioOrFallback = async () => {
      if (!voiceEnabled) {
        runBrowserSpeechOrSilentTimeline(false);
        return;
      }

      const audioUrl = await fetchTurnAudioUrl(currentTurn);
      if (cancelled) return;

      if (!audioUrl) {
        // Static GitHub Pages or unavailable TTS: narrate with built-in browser SpeechSynthesis
        runBrowserSpeechOrSilentTimeline(true);
        return;
      }

      if (!audioElRef.current) {
        audioElRef.current = new Audio();
        audioElRef.current.crossOrigin = 'anonymous';
      }
      const audio = audioElRef.current;

      if (audio.src !== audioUrl) {
        audio.src = audioUrl;
      }

      // Connect Web Audio Analyser once for live waveform levels
      try {
        if (!audioCtxRef.current) {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          audioCtxRef.current = new AudioCtx();
          analyserRef.current = audioCtxRef.current.createAnalyser();
          analyserRef.current.fftSize = 64;
          sourceNodeRef.current = audioCtxRef.current.createMediaElementSource(audio);
          sourceNodeRef.current.connect(analyserRef.current);
          analyserRef.current.connect(audioCtxRef.current.destination);
        }
        if (audioCtxRef.current.state === 'suspended') {
          await audioCtxRef.current.resume();
        }
      } catch {
        // AudioContext optional; fallback to CSS cadence waveform
      }

      const syncAudioProgress = () => {
        if (cancelled) return;
        const durMs =
          Number.isFinite(audio.duration) && audio.duration > 0
            ? audio.duration * 1000
            : estimateTurnDurationMs(currentTurn.beats);
        const curMs = audio.currentTime * 1000;
        const ranges = computeBeatRanges(currentTurn.beats, durMs);
        setCurrentBeatIndex(findActiveBeatIndex(ranges, curMs));
        setTurnProgress(durMs > 0 ? Math.min(1, curMs / durMs) : 0);

        if (analyserRef.current) {
          const bins = new Uint8Array(analyserRef.current.frequencyBinCount);
          analyserRef.current.getByteFrequencyData(bins);
          const sampled = Array.from({ length: 20 }, (_, i) => {
            const v = bins[i % bins.length] ?? 0;
            return Math.min(1, v / 220);
          });
          setAudioLevels(sampled);
        }

        if (!audio.paused && !audio.ended) {
          rafId = requestAnimationFrame(syncAudioProgress);
        }
      };

      const onEnded = () => {
        if (cancelled) return;
        setAudioLevels(undefined);
        advanceAfterTurnComplete();
      };

      audio.onended = onEnded;

      try {
        // Seek to selected beat proportionally if user jumped mid-turn
        const fallbackDur = estimateTurnDurationMs(currentTurn.beats);
        const ranges = computeBeatRanges(currentTurn.beats, fallbackDur);
        if (currentBeatIndex > 0 && Number.isFinite(audio.duration) && audio.duration > 0) {
          const pct = (ranges[currentBeatIndex]?.startMs ?? 0) / fallbackDur;
          audio.currentTime = pct * audio.duration;
        } else if (currentBeatIndex === 0) {
          audio.currentTime = 0;
        }

        await audio.play();
        if (!cancelled) {
          rafId = requestAnimationFrame(syncAudioProgress);
        }
      } catch {
        // Browser autoplay blocked or audio error: run timed caption playback seamlessly
        if (!cancelled) {
          runBrowserSpeechOrSilentTimeline(false);
        }
      }
    };

    void startAudioOrFallback();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current.onended = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setAudioLevels(undefined);
    };
  }, [
    session?.id,
    currentTurn?.id,
    isPlaying,
    voiceEnabled,
    fetchTurnAudioUrl,
    advanceAfterTurnComplete,
    stopAudio,
  ]);

  const handlePrevBeat = () => {
    if (!session || !currentTurn) return;
    stopAudio();
    if (currentBeatIndex > 0) {
      setCurrentBeatIndex(currentBeatIndex - 1);
      setTurnProgress((currentBeatIndex - 1) / currentTurn.beats.length);
    } else if (currentTurnIndex > 0) {
      const prevTurn = session.turns[currentTurnIndex - 1];
      setCurrentTurnIndex(currentTurnIndex - 1);
      setCurrentBeatIndex(Math.max(0, prevTurn.beats.length - 1));
      setTurnProgress(0.8);
    }
  };

  const handleNextBeat = () => {
    if (!session || !currentTurn) return;
    stopAudio();
    if (currentBeatIndex < currentTurn.beats.length - 1) {
      setCurrentBeatIndex(currentBeatIndex + 1);
      setTurnProgress((currentBeatIndex + 1) / currentTurn.beats.length);
    } else if (currentTurnIndex < session.turns.length - 1) {
      setCurrentTurnIndex(currentTurnIndex + 1);
      setCurrentBeatIndex(0);
      setTurnProgress(0);
    } else if (nextTurnDescriptor && !isGeneratingNext) {
      void requestNextTurn(session, false);
    }
  };

  const handleSelectRound = (round: number) => {
    if (!session) return;
    const idx = session.turns.findIndex((t) => !t.isVerdict && t.round === round);
    if (idx !== -1) {
      stopAudio();
      setCurrentTurnIndex(idx);
      setCurrentBeatIndex(0);
      setTurnProgress(0);
    }
  };

  const handleSelectBeat = (turnIndex: number, beatIndex: number) => {
    stopAudio();
    setCurrentTurnIndex(turnIndex);
    setCurrentBeatIndex(beatIndex);
    setTurnProgress(0);
  };

  const handleCastVote = (choice: 'A' | 'B' | 'TIE') => {
    if (!session) return;
    setVoteTally((prev) => {
      const next: VisitorVoteTally = { ...prev };
      if (prev.userVote) {
        next[prev.userVote] = Math.max(0, next[prev.userVote] - 1);
      }
      next[choice] += 1;
      next.userVote = choice;
      saveVoteTally(session.id, next);
      return next;
    });
  };

  const handleRestartExhibit = () => {
    stopAudio();
    setCurrentTurnIndex(0);
    setCurrentBeatIndex(0);
    setTurnProgress(0);
    setIsPlaying(true);
  };

  const handleExit = () => {
    stopAudio();
    setIsPlaying(false);
    setActiveDrawer(null);
    setSession(null);
  };

  return (
    <>
      {!session || !currentTurn || !currentBeat ? (
        <KioskLobby
          voiceEnabled={voiceEnabled}
          isStartingLive={isStartingLive}
          startError={startError}
          onToggleVoice={() => setVoiceEnabled((v) => !v)}
          onStartCustomDebate={handleStartCustomDebate}
          onLaunchFeaturedExhibit={handleLaunchFeaturedExhibit}
          onOpenBlueprint={() => setActiveModal('blueprint')}
          onOpenReel={() => setActiveModal('reel')}
        />
      ) : (
        <>
          <DebateStage
            session={session}
            currentTurn={currentTurn}
            currentTurnIndex={currentTurnIndex}
            currentBeat={currentBeat}
            currentBeatIndex={currentBeatIndex}
            turnProgress={turnProgress}
            isPlaying={isPlaying}
            voiceEnabled={voiceEnabled}
            audioLoading={audioLoading}
            audioLevels={audioLevels}
            isGeneratingNext={isGeneratingNext}
            researchPhaseText={researchPhaseText}
            generationError={generationError}
            allSourcesCount={allSources.length}
            canGenerateMore={Boolean(nextTurnDescriptor)}
            voteTally={voteTally}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onPrevBeat={handlePrevBeat}
            onNextBeat={handleNextBeat}
            onSelectRound={handleSelectRound}
            onToggleVoice={() => setVoiceEnabled((v) => !v)}
            onGenerateNextTurn={() => void requestNextTurn(session, false)}
            onOpenSources={() => setActiveDrawer('sources')}
            onOpenTranscript={() => setActiveDrawer('transcript')}
            onOpenBlueprint={() => setActiveModal('blueprint')}
            onOpenReel={() => setActiveModal('reel')}
            onCastVote={handleCastVote}
            onRestartExhibit={handleRestartExhibit}
            onExit={handleExit}
          />
          <ExhibitDrawers
            activeDrawer={activeDrawer}
            session={session}
            allSources={allSources}
            currentTurnIndex={currentTurnIndex}
            currentBeatIndex={currentBeatIndex}
            onSelectBeat={handleSelectBeat}
            onClose={() => setActiveDrawer(null)}
          />
        </>
      )}

      <BlueprintModal mode={activeModal} onClose={() => setActiveModal(null)} />
    </>
  );
}
