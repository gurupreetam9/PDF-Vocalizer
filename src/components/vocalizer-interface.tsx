'use client';

import { useState } from 'react';
import { AudioPlayer } from './audio-player';
import { Button } from './ui/button';
import { extractTextFromPdf } from '@/ai/flows/extract-text-from-pdf';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Volume2, FileText, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import dynamic from 'next/dynamic';

const PdfViewer = dynamic(() => import('./pdf-viewer').then(mod => mod.PdfViewer), {
  ssr: false,
  loading: () => <p>Loading PDF Viewer...</p>
});


type VocalizerInterfaceProps = {
  pdfFile: File;
};

const fileToDataUri = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Failed to read file as data URI.'));
        }
      };
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
    });
};

export function VocalizerInterface({ pdfFile }: VocalizerInterfaceProps) {
  const [extractedText, setExtractedText] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const handleReadAloud = async () => {
    setIsLoading(true);
    setError(null);
    setExtractedText(null);

    try {
        const pdfDataUri = await fileToDataUri(pdfFile);
        const result = await extractTextFromPdf({ pdfDataUri });
        if (result && result.extractedText) {
            setExtractedText(result.extractedText);
            toast({
                title: 'Success!',
                description: 'PDF processed. Your audio is ready.',
            });
        } else {
            throw new Error('Text extraction returned no content.');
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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full h-full max-h-[calc(100vh-12rem)]">
      <div className="min-h-0">
        <PdfViewer file={pdfFile} />
      </div>
      <div className="min-h-0">
        {extractedText !== null ? (
          <AudioPlayer text={extractedText} isLoading={isLoading} />
        ) : (
          <Card className="h-full flex flex-col justify-center">
            <CardHeader>
              <CardTitle>Ready to Vocalize</CardTitle>
              <CardDescription>Click the button to start the text-to-speech process.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center gap-4">
               <div className="flex items-start p-4 border rounded-lg bg-muted/50 w-full">
                <FileText className="h-8 w-8 mr-4 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="font-semibold break-all">{pdfFile.name}</p>
                  <p className="text-sm text-muted-foreground">{(pdfFile.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
              </div>

              {error && (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>
                        {error}
                    </AlertDescription>
                </Alert>
              )}

              <Button onClick={handleReadAloud} disabled={isLoading} size="lg" className="w-full mt-4 text-lg py-8 bg-accent hover:bg-accent/90">
                {isLoading ? (
                  <><Volume2 className="mr-2 h-6 w-6 animate-pulse" /> Processing...</>
                ) : (
                  <><Volume2 className="mr-2 h-6 w-6" /> Read Aloud</>
                )}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
