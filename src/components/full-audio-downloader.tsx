
'use client';

import { useState } from 'react';
import { Button } from './ui/button';
import { Download, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { PlaylistItem } from '@/hooks/use-audio-player';

type FullAudioDownloaderProps = {
  playlist: PlaylistItem[];
};

const BASE_URL = (process.env.NEXT_PUBLIC_PYTHON_BACKEND_URL || 'http://localhost:8000') + '/audio-files/';

export function FullAudioDownloader({ playlist }: FullAudioDownloaderProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const handleDownload = async () => {
    if (playlist.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Nothing to download',
        description: 'Please generate the audio first.',
      });
      return;
    }

    setIsDownloading(true);
    try {
      // This is a simplified client-side merge. A proper implementation would do this on the backend.
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const audioBuffers = await Promise.all(
        playlist.map(async (item) => {
          const response = await fetch(`${BASE_URL}${item.audio_file}`);
          const arrayBuffer = await response.arrayBuffer();
          return audioContext.decodeAudioData(arrayBuffer);
        })
      );

      const totalLength = audioBuffers.reduce((acc, buffer) => acc + buffer.length, 0);
      const outputBuffer = audioContext.createBuffer(
        1, // mono
        totalLength,
        audioBuffers[0].sampleRate
      );

      let offset = 0;
      for (const buffer of audioBuffers) {
        outputBuffer.getChannelData(0).set(buffer.getChannelData(0), offset);
        offset += buffer.length;
      }
      
      // Convert to WAV
      const wav = audioBufferToWav(outputBuffer);
      const blob = new Blob([wav], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'full_audio.wav';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast({
        title: 'Download Started',
        description: 'Your audio file is being downloaded.',
      });
    } catch (e: any) {
      console.error(e);
      toast({
        variant: 'destructive',
        title: 'Download Failed',
        description: e.message || 'Could not prepare the audio file for download.',
      });
    } finally {
      setIsDownloading(false);
    }
  };
  
  // Helper to convert AudioBuffer to a WAV file (as a DataView)
  function audioBufferToWav(buffer: AudioBuffer) {
    const numChannels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const format = 1; // PCM
    const bitDepth = 16;
    
    let result;
    let index = 0;
    const dataLength = buffer.length * numChannels * bitDepth / 8;
    const bufferLength = 44 + dataLength;
    result = new DataView(new ArrayBuffer(bufferLength));

    function writeString(view: DataView, offset: number, string: string) {
        for (let i = 0; i < string.length; i++) {
            view.setUint8(offset + i, string.charCodeAt(i));
        }
    }

    function floatTo16BitPCM(output: DataView, offset: number, input: Float32Array) {
        for (let i = 0; i < input.length; i++, offset += 2) {
            const s = Math.max(-1, Math.min(1, input[i]));
            output.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
        }
    }

    writeString(result, 0, 'RIFF');
    result.setUint32(4, 36 + dataLength, true);
    writeString(result, 8, 'WAVE');
    writeString(result, 12, 'fmt ');
    result.setUint32(16, 16, true);
    result.setUint16(20, format, true);
    result.setUint16(22, numChannels, true);
    result.setUint32(24, sampleRate, true);
    result.setUint32(28, sampleRate * numChannels * (bitDepth / 8), true);
    result.setUint16(32, numChannels * (bitDepth / 8), true);
    result.setUint16(34, bitDepth, true);
    writeString(result, 36, 'data');
    result.setUint32(40, dataLength, true);

    const pcmData = new Float32Array(buffer.length);
    buffer.copyFromChannel(pcmData, 0);

    floatTo16BitPCM(result, 44, pcmData);
    
    return result;
  }

  return (
    <Button onClick={handleDownload} variant="outline" disabled={isDownloading}>
      {isDownloading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Preparing...
        </>
      ) : (
        <>
          <Download className="mr-2 h-4 w-4" />
          Download Audio
        </>
      )}
    </Button>
  );
}
