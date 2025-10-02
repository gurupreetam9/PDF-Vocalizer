'use client';

import { useSpeech } from '@/hooks/use-speech';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Play, Pause, RotateCcw, Download, Loader2 } from 'lucide-react';
import { Separator } from './ui/separator';

type AudioPlayerProps = {
  text: string;
  isLoading: boolean;
};

export function AudioPlayer({ text, isLoading }: AudioPlayerProps) {
  const { isPlaying, isPaused, play, pause, cancel } = useSpeech(text);

  const handleDownloadText = () => {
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
      <Card className="h-full flex flex-col justify-center items-center">
        <CardHeader>
            <CardTitle>Generating Audio</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center gap-4">
            <Loader2 className="h-16 w-16 animate-spin text-primary" />
            <p className="text-muted-foreground">Please wait while we process your PDF...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full flex flex-col justify-center">
      <CardHeader>
        <CardTitle>Audio Playback</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center gap-6">
        <div className="flex items-center justify-center gap-4">
          <Button onClick={cancel} variant="outline" size="lg" aria-label="Restart Playback">
            <RotateCcw />
          </Button>
          {!isPlaying || isPaused ? (
            <Button onClick={play} size="lg" className="w-24 bg-accent hover:bg-accent/90" aria-label="Play Audio">
              <Play className="mr-2" /> Play
            </Button>
          ) : (
            <Button onClick={pause} size="lg" className="w-24 bg-accent hover:bg-accent/90" aria-label="Pause Audio">
              <Pause className="mr-2" /> Pause
            </Button>
          )}
        </div>
        <div className="w-full text-center">
            {isPlaying && !isPaused && <p className="text-sm text-green-500 font-medium animate-pulse">Playing...</p>}
            {isPaused && <p className="text-sm text-yellow-500 font-medium">Paused</p>}
            {!isPlaying && !isPaused && <p className="text-sm text-muted-foreground">Ready to play</p>}
        </div>
        <Separator className="my-4" />
        <Button onClick={handleDownloadText} variant="secondary" className="w-full">
          <Download className="mr-2" />
          Download Extracted Text
        </Button>
      </CardContent>
    </Card>
  );
}
