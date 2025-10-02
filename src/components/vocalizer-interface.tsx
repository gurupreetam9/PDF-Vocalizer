
'use client';

import { useState, useEffect } from 'react';
import { AudioPlayer } from './audio-player';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from './ui/card';
import { Volume2, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import dynamic from 'next/dynamic';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import type { PlaylistItem } from '@/hooks/use-audio-player';

const PdfViewer = dynamic(() => import('./pdf-viewer').then(mod => mod.PdfViewer), {
  ssr: false,
  loading: () => <p>Loading PDF Viewer...</p>
});


type VocalizerInterfaceProps = {
  pdfFile: File;
};

type BackendPlaylistItem = {
  text: string;
  audio_blob: string; // hex string
  duration_ms: number;
};

export function VocalizerInterface({ pdfFile }: VocalizerInterfaceProps) {
  const [playlist, setPlaylist] = useState<PlaylistItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const { toast } = useToast();

  const handleReadAloud = async () => {
    setIsLoading(true);
    setError(null);
    setPlaylist([]);

    const formData = new FormData();
    formData.append('pdf', pdfFile);
    formData.append('page_number', String(currentPage - 1)); // 0-indexed page number

    try {
      const backendUrl = process.env.NEXT_PUBLIC_PYTHON_BACKEND_URL;
      if (!backendUrl) {
        throw new Error("Backend URL is not configured. Please set NEXT_PUBLIC_PYTHON_BACKEND_URL in your environment.");
      }

      const response = await fetch(`${backendUrl}/pdf-to-audio/`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to process PDF.');
      }

      const data: BackendPlaylistItem[] = await response.json();

      if (data && data.length > 0) {
        setPlaylist(data);
        toast({
          title: 'Success!',
          description: 'PDF processed. Your audio is ready.',
        });
      } else {
        throw new Error('Processing returned no content.');
      }
    } catch (e: any) {
      console.error(e);
      const errorMessage = e.message || 'An unknown error occurred during processing.';
      setError(errorMessage);
      toast({
        variant: 'destructive',
        title: 'Processing Failed',
        description: errorMessage,
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // When the page changes, clear the old playlist
    setPlaylist([]);
    setError(null);
  }, [currentPage]);

  return (
    <div className="flex flex-col w-full h-full max-h-[calc(100vh-10rem)]">
      <div className="flex-grow min-h-0 overflow-y-auto">
        <PdfViewer file={pdfFile} onPageChange={setCurrentPage} />
      </div>
      <div className="flex-shrink-0">
         <Accordion type="single" collapsible defaultValue="item-1" className="w-full">
          <AccordionItem value="item-1" className="border-t">
            <AccordionTrigger className="bg-background p-4 rounded-t-lg">
                <div className="flex items-center gap-2">
                    <Volume2 className="h-5 w-5" /> 
                    <span className="font-semibold">Vocalizer Controls</span>
                </div>
            </AccordionTrigger>
            <AccordionContent className="bg-background p-0">
                 <Card className="border-0 border-t rounded-t-none">
                    <CardContent className="p-6">
                        {error && (
                            <Alert variant="destructive" className="mb-4">
                                <AlertCircle className="h-4 w-4" />
                                <AlertTitle>Error</AlertTitle>
                                <AlertDescription>
                                    {error}
                                </AlertDescription>
                            </Alert>
                        )}
                        <AudioPlayer 
                            playlist={playlist} 
                            isLoading={isLoading} 
                            onVocalize={handleReadAloud}
                        />
                    </CardContent>
                </Card>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </div>
  );
}
