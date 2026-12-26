import { useCallback, useEffect, useRef, useState } from 'react';

export type VoiceClipId =
  | 'law-first'
  | 'law-second'
  | 'law-third'
  | 'term-force'
  | 'term-friction'
  | 'term-mass'
  | 'term-inertia'
  | 'term-net-force'
  | 'term-acceleration'
  | 'quiz-budge-static'
  | 'quiz-budge-kinetic'
  | 'quiz-double-mass'
  | 'quiz-earth-moon'
  | 'sandbox-guide';

/**
 * Shared single-channel audio player for Cartesia voice-clone explanations.
 * Playback intentionally keeps running while learners drag sliders and run
 * the simulation so they can follow the spoken experiment prompts live.
 */
export function useVoiceGuide() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingId, setPlayingId] = useState<VoiceClipId | null>(null);

  const stop = useCallback(() => {
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
      el.onended = null;
      el.onerror = null;
    }
    setPlayingId(null);
  }, []);

  const play = useCallback(
    (id: VoiceClipId) => {
      stop();
      const base = import.meta.env.BASE_URL || './';
      const src = `${base}audio/${id}.mp3`;
      const el = new Audio(src);
      el.preload = 'auto';
      el.onended = () => setPlayingId(null);
      el.onerror = () => setPlayingId(null);
      audioRef.current = el;
      setPlayingId(id);
      void el.play().catch(() => {
        setPlayingId(null);
      });
    },
    [stop],
  );

  const toggle = useCallback(
    (id: VoiceClipId) => {
      if (playingId === id) {
        stop();
      } else {
        play(id);
      }
    },
    [playingId, play, stop],
  );

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return { playingId, play, stop, toggle };
}
