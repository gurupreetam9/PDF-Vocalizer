
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Cookies from 'js-cookie';

export type PlaylistItem = {
  text: string;
  audio_blob: string; // hex string
  duration_ms: number;
};

// Helper to convert hex string to Uint8Array
const hexToBytes = (hex: string) => {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < hex.length; i += 2) {
        bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
    }
    return bytes;
};

export const useAudioPlayer = (playlist: PlaylistItem[]) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const objectUrlRef = useRef<string | null>(null);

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
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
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
      if (isPlaying && !isPaused && currentItem) {
          const audio = audioRef.current;
          if (!audio) return;
          
          // Revoke the old object URL to avoid memory leaks
          if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
          }

          // Convert hex blob to an audio Blob and create an object URL
          const audioBytes = hexToBytes(currentItem.audio_blob);
          const audioBlob = new Blob([audioBytes], { type: 'audio/wav' });
          const newObjectUrl = URL.createObjectURL(audioBlob);
          objectUrlRef.current = newObjectUrl;
          
          audio.src = newObjectUrl;
          audio.play().catch(e => console.error("Audio play failed", e));
          
          Cookies.set('currentlyPlaying', JSON.stringify(currentItem));

          if(progressIntervalRef.current) clearInterval(progressIntervalRef.current);
          progressIntervalRef.current = setInterval(() => {
              const percentage = (audio.currentTime * 1000 / currentItem.duration_ms) * 100;
              setProgress(percentage);
          }, 100);

      } else if (progressIntervalRef.current) {
          clearInterval(progressIntervalRef.current);
      }
  }, [currentIndex, isPlaying, isPaused, playlist, currentItem]);


  const play = useCallback(() => {
    if (!playlist || playlist.length === 0) return;
    const audio = audioRef.current;
    if (!audio) return;

    if (isPaused) {
      audio.play().catch(e => console.error("Audio play failed", e));
    }
    setIsPaused(false);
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
    if(objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    Cookies.remove('currentlyPlaying');
  }, []);

  return {
    isPlaying,
    isPaused,
    play,
    pause,
    reset,
    progress: (currentIndex / (playlist.length || 1)) * 100,
    currentSentence: currentItem?.text,
  };
};
