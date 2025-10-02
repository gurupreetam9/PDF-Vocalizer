'use client';

import { useState, useCallback } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';
import { Button } from './ui/button';
import { ZoomIn, ZoomOut, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent } from './ui/card';
import { ScrollArea } from './ui/scroll-area';

// Setup pdf.js worker
if (typeof window !== 'undefined' && 'Worker' in window) {
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();
}

type PdfViewerProps = {
  file: File;
};

export function PdfViewer({ file }: PdfViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [zoom, setZoom] = useState(1.0);

  const onDocumentLoadSuccess = useCallback(({ numPages: nextNumPages }: { numPages: number }) => {
    setNumPages(nextNumPages);
    setPageNumber(1);
  }, []);

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.2, 3.0));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.2, 0.5));

  const goToPreviousPage = () => setPageNumber((prev) => Math.max(prev - 1, 1));
  const goToNextPage = () => setPageNumber((prev) => Math.min(prev + 1, numPages || 1));

  return (
    <Card className="h-full w-full flex flex-col shadow-lg">
      <CardContent className="p-2 flex-grow min-h-0">
        <ScrollArea className="h-full w-full rounded-md">
          <div className="flex justify-center p-4">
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
              className="flex flex-col items-center gap-4"
            >
              <Page
                pageNumber={pageNumber}
                scale={zoom}
                renderAnnotationLayer={true}
                renderTextLayer={true}
                className="shadow-md"
              />
            </Document>
          </div>
        </ScrollArea>
      </CardContent>
      <div className="flex justify-center items-center gap-2 p-2 border-t">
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
    </Card>
  );
}
