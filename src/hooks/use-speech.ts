'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

export const useSpeech = (text: string) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      return;
    }

    const synth = window.speechSynthesis;
    const u = new SpeechSynthesisUtterance(text);
    utteranceRef.current = u;

    const handleEnd = () => {
      setIsPlaying(false);
      setIsPaused(false);
    };

    const handleStart = () => {
      setIsPlaying(true);
      setIsPaused(false);
    };

    const handlePause = () => {
      setIsPlaying(false);
      setIsPaused(true);
    };
    
    const handleResume = () => {
      setIsPlaying(true);
      setIsPaused(false);
    };

    u.onend = handleEnd;
    u.onstart = handleStart;
    u.onpause = handlePause;
    u.onresume = handleResume;

    return () => {
      u.onend = null;
      u.onstart = null;
      u.onpause = null;
      u.onresume = null;
      synth.cancel();
    };
  }, [text]);

  const play = useCallback(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis || !utteranceRef.current) return;
    const synth = window.speechSynthesis;

    if (synth.paused && isPaused) {
      synth.resume();
    } else if (!synth.speaking) {
      synth.speak(utteranceRef.current);
    }
  }, [isPaused]);

  const pause = useCallback(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const synth = window.speechSynthesis;
    if (synth.speaking && !synth.paused) {
        synth.pause();
    }
  }, []);

  const cancel = useCallback(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const synth = window.speechSynthesis;
    if (synth.speaking) {
      synth.cancel();
    }
    // state update is handled by onend event
  }, []);

  return { isPlaying, isPaused, play, pause, cancel };
};
