'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';
import { Button } from './ui/button';
import { ZoomIn, ZoomOut, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent } from './ui/card';
import { ScrollArea } from './ui/scroll-area';
import Cookies from 'js-cookie';

// Setup pdf.js worker
if (typeof window !== 'undefined' && 'Worker' in window) {
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();
}

type PdfViewerProps = {
  file: File;
  onPageChange: (page: number) => void;
};

const SWIPE_THRESHOLD = 50; // Minimum pixels for a swipe

export function PdfViewer({ file, onPageChange }: PdfViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [zoom, setZoom] = useState(1.0);
  const [currentHighlight, setCurrentHighlight] = useState('');
  const touchStartX = useRef<number | null>(null);
  const viewerRef = useRef<HTMLDivElement>(null);


  const onDocumentLoadSuccess = useCallback(({ numPages: nextNumPages }: { numPages: number }) => {
    setNumPages(nextNumPages);
    setPageNumber(1);
    onPageChange(1);
  }, [onPageChange]);
  
  useEffect(() => {
    const interval = setInterval(() => {
        const currentlyPlaying = Cookies.get('currentlyPlaying');
        if (currentlyPlaying) {
            try {
                const { text } = JSON.parse(currentlyPlaying);
                setCurrentHighlight(text);
            } catch (e) {
                // ignore
            }
        } else {
            setCurrentHighlight('');
        }
    }, 200);

    return () => clearInterval(interval);
  }, []);

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.2, 3.0));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.2, 0.5));

  const goToPreviousPage = useCallback(() => {
    setPageNumber((prev) => {
      const newPage = Math.max(prev - 1, 1);
      onPageChange(newPage);
      return newPage;
    });
  }, [onPageChange]);

  const goToNextPage = useCallback(() => {
    if (!numPages) return;
    setPageNumber((prev) => {
      const newPage = Math.min(prev + 1, numPages);
      onPageChange(newPage);
      return newPage;
    });
  }, [numPages, onPageChange]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        goToPreviousPage();
      } else if (e.key === 'ArrowRight') {
        goToNextPage();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [goToPreviousPage, goToNextPage]);

  // Touch navigation
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) {
      return;
    }
    const touchEndX = e.changedTouches[0].clientX;
    const deltaX = touchEndX - touchStartX.current;

    if (Math.abs(deltaX) > SWIPE_THRESHOLD) {
      if (deltaX > 0) {
        goToPreviousPage();
      } else {
        goToNextPage();
      }
    }
    touchStartX.current = null;
  };

  // Cleanup worker
  useEffect(() => {
    return () => {
      if (pdfjs.GlobalWorkerOptions.workerSrc) {
        // @ts-ignore - a bit of a hack to get the worker and terminate it.
        const worker = pdfjs.GlobalWorkerOptions.workerSrc.worker;
        if (worker) {
          worker.terminate();
        }
      }
    };
  }, []);

  const textRenderer = useCallback((textItem: any) => {
      if (!currentHighlight) return textItem.str;
      
      const parts = textItem.str.split(new RegExp(`(${currentHighlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
      
      return parts.map((part: string, index: number) => 
        part.toLowerCase() === currentHighlight.toLowerCase() ? (
          <mark key={index} className="bg-yellow-300 dark:bg-yellow-500">{part}</mark>
        ) : (
          part
        )
      );
  }, [currentHighlight]);


  return (
    <Card className="h-full w-full flex flex-col shadow-lg">
      <div className="flex justify-center items-center gap-2 p-2 border-b">
        <Button onClick={goToPreviousPage} variant="outline" size="icon" aria-label="Previous Page" disabled={pageNumber <= 1}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm font-medium w-24 text-center">
          Page {pageNumber} of {numPages || '--'}
        </span>
        <Button onClick={goToNextPage} variant="outline" size="icon" aria-label="Next Page" disabled={!numPages || pageNumber >= numPages}>
          <ChevronRight className="h-4 w-4" />
        </Button>
        <div className="flex-grow"></div>
        <Button onClick={handleZoomOut} variant="outline" size="icon" aria-label="Zoom Out" disabled={zoom <= 0.5}>
          <ZoomOut className="h-4 w-4" />
        </Button>
        <span className="text-sm font-medium w-16 text-center tabular-nums">{(zoom * 100).toFixed(0)}%</span>
        <Button onClick={handleZoomIn} variant="outline" size="icon" aria-label="Zoom In" disabled={zoom >= 3.0}>
          <ZoomIn className="h-4 w-4" />
        </Button>
      </div>
      <CardContent className="p-0 flex-grow min-h-0">
        <ScrollArea className="h-full w-full">
          <div 
            ref={viewerRef}
            className="flex justify-center p-4 bg-muted/20"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <Document
              file={file}
              onLoadSuccess={onDocumentLoadSuccess}
              loading={
                <div className="flex justify-center items-center h-96">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              }
              error={
                <div className="flex justify-center items-center h-96 text-destructive">
                  <p>Failed to load PDF file.</p>
                </div>
              }
              className="flex flex-col items-center"
            >
              <Page
                pageNumber={pageNumber}
                scale={zoom}
                renderAnnotationLayer={true}
                renderTextLayer={true}
                className="shadow-lg"
                customTextRenderer={textRenderer}
              />
            </Document>
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
