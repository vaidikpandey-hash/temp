import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  MessageSquare,
  FileCheck,
  Loader2 
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { updateApplicationStatus } from '@/services/applicationWorkflowService';

interface TransactionReviewPanelProps {
  transactionId: string;
  applicationId?: string | null;
  currentStatus: string;
  aiRecommendation?: 'approve' | 'reject' | 'needs_review' | null;
  receiptConfidence?: number | null;
  onDecisionMade: () => void;
}

const reasonCodes = [
  { code: 'RECEIPT_VALID', label: 'Receipt is valid and complete', category: 'approval' },
  { code: 'AMOUNT_MATCHES', label: 'Amount matches request', category: 'approval' },
  { code: 'PROVIDER_VERIFIED', label: 'Provider is verified/accredited', category: 'approval' },
  { code: 'CATEGORY_ELIGIBLE', label: 'Expense category is eligible', category: 'approval' },
  { code: 'RECEIPT_INCOMPLETE', label: 'Receipt is incomplete or illegible', category: 'rejection' },
  { code: 'AMOUNT_MISMATCH', label: 'Amount does not match transaction', category: 'rejection' },
  { code: 'PROVIDER_UNVERIFIED', label: 'Provider not verified', category: 'rejection' },
  { code: 'CATEGORY_INELIGIBLE', label: 'Expense not in eligible category', category: 'rejection' },
  { code: 'DUPLICATE_SUBMISSION', label: 'Duplicate submission detected', category: 'rejection' },
  { code: 'DATE_OUTSIDE_RANGE', label: 'Transaction date outside eligible period', category: 'rejection' },
  { code: 'NEED_ADDITIONAL_DOCS', label: 'Need additional documentation', category: 'needs_info' },
  { code: 'NEED_ITEMIZED_RECEIPT', label: 'Need itemized receipt', category: 'needs_info' },
  { code: 'NEED_PROVIDER_INFO', label: 'Need provider verification', category: 'needs_info' },
];

export function TransactionReviewPanel({
  transactionId,
  applicationId,
  currentStatus,
  aiRecommendation,
  receiptConfidence,
  onDecisionMade,
}: TransactionReviewPanelProps) {
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [reviewNotes, setReviewNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleReasonToggle = (code: string) => {
    setSelectedReasons(prev =>
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    );
  };

  const handleDecision = async (decision: 'approved' | 'denied' | 'under_review') => {
    if (selectedReasons.length === 0) {
      toast.error('Please select at least one reason code');
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('transactions')
        .update({
          status: decision,
          reason_code: selectedReasons.join(','),
          review_notes: reviewNotes || null,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', transactionId);

      if (error) throw error;

      // Update application status based on all document/transaction decisions
      if (applicationId) {
        await updateApplicationStatus(applicationId);
      }

      toast.success(
        decision === 'approved' ? 'Transaction approved' :
        decision === 'denied' ? 'Transaction denied' :
        'Transaction marked for review'
      );
      onDecisionMade();
    } catch (error) {
      console.error('Error updating transaction:', error);
      toast.error('Failed to save decision');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getAIRecommendationBadge = () => {
    if (!aiRecommendation) return null;
    
    const config = {
      approve: { label: 'BuzzSB2 Recommends Approve', variant: 'approved' as const, icon: CheckCircle2 },
      reject: { label: 'BuzzSB2 Recommends Reject', variant: 'denied' as const, icon: XCircle },
      needs_review: { label: 'BuzzSB2: Manual Review', variant: 'pending' as const, icon: AlertTriangle },
    };
    
    const rec = config[aiRecommendation];
    const Icon = rec.icon;
    
    return (
      <Badge variant={rec.variant} className="gap-1">
        <Icon className="h-3 w-3" />
        {rec.label}
      </Badge>
    );
  };

  const isAlreadyDecided = currentStatus === 'approved' || currentStatus === 'denied';

  return (
    <div className="space-y-4 border-t pt-4 mt-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm uppercase text-muted-foreground flex items-center gap-2">
          <FileCheck className="h-4 w-4" />
          Auditor Review
        </h3>
        {getAIRecommendationBadge()}
      </div>

      {isAlreadyDecided ? (
        <div className={cn(
          "p-4 rounded-lg border",
          currentStatus === 'approved' 
            ? "bg-success/10 border-success/20" 
            : "bg-destructive/10 border-destructive/20"
        )}>
          <div className="flex items-center gap-2">
            {currentStatus === 'approved' ? (
              <CheckCircle2 className="h-5 w-5 text-success" />
            ) : (
              <XCircle className="h-5 w-5 text-destructive" />
            )}
            <span className="font-medium">
              Transaction {currentStatus === 'approved' ? 'Approved' : 'Denied'}
            </span>
          </div>
        </div>
      ) : (
        <>
          {/* AI Confidence Indicator */}
          {receiptConfidence !== null && receiptConfidence !== undefined && (
            <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
              <span className="text-sm text-muted-foreground">AI Confidence:</span>
              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className={cn(
                    "h-full rounded-full transition-all",
                    receiptConfidence >= 90 ? "bg-success" :
                    receiptConfidence >= 70 ? "bg-warning" : "bg-destructive"
                  )}
                  style={{ width: `${receiptConfidence}%` }}
                />
              </div>
              <span className="text-sm font-medium">{Math.round(receiptConfidence)}%</span>
            </div>
          )}

          {/* Reason Codes Selection */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Reason Codes (select all that apply)</Label>
            
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground font-medium">Approval Reasons</p>
              <div className="grid grid-cols-2 gap-2">
                {reasonCodes.filter(r => r.category === 'approval').map(reason => (
                  <label 
                    key={reason.code}
                    className={cn(
                      "flex items-center gap-2 p-2 rounded border cursor-pointer text-xs transition-colors",
                      selectedReasons.includes(reason.code) 
                        ? "bg-success/10 border-success/40" 
                        : "hover:bg-muted/50"
                    )}
                  >
                    <Checkbox 
                      checked={selectedReasons.includes(reason.code)}
                      onCheckedChange={() => handleReasonToggle(reason.code)}
                    />
                    <span>{reason.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-muted-foreground font-medium">Rejection Reasons</p>
              <div className="grid grid-cols-2 gap-2">
                {reasonCodes.filter(r => r.category === 'rejection').map(reason => (
                  <label 
                    key={reason.code}
                    className={cn(
                      "flex items-center gap-2 p-2 rounded border cursor-pointer text-xs transition-colors",
                      selectedReasons.includes(reason.code) 
                        ? "bg-destructive/10 border-destructive/40" 
                        : "hover:bg-muted/50"
                    )}
                  >
                    <Checkbox 
                      checked={selectedReasons.includes(reason.code)}
                      onCheckedChange={() => handleReasonToggle(reason.code)}
                    />
                    <span>{reason.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-muted-foreground font-medium">Needs More Information</p>
              <div className="grid grid-cols-2 gap-2">
                {reasonCodes.filter(r => r.category === 'needs_info').map(reason => (
                  <label 
                    key={reason.code}
                    className={cn(
                      "flex items-center gap-2 p-2 rounded border cursor-pointer text-xs transition-colors",
                      selectedReasons.includes(reason.code) 
                        ? "bg-warning/10 border-warning/40" 
                        : "hover:bg-muted/50"
                    )}
                  >
                    <Checkbox 
                      checked={selectedReasons.includes(reason.code)}
                      onCheckedChange={() => handleReasonToggle(reason.code)}
                    />
                    <span>{reason.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Auditor Notes */}
          <div className="space-y-2">
            <Label className="text-sm font-medium flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Auditor Notes
            </Label>
            <Textarea 
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="Enter any additional notes or observations..."
              className="min-h-[80px] text-sm"
            />
          </div>

          <Separator />

          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            <Button
              onClick={() => handleDecision('approved')}
              disabled={isSubmitting || selectedReasons.length === 0}
              className="flex-1 bg-success hover:bg-success/90"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <CheckCircle2 className="h-4 w-4 mr-2" />
              )}
              Approve
            </Button>
            <Button
              onClick={() => handleDecision('denied')}
              disabled={isSubmitting || selectedReasons.length === 0}
              variant="destructive"
              className="flex-1"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <XCircle className="h-4 w-4 mr-2" />
              )}
              Deny
            </Button>
            <Button
              onClick={() => handleDecision('under_review')}
              disabled={isSubmitting || selectedReasons.length === 0}
              variant="outline"
              className="flex-1 border-warning text-warning hover:bg-warning/10"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <AlertTriangle className="h-4 w-4 mr-2" />
              )}
              Needs Info
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
