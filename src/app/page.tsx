'use client';

import { useState } from 'react';
import { FileAudio, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PdfUploadForm } from '@/components/pdf-upload-form';
import { VocalizerInterface } from '@/components/vocalizer-interface';

export default function Home() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const handlePdfUpload = (file: File) => {
    setPdfFile(file);
  };

  const handleReset = () => {
    setPdfFile(null);
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground font-body">
      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center space-x-4 sm:justify-between sm:space-x-0">
          <div className="flex gap-2 items-center">
            <FileAudio className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight font-headline">
              PDF Vocalizer
            </h1>
          </div>
          <div className="flex flex-1 items-center justify-end space-x-4">
            {pdfFile && (
              <Button onClick={handleReset} variant="outline">
                <BookOpen className="mr-2 h-4 w-4" />
                Upload New PDF
              </Button>
            )}
          </div>
        </div>
      </header>
      <main className="flex-grow flex items-center justify-center p-4 lg:p-8 transition-all duration-500">
        {!pdfFile ? (
          <div className="w-full max-w-2xl animate-fade-in">
            <PdfUploadForm onUpload={handlePdfUpload} />
          </div>
        ) : (
          <div className="w-full h-full animate-fade-in">
            <VocalizerInterface pdfFile={pdfFile} />
          </div>
        )}
      </main>
      <footer className="py-6 md:px-8 md:py-0 border-t">
        <div className="container flex flex-col items-center justify-center gap-4 md:h-16 md:flex-row">
          <p className="text-center text-sm leading-loose text-muted-foreground md:text-left">
            Built with Firebase Genkit and Next.js.
          </p>
        </div>
      </footer>
    </div>
  );
}
