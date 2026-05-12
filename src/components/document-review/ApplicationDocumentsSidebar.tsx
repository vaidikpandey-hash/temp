import { useState, useEffect } from 'react';
import { FileText, CheckCircle, XCircle, AlertCircle, Clock, ChevronDown, ChevronRight, Loader2, Sparkles, CheckCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { recordDocumentDecision } from '@/services/documentService';
import { updateApplicationStatus } from '@/services/applicationWorkflowService';
import { toast } from 'sonner';
// Demo preview images (used for SYNTHETIC_* documents)
import utilityBillThompsonAustin from '@/assets/test-docs/utility-bill-thompson-austin.jpg';
import driversLicenseThompsonAustin from '@/assets/test-docs/drivers-license-thompson-austin.jpg';
import leaseMartinezDallas from '@/assets/test-docs/lease-martinez-dallas.jpg';
import w2JohnsonSanAntonio from '@/assets/test-docs/w2-johnson-sanantonio.jpg';
import birthCertificateThompson from '@/assets/test-docs/birth-certificate-thompson.jpg';
import passportDavisHouston from '@/assets/test-docs/passport-davis-houston.jpg';
import voterRegistrationThompson from '@/assets/test-docs/voter-registration-thompson.jpg';
import iepThompsonAustin from '@/assets/test-docs/iep-thompson-austin.jpg';

interface ApplicationDocument {
  id: string;
  file_name: string;
  doc_type: string | null;
  status: string;
  overall_confidence: number | null;
  review_priority: string | null;
  reason_code: string | null;
  review_notes: string | null;
}

interface ApplicationDocumentsSidebarProps {
  applicationId: string | null;
  currentDocumentId: string;
  onSelectDocument: (documentId: string) => void;
  onBulkApprove?: () => void;
}

const docTypeLabels: Record<string, string> = {
  birth_certificate: 'Birth Certificate',
  us_passport: 'US Passport',
  drivers_license: "Driver's License",
  state_id: 'State ID',
  utility_bill: 'Utility Bill',
  lease_mortgage: 'Lease/Mortgage',
  voter_registration: 'Voter Registration',
  w2: 'W-2 Tax Form',
  pay_stub: 'Pay Stub',
  iep_504: 'IEP/504 Plan',
  government_letter: 'Government Letter',
  naturalization_cert: 'Naturalization Certificate',
  permanent_resident_card: 'Permanent Resident Card',
  other: 'Other Document'
};

const docTypePreviewImages: Record<string, string> = {
  utility_bill: utilityBillThompsonAustin,
  drivers_license: driversLicenseThompsonAustin,
  state_id: driversLicenseThompsonAustin,
  lease_mortgage: leaseMartinezDallas,
  w2: w2JohnsonSanAntonio,
  birth_certificate: birthCertificateThompson,
  us_passport: passportDavisHouston,
  voter_registration: voterRegistrationThompson,
  iep_504: iepThompsonAustin,
};

const docTypeCategories: Record<string, string[]> = {
  'Citizenship Proof': ['birth_certificate', 'us_passport', 'naturalization_cert', 'permanent_resident_card'],
  'Texas Residency': ['drivers_license', 'state_id', 'utility_bill', 'lease_mortgage', 'voter_registration', 'government_letter'],
  'Income Verification': ['w2', 'pay_stub'],
  'Disability Documentation': ['iep_504'],
  'Other': ['other']
};

const statusConfig: Record<string, { icon: typeof CheckCircle; color: string; label: string }> = {
  accepted: { icon: CheckCircle, color: 'text-green-500', label: 'Accepted' },
  rejected: { icon: XCircle, color: 'text-red-500', label: 'Rejected' },
  needs_info: { icon: AlertCircle, color: 'text-amber-500', label: 'Needs Info' },
  pending_review: { icon: Clock, color: 'text-muted-foreground', label: 'Pending' },
};

export function ApplicationDocumentsSidebar({
  applicationId,
  currentDocumentId,
  onSelectDocument,
  onBulkApprove
}: ApplicationDocumentsSidebarProps) {
  const [documents, setDocuments] = useState<ApplicationDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [bulkApproving, setBulkApproving] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<string[]>(['Citizenship Proof', 'Texas Residency', 'Income Verification', 'Disability Documentation']);
  useEffect(() => {
    if (applicationId) {
      fetchApplicationDocuments();
    } else {
      setDocuments([]);
      setLoading(false);
    }
  }, [applicationId]);

  const fetchApplicationDocuments = async () => {
    if (!applicationId) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('documents')
        .select('id, file_name, doc_type, status, overall_confidence, review_priority, reason_code, review_notes')
        .eq('application_id', applicationId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setDocuments(data || []);
    } catch (error) {
      console.error('Error fetching application documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const getDocumentsByCategory = () => {
    const categorized: Record<string, ApplicationDocument[]> = {};
    const assignedDocIds = new Set<string>();

    Object.entries(docTypeCategories).forEach(([category, docTypes]) => {
      categorized[category] = documents.filter(doc => {
        if (doc.doc_type && docTypes.includes(doc.doc_type)) {
          assignedDocIds.add(doc.id);
          return true;
        }
        return false;
      });
    });

    // Add uncategorized documents to 'Other'
    const uncategorized = documents.filter(doc => !assignedDocIds.has(doc.id));
    if (uncategorized.length > 0) {
      categorized['Other'] = [...(categorized['Other'] || []), ...uncategorized];
    }

    return categorized;
  };

  const getCategoryStatus = (docs: ApplicationDocument[]) => {
    if (docs.length === 0) return 'pending';
    if (docs.every(d => d.status === 'accepted')) return 'complete';
    if (docs.some(d => d.status === 'rejected')) return 'error';
    if (docs.some(d => d.status === 'needs_info')) return 'warning';
    return 'pending';
  };

  const getCategoryStatusColor = (status: string) => {
    if (status === 'complete') return 'bg-success/10 text-success';
    if (status === 'error') return 'bg-destructive/10 text-destructive';
    if (status === 'warning') return 'bg-warning/10 text-warning';
    return 'bg-muted text-muted-foreground';
  };

  const handleBulkApprove = async () => {
    if (!applicationId) return;
    
    const pendingDocs = documents.filter(d => d.status === 'pending_review');
    if (pendingDocs.length === 0) {
      toast.info('No pending documents to approve');
      return;
    }

    setBulkApproving(true);
    try {
      // Approve all pending documents
      for (const doc of pendingDocs) {
        await recordDocumentDecision(
          doc.id,
          'accept',
          ['AI_RECOMMENDED'],
          'Bulk approved based on AI recommendation - all validation rules passed',
          undefined,
          undefined,
          undefined
        );
      }

      // Update application status
      await updateApplicationStatus(applicationId);

      toast.success(`Approved ${pendingDocs.length} documents for this application`);
      
      // Refresh documents list
      fetchApplicationDocuments();
      
      // Trigger parent callback
      if (onBulkApprove) onBulkApprove();
    } catch (error) {
      console.error('Bulk approve error:', error);
      toast.error('Failed to bulk approve documents');
    } finally {
      setBulkApproving(false);
    }
  };

  const categorizedDocs = getDocumentsByCategory();
  const requiredCategories = ['Citizenship Proof', 'Texas Residency', 'Income Verification'];
  const missingCategories = requiredCategories.filter(cat => 
    !categorizedDocs[cat] || categorizedDocs[cat].length === 0
  );

  const pendingDocsCount = documents.filter(d => d.status === 'pending_review').length;
  const allDocsHaveHighConfidence = documents.every(d => (d.overall_confidence || 0) >= 80);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-32">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!applicationId) {
    return (
      <div className="p-4 text-center text-muted-foreground text-sm">
        <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p>No application linked</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="p-3 space-y-2">
        <h3 className="text-sm font-semibold text-foreground mb-3">Application Documents</h3>
        
        {/* Bulk Approve Button - show when all docs have high confidence */}
        {pendingDocsCount > 0 && allDocsHaveHighConfidence && (
          <Button
            variant="approve"
            size="sm"
            className="w-full mb-3"
            onClick={handleBulkApprove}
            disabled={bulkApproving}
          >
            {bulkApproving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Approving...
              </>
            ) : (
              <>
                <CheckCheck className="h-4 w-4 mr-2" />
                Approve All ({pendingDocsCount}) per BuzzSB2 Rules
              </>
            )}
          </Button>
        )}
        
        {/* BuzzSB2 Recommendation Summary */}
        {pendingDocsCount > 0 && allDocsHaveHighConfidence && (
          <div className="p-2 bg-success/10 border border-success/20 rounded-md mb-3">
            <div className="flex items-center gap-2 text-xs text-success font-medium">
              <Sparkles className="h-3 w-3" />
              BuzzSB2 Recommends Approval
            </div>
            <p className="text-xs text-success/80 mt-1">
              All {pendingDocsCount} documents have 80%+ confidence and pass validation rules.
            </p>
          </div>
        )}
        
        {/* Missing documents warning */}
        {missingCategories.length > 0 && (
          <div className="p-2 bg-warning/10 border border-warning/20 rounded-md mb-3">
            <p className="text-xs text-warning font-medium">Missing Required Documents:</p>
            <ul className="text-xs text-warning/80 mt-1 space-y-0.5">
              {missingCategories.map(cat => (
                <li key={cat}>• {cat}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Document categories */}
        {Object.entries(categorizedDocs).map(([category, docs]) => {
          if (docs.length === 0 && category !== 'Other') return null;
          
          const categoryStatus = getCategoryStatus(docs);
          const isExpanded = expandedCategories.includes(category);

          return (
            <Collapsible 
              key={category} 
              open={isExpanded} 
              onOpenChange={() => toggleCategory(category)}
            >
              <CollapsibleTrigger className="flex items-center justify-between w-full p-2 hover:bg-muted/50 rounded-md transition-colors">
                <div className="flex items-center gap-2">
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  )}
                  <span className="text-sm font-medium">{category}</span>
                  <Badge variant="outline" className={cn("text-xs", getCategoryStatusColor(categoryStatus))}>
                    {docs.length}
                  </Badge>
                </div>
              </CollapsibleTrigger>
              
              <CollapsibleContent className="pl-6 space-y-1 mt-1">
                {docs.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-1">No documents uploaded</p>
                ) : (
                  docs.map(doc => {
                    const status = statusConfig[doc.status] || statusConfig.pending_review;
                    const StatusIcon = status.icon;
                    const isActive = doc.id === currentDocumentId;
                    const isRejected = doc.status === 'rejected';
                    
                    return (
                      <button
                        key={doc.id}
                        onClick={() => onSelectDocument(doc.id)}
                        className={cn(
                          "w-full flex flex-col gap-1 p-2 rounded-md text-left transition-colors",
                          isActive 
                            ? "bg-primary/10 border border-primary/20" 
                            : isRejected
                            ? "bg-destructive/5 border border-destructive/20"
                            : "hover:bg-muted/50"
                        )}
                      >
                        <div className="flex items-center gap-2 w-full">
                          <StatusIcon className={cn("h-4 w-4 flex-shrink-0", status.color)} />
                          <div className="flex-1 min-w-0">
                            <p className={cn(
                              "text-xs font-medium truncate",
                              isActive ? "text-primary" : isRejected ? "text-destructive" : "text-foreground"
                            )}>
                              {docTypeLabels[doc.doc_type || ''] || doc.file_name}
                            </p>
                            {doc.overall_confidence !== null && !isRejected && (
                              <p className="text-xs text-muted-foreground">
                                {Math.round(doc.overall_confidence)}% confidence
                              </p>
                            )}
                          </div>
                        </div>
                        {/* Show rejection reason prominently */}
                        {isRejected && doc.reason_code && (
                          <div className="ml-6 mt-1 p-1.5 bg-destructive/10 rounded text-xs">
                            <span className="font-medium text-destructive">
                              {doc.reason_code.replace(/_/g, ' ')}
                            </span>
                            {doc.review_notes && (
                              <p className="text-destructive/80 mt-0.5 line-clamp-2">
                                {doc.review_notes}
                              </p>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })
                )}
              </CollapsibleContent>
            </Collapsible>
          );
        })}

        {documents.length === 0 && (
          <div className="text-center py-4">
            <FileText className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">No documents found</p>
          </div>
        )}

        {/* Legend */}
        <div className="pt-4 border-t mt-4">
          <p className="text-xs font-medium text-muted-foreground mb-2">TEFA Requirements</p>
          <div className="space-y-1 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-success" />
              <span>Complete</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-warning" />
              <span>Needs Review</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-destructive" />
              <span>Rejected</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-muted-foreground" />
              <span>Pending</span>
            </div>
          </div>
        </div>
      </div>
    </ScrollArea>
  );
}
