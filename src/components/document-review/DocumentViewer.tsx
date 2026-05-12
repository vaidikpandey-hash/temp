import { useState } from 'react';
import { 
  ZoomIn, 
  ZoomOut, 
  RotateCw, 
  Download, 
  ChevronLeft, 
  ChevronRight,
  Maximize2,
  Grid3X3,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface DocumentViewerProps {
  document: {
    id: string;
    fileName: string;
    fileUrl: string;
    pageCount: number;
    mimeType: string;
    intakeChannel: string;
    intakeTimestamp: Date;
    fileHash: string;
  };
}

export function DocumentViewer({ document }: DocumentViewerProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [showThumbnails, setShowThumbnails] = useState(true);

  const handleZoomIn = () => setZoom(Math.min(zoom + 25, 200));
  const handleZoomOut = () => setZoom(Math.max(zoom - 25, 50));
  const handleRotate = () => setRotation((rotation + 90) % 360);
  const handlePrevPage = () => setCurrentPage(Math.max(1, currentPage - 1));
  const handleNextPage = () => setCurrentPage(Math.min(document.pageCount, currentPage + 1));

  // Mock page thumbnails
  const pages = Array.from({ length: document.pageCount }, (_, i) => i + 1);

  return (
    <div className="flex flex-col h-full bg-[hsl(var(--doc-viewer-bg))] rounded-lg overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 bg-[hsl(var(--doc-viewer-toolbar))] border-b border-white/10">
        <div className="flex items-center gap-1">
          <Button variant="toolbar" size="iconSm" onClick={() => setShowThumbnails(!showThumbnails)}>
            <Grid3X3 className="h-4 w-4" />
          </Button>
          <div className="w-px h-5 bg-white/20 mx-1" />
          <Button variant="toolbar" size="iconSm" onClick={handleZoomOut} disabled={zoom <= 50}>
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="text-xs text-white/70 w-12 text-center">{zoom}%</span>
          <Button variant="toolbar" size="iconSm" onClick={handleZoomIn} disabled={zoom >= 200}>
            <ZoomIn className="h-4 w-4" />
          </Button>
          <div className="w-px h-5 bg-white/20 mx-1" />
          <Button variant="toolbar" size="iconSm" onClick={handleRotate}>
            <RotateCw className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="toolbar" size="iconSm">
            <Maximize2 className="h-4 w-4" />
          </Button>
          <Button variant="toolbar" size="iconSm">
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Thumbnails Panel */}
        {showThumbnails && (
          <div className="w-20 border-r border-white/10 overflow-y-auto py-2 px-2 space-y-2 scrollbar-thin">
            {pages.map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={cn(
                  'w-full aspect-[3/4] rounded border-2 transition-all',
                  currentPage === page
                    ? 'border-sidebar-primary bg-white/10'
                    : 'border-transparent bg-white/5 hover:bg-white/10'
                )}
              >
                <div className="flex items-center justify-center h-full text-white/50 text-xs">
                  {page}
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Document Display */}
        <div className="flex-1 overflow-auto p-4 flex items-center justify-center">
          <div
            className="bg-white rounded shadow-lg transition-transform"
            style={{
              transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
              transformOrigin: 'center center',
            }}
          >
            {/* Mock document content */}
            <div className="w-[500px] aspect-[8.5/11] p-8 text-gray-800">
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="text-lg font-bold text-blue-800">AUSTIN ENERGY</div>
                    <div className="text-xs text-gray-500">A City of Austin Department</div>
                  </div>
                  <div className="text-right text-xs text-gray-600">
                    <div>Statement Date</div>
                    <div className="font-semibold">December 15, 2024</div>
                  </div>
                </div>
                
                <div className="border-t border-gray-300 pt-4">
                  <div className="text-sm">
                    <div className="font-semibold">JENNIFER THOMPSON</div>
                    <div>4521 OAK VALLEY DRIVE</div>
                    <div>AUSTIN, TX 78745-3421</div>
                  </div>
                </div>

                <div className="bg-blue-50 p-3 rounded border border-blue-200">
                  <div className="flex justify-between">
                    <span className="text-sm">Account Number:</span>
                    <span className="text-sm font-mono">****4521</span>
                  </div>
                  <div className="flex justify-between mt-1">
                    <span className="text-sm">Service Address:</span>
                    <span className="text-sm">4521 Oak Valley Dr</span>
                  </div>
                </div>

                <div className="border border-gray-200 rounded p-3">
                  <div className="text-sm font-semibold mb-2">Current Charges</div>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span>Electric Service</span>
                      <span>$87.42</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Fuel Adjustment</span>
                      <span>$12.18</span>
                    </div>
                    <div className="flex justify-between">
                      <span>City Fees</span>
                      <span>$4.50</span>
                    </div>
                    <div className="flex justify-between font-semibold pt-2 border-t">
                      <span>Amount Due</span>
                      <span>$104.10</span>
                    </div>
                  </div>
                </div>

                <div className="text-xs text-gray-500 mt-4">
                  Page {currentPage} of {document.pageCount}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Page Navigation */}
      <div className="flex items-center justify-center gap-2 py-2 bg-[hsl(var(--doc-viewer-toolbar))] border-t border-white/10">
        <Button variant="toolbar" size="iconSm" onClick={handlePrevPage} disabled={currentPage <= 1}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm text-white/70">
          Page {currentPage} of {document.pageCount}
        </span>
        <Button variant="toolbar" size="iconSm" onClick={handleNextPage} disabled={currentPage >= document.pageCount}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Document Metadata */}
      <div className="px-3 py-2 bg-[hsl(var(--doc-viewer-toolbar))] border-t border-white/10 text-xs text-white/50 space-y-1">
        <div className="flex justify-between">
          <span>Source:</span>
          <span className="capitalize">{document.intakeChannel.replace('_', ' ')}</span>
        </div>
        <div className="flex justify-between">
          <span>Received:</span>
          <span>{document.intakeTimestamp.toLocaleDateString()}</span>
        </div>
        <div className="flex justify-between">
          <span>Hash:</span>
          <span className="font-mono truncate max-w-[120px]">{document.fileHash}</span>
        </div>
      </div>
    </div>
  );
}
