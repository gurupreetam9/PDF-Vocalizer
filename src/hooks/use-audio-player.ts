
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Cookies from 'js-cookie';

export type PlaylistItem = {
  text: string;
  audio_file: string;
  duration_ms: number;
};

const BASE_URL = process.env.NEXT_PUBLIC_PYTHON_BACKEND_URL || 'http://localhost:8000';

export const useAudioPlayer = (playlist: PlaylistItem[]) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const currentItem = playlist[currentIndex];

  useEffect(() => {
    if (typeof window !== 'undefined' && !audioRef.current) {
      audioRef.current = new Audio();
    }
    
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if(progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
      Cookies.remove('currentlyPlaying');
    };
  }, []);
  
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleEnded = () => {
      if (currentIndex < playlist.length - 1) {
        setCurrentIndex(i => i + 1);
      } else {
        setIsPlaying(false);
        setCurrentIndex(0);
        setProgress(0);
        if(progressIntervalRef.current) clearInterval(progressIntervalRef.current);
        Cookies.remove('currentlyPlaying');
      }
    };

    audio.addEventListener('ended', handleEnded);
    return () => audio.removeEventListener('ended', handleEnded);
  }, [currentIndex, playlist.length]);
  
  useEffect(() => {
      if (isPlaying && !isPaused && currentIndex < playlist.length) {
          const audio = audioRef.current;
          if (!audio) return;
          
          const src = `${BASE_URL}/audio-files/${playlist[currentIndex].audio_file}`;
          if (audio.src !== src) {
            audio.src = src;
          }
          audio.play().catch(e => console.error("Audio play failed", e));
          setIsPlaying(true);
          setIsPaused(false);
          Cookies.set('currentlyPlaying', JSON.stringify(playlist[currentIndex]));

          if(progressIntervalRef.current) clearInterval(progressIntervalRef.current);
          progressIntervalRef.current = setInterval(() => {
              const percentage = (audio.currentTime * 1000 / playlist[currentIndex].duration_ms) * 100;
              setProgress(percentage);
          }, 100);

      } else if (progressIntervalRef.current) {
          clearInterval(progressIntervalRef.current);
      }
  }, [currentIndex, isPlaying, isPaused, playlist]);


  const play = useCallback(() => {
    if (!playlist || playlist.length === 0) return;
    const audio = audioRef.current;
    if (!audio) return;

    if (isPaused) {
      audio.play().catch(e => console.error("Audio play failed", e));
      setIsPaused(false);
    }
    setIsPlaying(true);
  }, [playlist, isPaused]);

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
        audio.pause();
        setIsPaused(true);
        setIsPlaying(false);
        if(progressIntervalRef.current) clearInterval(progressIntervalRef.current);
        Cookies.remove('currentlyPlaying');
    }
  }, [isPlaying]);

  const reset = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setCurrentIndex(0);
    setIsPlaying(false);
    setIsPaused(false);
    setProgress(0);
    if(progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    Cookies.remove('currentlyPlaying');
  }, []);

  return {
    isPlaying,
    isPaused,
    play,
    pause,
    reset,
    progress: (currentIndex / playlist.length) * 100,
    currentSentence: currentItem?.text,
  };
};
