import { useState, useEffect, useMemo } from 'react';
import { 
  ZoomIn, 
  ZoomOut, 
  RotateCw, 
  Download, 
  ChevronLeft, 
  ChevronRight,
  Maximize2,
  Grid3X3,
  Eye,
  EyeOff,
  FileText,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';

// Import all Texas test document images
import utilityBillDavisHouston from '@/assets/test-docs/utility-bill-davis-houston.jpg';
import driversLicenseThompsonAustin from '@/assets/test-docs/drivers-license-thompson-austin.jpg';
import leaseMartinezDallas from '@/assets/test-docs/lease-martinez-dallas.jpg';
import w2JohnsonSanAntonio from '@/assets/test-docs/w2-johnson-sanantonio.jpg';
import driversLicenseBrownFortWorth from '@/assets/test-docs/drivers-license-brown-fortworth.jpg';
import utilityBillThompsonAustin from '@/assets/test-docs/utility-bill-thompson-austin.jpg';
import birthCertificateDavis from '@/assets/test-docs/birth-certificate-davis.jpg';
import birthCertificateMartinez from '@/assets/test-docs/birth-certificate-martinez.jpg';
import birthCertificateJohnson from '@/assets/test-docs/birth-certificate-johnson.jpg';
import birthCertificateBrown from '@/assets/test-docs/birth-certificate-brown.jpg';
import birthCertificateThompson from '@/assets/test-docs/birth-certificate-thompson.jpg';
import passportDavisHouston from '@/assets/test-docs/passport-davis-houston.jpg';
import voterRegistrationThompson from '@/assets/test-docs/voter-registration-thompson.jpg';
import iepThompsonAustin from '@/assets/test-docs/iep-thompson-austin.jpg';
import driversLicenseMartinezDallas from '@/assets/test-docs/drivers-license-martinez-dallas.jpg';
import driversLicenseJohnsonSanAntonio from '@/assets/test-docs/drivers-license-johnson-sanantonio.jpg';
import utilityBillBrownFortWorth from '@/assets/test-docs/utility-bill-brown-fortworth.jpg';
import w2BrownFortWorth from '@/assets/test-docs/w2-brown-fortworth.jpg';

// Comprehensive mapping of synthetic document names to local Texas images
const syntheticDocumentImages: Record<string, string> = {
  // Thompson - Austin family
  'SYNTHETIC_Thompson_TX_DL.jpg': driversLicenseThompsonAustin,
  'SYNTHETIC_Thompson_Austin_Energy_Bill.jpg': utilityBillThompsonAustin,
  'SYNTHETIC_Thompson_Birth_Certificate.jpg': birthCertificateThompson,
  'SYNTHETIC_Thompson_Voter_Registration.jpg': voterRegistrationThompson,
  'SYNTHETIC_Thompson_IEP_2025.jpg': iepThompsonAustin,
  
  // Davis - Houston family
  'SYNTHETIC_Davis_CenterPoint_Bill.jpg': utilityBillDavisHouston,
  'SYNTHETIC_Davis_US_Passport.jpg': passportDavisHouston,
  'SYNTHETIC_Davis_Child_Birth_Certificate.jpg': birthCertificateDavis,
  'SYNTHETIC_Davis_W2_2024.jpg': w2JohnsonSanAntonio, // Fallback W2
  
  // Martinez - Dallas family
  'SYNTHETIC_Martinez_Lease_Dallas.jpg': leaseMartinezDallas,
  'SYNTHETIC_Martinez_TX_DL.jpg': driversLicenseMartinezDallas,
  'SYNTHETIC_Martinez_Child_Birth_Certificate.jpg': birthCertificateMartinez,
  'SYNTHETIC_Martinez_W2_2024.jpg': w2JohnsonSanAntonio, // Fallback W2
  
  // Johnson - San Antonio family
  'SYNTHETIC_Johnson_W2_SanAntonio.jpg': w2JohnsonSanAntonio,
  'SYNTHETIC_Johnson_TX_DL.jpg': driversLicenseJohnsonSanAntonio,
  'SYNTHETIC_Johnson_Child_Birth_Certificate.jpg': birthCertificateJohnson,
  
  // Brown - Fort Worth family
  'SYNTHETIC_Brown_TX_DL.jpg': driversLicenseBrownFortWorth,
  'SYNTHETIC_Brown_Oncor_Bill.jpg': utilityBillBrownFortWorth,
  'SYNTHETIC_Brown_Child_Birth_Certificate.jpg': birthCertificateBrown,
  'SYNTHETIC_Brown_W2_FortWorth.jpg': w2BrownFortWorth,
};

// Fallback by doc_type for any unmapped synthetic documents
const docTypeFallbackImages: Record<string, string> = {
  'utility_bill': utilityBillThompsonAustin,
  'drivers_license': driversLicenseThompsonAustin,
  'lease_mortgage': leaseMartinezDallas,
  'w2': w2JohnsonSanAntonio,
  'birth_certificate': birthCertificateThompson,
  'us_passport': passportDavisHouston,
  'voter_registration': voterRegistrationThompson,
  'iep_504': iepThompsonAustin,
  'state_id': driversLicenseThompsonAustin,
};

interface DocumentViewerProps {
  document: {
    id: string;
    file_name: string;
    file_path: string;
    page_count: number;
    mime_type: string;
    intake_channel: string;
    intake_timestamp: string;
    file_hash?: string;
    extracted_fields?: Record<string, any>;
    page_images?: string[];
    doc_type?: string;
  };
  onFieldHighlight?: (field: string | null) => void;
}

export function EnhancedDocumentViewer({ document, onFieldHighlight }: DocumentViewerProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [showThumbnails, setShowThumbnails] = useState(true);
  const [showFieldHighlights, setShowFieldHighlights] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check if this is a synthetic test document
  const isSyntheticDocument = document.file_name.startsWith('SYNTHETIC_');
  
  // Get local test image for synthetic documents
  const localTestImage = useMemo(() => {
    if (isSyntheticDocument) {
      // First try exact filename match
      if (syntheticDocumentImages[document.file_name]) {
        return syntheticDocumentImages[document.file_name];
      }
      // Fallback to doc_type based image
      if (document.doc_type && docTypeFallbackImages[document.doc_type]) {
        return docTypeFallbackImages[document.doc_type];
      }
    }
    return null;
  }, [isSyntheticDocument, document.file_name, document.doc_type]);

  useEffect(() => {
    loadDocumentImage();
  }, [document.file_path, localTestImage]);

  const loadDocumentImage = async () => {
    setLoading(true);
    setError(null);
    
    // For synthetic documents, use local test images
    if (localTestImage) {
      setImageUrl(localTestImage);
      setLoading(false);
      return;
    }
    
    try {
      const { data, error } = await supabase.storage
        .from('documents')
        .createSignedUrl(document.file_path, 3600); // 1 hour expiry
      
      if (error) throw error;
      setImageUrl(data.signedUrl);
    } catch (err) {
      console.error('Failed to load document:', err);
      // For synthetic docs without matching images, show placeholder
      if (isSyntheticDocument) {
        setError('Demo document preview');
      } else {
        setError('Failed to load document');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleZoomIn = () => setZoom(Math.min(zoom + 25, 200));
  const handleZoomOut = () => setZoom(Math.max(zoom - 25, 50));
  const handleRotate = () => setRotation((rotation + 90) % 360);
  const handlePrevPage = () => setCurrentPage(Math.max(1, currentPage - 1));
  const handleNextPage = () => setCurrentPage(Math.min(document.page_count || 1, currentPage + 1));

  const handleDownload = async () => {
    if (!imageUrl) return;
    const link = window.document.createElement('a');
    link.href = imageUrl;
    link.download = document.file_name;
    link.click();
  };

  const pages = Array.from({ length: document.page_count || 1 }, (_, i) => i + 1);

  // Mock bounding boxes for extracted fields (would come from OCR)
  const fieldHighlights = showFieldHighlights && document.extracted_fields ? Object.entries(document.extracted_fields).map(([key, field]: [string, any]) => ({
    key,
    label: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
    // Mock positions - in production these would come from OCR bounding boxes
    style: {
      top: `${20 + Math.random() * 40}%`,
      left: `${10 + Math.random() * 30}%`,
      width: '40%',
      height: '2.5em'
    }
  })) : [];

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
          <div className="w-px h-5 bg-white/20 mx-1" />
          <Button 
            variant="toolbar" 
            size="iconSm" 
            onClick={() => setShowFieldHighlights(!showFieldHighlights)}
            className={showFieldHighlights ? 'text-sidebar-primary' : ''}
            title="Toggle field highlights"
          >
            {showFieldHighlights ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          </Button>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="toolbar" size="iconSm" title="Fullscreen">
            <Maximize2 className="h-4 w-4" />
          </Button>
          <Button variant="toolbar" size="iconSm" onClick={handleDownload} title="Download">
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
                  'w-full aspect-[3/4] rounded border-2 transition-all flex items-center justify-center',
                  currentPage === page
                    ? 'border-sidebar-primary bg-white/10'
                    : 'border-transparent bg-white/5 hover:bg-white/10'
                )}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 text-white/50 animate-spin" />
                ) : (
                  <FileText className="h-5 w-5 text-white/50" />
                )}
              </button>
            ))}
          </div>
        )}

        {/* Document Display */}
        <div className="flex-1 overflow-auto p-4 flex items-center justify-center">
          {loading ? (
            <div className="flex flex-col items-center gap-3 text-white/70">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span>Loading document...</span>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 text-white/70">
              <FileText className="h-12 w-12" />
              <span>{error}</span>
              <Button variant="outline" size="sm" onClick={loadDocumentImage}>
                Retry
              </Button>
            </div>
          ) : imageUrl ? (
            <div
              className="relative bg-white rounded shadow-lg transition-transform"
              style={{
                transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                transformOrigin: 'center center',
              }}
            >
              {document.mime_type?.includes('pdf') ? (
                <iframe 
                  src={`${imageUrl}#page=${currentPage}`}
                  className="w-[600px] h-[800px] border-0"
                  title="Document preview"
                />
              ) : (
                <img 
                  src={imageUrl} 
                  alt={document.file_name}
                  className="max-w-[600px] max-h-[800px] object-contain"
                />
              )}
              
              {/* Field highlight overlays */}
              {showFieldHighlights && fieldHighlights.map((highlight) => (
                <div
                  key={highlight.key}
                  className="absolute border-2 border-sidebar-primary/50 bg-sidebar-primary/10 cursor-pointer hover:bg-sidebar-primary/20 transition-colors"
                  style={highlight.style as React.CSSProperties}
                  onMouseEnter={() => onFieldHighlight?.(highlight.key)}
                  onMouseLeave={() => onFieldHighlight?.(null)}
                  title={highlight.label}
                />
              ))}
            </div>
          ) : (
            <div className="text-white/50">No document to display</div>
          )}
        </div>
      </div>

      {/* Page Navigation */}
      {(document.page_count || 1) > 1 && (
        <div className="flex items-center justify-center gap-2 py-2 bg-[hsl(var(--doc-viewer-toolbar))] border-t border-white/10">
          <Button variant="toolbar" size="iconSm" onClick={handlePrevPage} disabled={currentPage <= 1}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm text-white/70">
            Page {currentPage} of {document.page_count || 1}
          </span>
          <Button variant="toolbar" size="iconSm" onClick={handleNextPage} disabled={currentPage >= (document.page_count || 1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Document Metadata */}
      <div className="px-3 py-2 bg-[hsl(var(--doc-viewer-toolbar))] border-t border-white/10 text-xs text-white/50 space-y-1">
        <div className="flex justify-between">
          <span>Source:</span>
          <span className="capitalize">{document.intake_channel?.replace('_', ' ') || 'Unknown'}</span>
        </div>
        <div className="flex justify-between">
          <span>Received:</span>
          <span>{document.intake_timestamp ? new Date(document.intake_timestamp).toLocaleDateString() : 'Unknown'}</span>
        </div>
        {document.file_hash && (
          <div className="flex justify-between">
            <span>Hash:</span>
            <span className="font-mono truncate max-w-[120px]">{document.file_hash}</span>
          </div>
        )}
      </div>
    </div>
  );
}
