'use client';

import { useState } from 'react';
import { AudioPlayer } from './audio-player';
import { extractTextFromPdf } from '@/ai/flows/extract-text-from-pdf';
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
    <div className="flex flex-col w-full h-full max-h-[calc(100vh-10rem)]">
      <div className="flex-grow min-h-0 overflow-y-auto">
        <PdfViewer file={pdfFile} />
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
                            text={extractedText} 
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
