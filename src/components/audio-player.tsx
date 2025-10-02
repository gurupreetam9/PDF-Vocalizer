'use client';

import { useSpeech } from '@/hooks/use-speech';
import { Button } from '@/components/ui/button';
import { Play, Pause, RotateCcw, Download, Loader2, Volume2 } from 'lucide-react';

type AudioPlayerProps = {
  text: string | null;
  isLoading: boolean;
  onVocalize: () => void;
};

export function AudioPlayer({ text, isLoading, onVocalize }: AudioPlayerProps) {
  const { isPlaying, isPaused, play, pause, cancel } = useSpeech(text || "");

  const handleDownloadText = () => {
    if (!text) return;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vocalized_text.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  
  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Please wait while we process your PDF...</p>
      </div>
    );
  }

  if (!text) {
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
    <div className="flex items-center justify-between w-full">
        <div className="flex items-center gap-2">
          <Button onClick={cancel} variant="outline" size="icon" aria-label="Restart Playback">
            <RotateCcw className="h-4 w-4" />
          </Button>
          {!isPlaying || isPaused ? (
            <Button onClick={play} size="icon" className="bg-accent hover:bg-accent/90" aria-label="Play Audio">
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
        <Button onClick={handleDownloadText} variant="outline">
          <Download className="mr-2 h-4 w-4" />
          Download Text
        </Button>
    </div>
  );
}
