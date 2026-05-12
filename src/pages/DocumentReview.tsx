import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { EnhancedDocumentViewer } from '@/components/document-review/EnhancedDocumentViewer';
import { EnhancedExtractedInfoPanel } from '@/components/document-review/EnhancedExtractedInfoPanel';
import { EnhancedRulesSidebar } from '@/components/document-review/EnhancedRulesSidebar';
import { EnhancedAIAssistPanel } from '@/components/document-review/EnhancedAIAssistPanel';
import { ApplicationDocumentsSidebar } from '@/components/document-review/ApplicationDocumentsSidebar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  ChevronLeft, 
  ChevronRight, 
  PanelRightClose, 
  PanelRightOpen,
  PanelLeftClose,
  PanelLeftOpen,
  FileText,
  User,
  Calendar,
  MapPin,
  Loader2,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { recordDocumentDecision, AIAssistResult } from '@/services/documentService';
import { toast } from 'sonner';

interface DocumentData {
  id: string;
  file_name: string;
  file_path: string;
  mime_type: string;
  page_count: number;
  intake_channel: string;
  intake_timestamp: string;
  file_hash: string | null;
  application_id: string | null;
  doc_type: string | null;
  doc_type_confidence: number | null;
  classification_rationale: string | null;
  extracted_fields: Record<string, any>;
  validation_results: any[];
  quality_flags: string[];
  overall_confidence: number | null;
  ocr_text: string | null;
  status: string;
  processing_status: string | null;
  reason_code: string | null;
  review_notes: string | null;
}

interface ApplicationData {
  id: string;
  application_number: string;
  parent_name: string;
  child_name: string;
  address_street1: string | null;
  address_city: string | null;
  address_state: string | null;
  address_zip: string | null;
  address_standardized: string | null;
  submitted_at: string;
}

export default function DocumentReview() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const documentIdParam = searchParams.get('id');
  const applicationIdParam = searchParams.get('app');

  const [documents, setDocuments] = useState<DocumentData[]>([]);
  const [currentDocIndex, setCurrentDocIndex] = useState(0);
  const [application, setApplication] = useState<ApplicationData | null>(null);
  const [showRulesSidebar, setShowRulesSidebar] = useState(true);
  const [showDocsSidebar, setShowDocsSidebar] = useState(true);
  const [highlightedField, setHighlightedField] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewNotes, setReviewNotes] = useState('');
  const [aiAssistData, setAiAssistData] = useState<AIAssistResult | null>(null);

  const fetchDocuments = async (appId?: string | null) => {
    setLoading(true);
    try {
      let query = supabase
        .from('documents')
        .select('*');
      
      // Use passed appId or fall back to URL param
      const targetAppId = appId !== undefined ? appId : applicationIdParam;
      
      // If viewing a specific application, show ALL its documents (including accepted/rejected)
      if (targetAppId) {
        query = query.eq('application_id', targetAppId);
      } else {
        // Default view: only pending review documents
        query = query.eq('status', 'pending_review');
      }
      
      query = query
        .order('review_priority', { ascending: true }) // high first
        .order('overall_confidence', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) throw error;

      // Type-safe conversion
      const typedDocs: DocumentData[] = (data || []).map(doc => ({
        ...doc,
        extracted_fields: doc.extracted_fields as Record<string, any> || {},
        validation_results: doc.validation_results as any[] || [],
        quality_flags: doc.quality_flags || [],
      }));

      setDocuments(typedDocs);
      setCurrentDocIndex(0); // Reset to first document

      // If specific document ID provided, find its index
      if (documentIdParam) {
        const idx = typedDocs.findIndex(d => d.id === documentIdParam);
        if (idx >= 0) setCurrentDocIndex(idx);
      } else if (targetAppId && typedDocs.length > 0) {
        // For application view, start with first pending or rejected document if any
        const priorityIdx = typedDocs.findIndex(d => d.status === 'pending_review' || d.status === 'rejected');
        if (priorityIdx >= 0) setCurrentDocIndex(priorityIdx);
      }
    } catch (error) {
      console.error('Error fetching documents:', error);
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments(applicationIdParam);
  }, [applicationIdParam]);

  const currentDoc = documents[currentDocIndex];

  // Fetch application when document changes
  useEffect(() => {
    if (currentDoc?.application_id) {
      fetchApplication(currentDoc.application_id);
    } else {
      setApplication(null);
    }
  }, [currentDoc?.application_id]);

  const fetchApplication = async (applicationId: string) => {
    try {
      const { data, error } = await supabase
        .from('applications')
        .select('*')
        .eq('id', applicationId)
        .single();

      if (error) throw error;
      setApplication(data);
    } catch (error) {
      console.error('Error fetching application:', error);
      setApplication(null);
    }
  };

  const handlePrevDoc = () => {
    if (currentDocIndex > 0) {
      setCurrentDocIndex(currentDocIndex - 1);
      setAiAssistData(null);
      setReviewNotes('');
    }
  };

  const handleNextDoc = () => {
    if (currentDocIndex < documents.length - 1) {
      setCurrentDocIndex(currentDocIndex + 1);
      setAiAssistData(null);
      setReviewNotes('');
    }
  };

  const handleDecision = async (
    decision: 'accept' | 'reject' | 'needs_info',
    reasonCodes: string[],
    notes: string,
    aiSnapshot?: AIAssistResult
  ) => {
    if (!currentDoc) return;

    try {
      const result = await recordDocumentDecision(
        currentDoc.id,
        decision,
        reasonCodes,
        notes,
        aiSnapshot,
        currentDoc.validation_results,
        currentDoc.extracted_fields
      );

      if (result.success) {
        const actionLabels = {
          accept: 'Document accepted',
          reject: 'Document rejected',
          needs_info: 'More information requested'
        };
        toast.success(actionLabels[decision]);
        
        // Remove from list and move to next
        setDocuments(prev => prev.filter(d => d.id !== currentDoc.id));
        if (currentDocIndex >= documents.length - 1 && currentDocIndex > 0) {
          setCurrentDocIndex(currentDocIndex - 1);
        }
        setAiAssistData(null);
        setReviewNotes('');
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      console.error('Decision error:', error);
      toast.error('Failed to record decision');
    }
  };

  const handleInsertNote = (note: string) => {
    setReviewNotes(note);
  };

  const getApplicationAddress = () => {
    if (!application) return 'No application linked';
    if (application.address_standardized) return application.address_standardized;
    const parts = [
      application.address_street1,
      application.address_city,
      application.address_state,
      application.address_zip
    ].filter(Boolean);
    return parts.join(', ') || 'No address on file';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!currentDoc) {
    // When viewing a specific application with no pending docs, check if there are accepted docs
    const hasAcceptedDocs = applicationIdParam && documents.length === 0;
    
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">
            {applicationIdParam ? 'No Documents Found' : 'No Documents Pending Review'}
          </h2>
          <p className="text-muted-foreground mb-4">
            {applicationIdParam 
              ? 'This application has no documents to display.' 
              : 'All documents have been reviewed.'}
          </p>
          <Button onClick={() => navigate(applicationIdParam ? '/applications' : '/documents')}>
            {applicationIdParam ? 'Back to Applications' : 'View All Documents'}
          </Button>
        </div>
      </div>
    );
  }

  const isSynthetic = currentDoc.file_name.startsWith('SYNTHETIC_');

  return (
    <div className="flex flex-col h-full animate-fade-in">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/documents')}>
            <ChevronLeft className="h-4 w-4 mr-1" />
            Back to Queue
          </Button>
          <div className="h-6 w-px bg-border" />
          <div className="flex items-center gap-2">
            {isSynthetic && <Badge variant="gold">DEMO DATA</Badge>}
            {application && <Badge variant="default">{application.application_number}</Badge>}
            <span className="text-sm text-muted-foreground">•</span>
            <span className="text-sm font-medium">{currentDoc.file_name.replace('SYNTHETIC_', '')}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrevDoc}
            disabled={currentDocIndex === 0}
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>
          <span className="text-sm text-muted-foreground px-2">
            {currentDocIndex + 1} of {documents.length}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={handleNextDoc}
            disabled={currentDocIndex === documents.length - 1}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
          <div className="h-6 w-px bg-border mx-2" />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowDocsSidebar(!showDocsSidebar)}
            title="Toggle documents sidebar"
          >
            {showDocsSidebar ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowRulesSidebar(!showRulesSidebar)}
            title="Toggle rules sidebar"
          >
            {showRulesSidebar ? (
              <PanelRightClose className="h-4 w-4" />
            ) : (
              <PanelRightOpen className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Application Context Bar */}
      {application && (
        <div className="flex items-center gap-6 px-4 py-2 border-b border-border bg-muted/30 text-sm">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Parent:</span>
            <span className="font-medium">{application.parent_name}</span>
          </div>
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Child:</span>
            <span className="font-medium">{application.child_name}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Address:</span>
            <span className="font-medium">{getApplicationAddress()}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Submitted:</span>
            <span className="font-medium">{new Date(application.submitted_at).toLocaleDateString()}</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Application Documents Sidebar */}
        {showDocsSidebar && (
          <ApplicationDocumentsSidebar
            applicationId={currentDoc?.application_id || null}
            currentDocumentId={currentDoc?.id || ''}
            onSelectDocument={(docId) => {
              const idx = documents.findIndex(d => d.id === docId);
              if (idx >= 0) {
                setCurrentDocIndex(idx);
                setAiAssistData(null);
                setReviewNotes('');
              }
            }}
            onBulkApprove={() => {
              // Refresh the document list after bulk approval
              fetchDocuments();
              toast.success('Application approved - all documents accepted');
            }}
          />
        )}

        {/* Document Viewer */}
        <div className="flex-1 min-w-[300px] max-w-[45%] p-4">
          <EnhancedDocumentViewer 
            document={{
              ...currentDoc,
              doc_type: currentDoc.doc_type || undefined,
            }}
            onFieldHighlight={setHighlightedField}
          />
        </div>

        {/* Center: Extracted Info + AI Assist */}
        <div className="flex-1 flex flex-col border-l border-border overflow-hidden">
          <div className="flex-1 overflow-y-auto">
            <EnhancedExtractedInfoPanel
              document={{
                ...currentDoc,
                reason_code: currentDoc.reason_code || undefined,
                review_notes: currentDoc.review_notes || undefined,
              }}
              applicationData={{
                parent_name: application?.parent_name || 'N/A',
                child_name: application?.child_name || 'N/A',
                address: getApplicationAddress(),
              }}
              highlightedField={highlightedField}
              onAccept={(codes, notes) => handleDecision('accept', codes, notes, aiAssistData || undefined)}
              onReject={(codes, notes) => handleDecision('reject', codes, notes, aiAssistData || undefined)}
              onNeedsInfo={(codes, notes) => handleDecision('needs_info', codes, notes, aiAssistData || undefined)}
              onFieldEdit={(field, value) => {
                // Log field edit for audit trail
                console.log('Field edited:', field, value);
                toast.info(`Field "${field}" updated (change logged)`);
              }}
            />
          </div>
          <div className="border-t border-border max-h-[45%] overflow-y-auto">
            <EnhancedAIAssistPanel
              documentData={{
                id: currentDoc.id,
                doc_type: currentDoc.doc_type,
                doc_type_confidence: currentDoc.doc_type_confidence,
                classification_rationale: currentDoc.classification_rationale,
                extracted_fields: currentDoc.extracted_fields,
                validation_results: currentDoc.validation_results,
                quality_flags: currentDoc.quality_flags,
                overall_confidence: currentDoc.overall_confidence,
                ocr_text: currentDoc.ocr_text,
              }}
              applicationData={{
                parent_name: application?.parent_name || 'N/A',
                child_name: application?.child_name || 'N/A',
                address: getApplicationAddress(),
                application_number: application?.application_number || 'N/A',
              }}
              onInsertNote={handleInsertNote}
              onAcceptWithAI={(aiSnapshot) => {
                setAiAssistData(aiSnapshot);
                handleDecision('accept', ['APPROVED'], aiSnapshot.draft_audit_note || '', aiSnapshot);
              }}
              onRejectWithAI={(aiSnapshot) => {
                setAiAssistData(aiSnapshot);
                // Don't auto-reject, just set the AI data
                toast.info('AI snapshot attached. Select reason code and confirm rejection.');
              }}
            />
          </div>
        </div>

        {/* Right: Rules Sidebar */}
        {showRulesSidebar && (
          <div className="w-80">
            <EnhancedRulesSidebar
              documentType={currentDoc.doc_type || undefined}
              validationResults={currentDoc.validation_results}
              overallConfidence={currentDoc.overall_confidence || 0}
              qualityFlags={currentDoc.quality_flags}
            />
          </div>
        )}
      </div>
    </div>
  );
}
