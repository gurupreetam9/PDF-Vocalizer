'use client';

import { useAudioPlayer, type PlaylistItem } from '@/hooks/use-audio-player';
import { Button } from '@/components/ui/button';
import { Play, Pause, RotateCcw, Loader2, Volume2 } from 'lucide-react';
import { FullAudioDownloader } from './full-audio-downloader';
import { Progress } from '@/components/ui/progress';

type AudioPlayerProps = {
  playlist: PlaylistItem[];
  isLoading: boolean;
  onVocalize: () => void;
};

export function AudioPlayer({ playlist, isLoading, onVocalize }: AudioPlayerProps) {
  const {
    isPlaying,
    isPaused,
    play,
    pause,
    reset,
    progress,
    currentSentence,
  } = useAudioPlayer(playlist);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Please wait while we process your PDF...</p>
      </div>
    );
  }

  if (!playlist || playlist.length === 0) {
      return (
        <Button onClick={onVocalize} disabled={isLoading} size="lg" className="w-full bg-accent hover:bg-accent/90">
            {isLoading ? (
                <><Loader2 className="mr-2 h-6 w-6 animate-spin" /> Processing...</>
            ) : (
                <><Volume2 className="mr-2 h-6 w-6" /> Read Aloud</>
            )}
        </Button>
      )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <Button onClick={reset} variant="outline" size="icon" aria-label="Restart Playback">
              <RotateCcw className="h-4 w-4" />
            </Button>
            {!isPlaying || isPaused ? (
              <Button onClick={play} size="icon" className="bg-accent hover:bg-accent/90" aria-label="Play Audio" disabled={playlist.length === 0}>
                <Play className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={pause} size="icon" className="bg-accent hover:bg-accent/90" aria-label="Pause Audio">
                <Pause className="h-4 w-4" />
              </Button>
            )}
            <div className="w-24 text-center">
              {isPlaying && !isPaused && <p className="text-sm text-green-500 font-medium animate-pulse">Playing...</p>}
              {isPaused && <p className="text-sm text-yellow-500 font-medium">Paused</p>}
              {!isPlaying && !isPaused && <p className="text-sm text-muted-foreground">Ready</p>}
          </div>
          </div>
          <FullAudioDownloader playlist={playlist} />
      </div>
       <div className='space-y-2'>
        <Progress value={progress} className="w-full" />
        <p className="text-sm text-muted-foreground min-h-[3em]">{currentSentence || 'Press play to start.'}</p>
       </div>
    </div>
  );
}
