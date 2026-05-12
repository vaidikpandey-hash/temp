import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  CreditCard, 
  CheckCircle2, 
  XCircle, 
  Clock,
  DollarSign,
  Building2,
  FileText,
  Loader2,
  RefreshCw,
  Database,
  Eye,
  AlertTriangle,
  Search,
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { TransactionReviewPanel } from '@/components/transactions/TransactionReviewPanel';

// Import receipt images
import receiptTuition from '@/assets/test-docs/receipt-tuition-heritage.jpg';
import receiptTextbooks from '@/assets/test-docs/receipt-textbooks-supply.jpg';
import receiptTutoring from '@/assets/test-docs/receipt-tutoring-math.jpg';
import receiptTherapy from '@/assets/test-docs/receipt-therapy-incomplete.jpg';

const receiptImages: Record<string, string> = {
  tuition_fees: receiptTuition,
  textbooks: receiptTextbooks,
  tutoring: receiptTutoring,
  educational_therapy: receiptTherapy,
  curriculum: receiptTextbooks, // fallback
};

interface Transaction {
  id: string;
  application_id: string | null;
  amount: number;
  category: string;
  provider_name: string;
  description: string | null;
  request_date: string;
  status: string;
  receipt_confidence: number | null;
  receipt_extracted_fields: Record<string, any> | null;
  receipt_validation_results: any[] | null;
  receipt_quality_flags: string[] | null;
  audit_status: string | null;
  audit_findings: any[] | null;
  review_notes: string | null;
  reason_code: string | null;
}

const expenseCategories: Record<string, string> = {
  tuition_fees: 'Tuition & Fees',
  textbooks: 'Textbooks',
  tutoring: 'Tutoring',
  educational_therapy: 'Ed. Therapy',
  curriculum: 'Curriculum',
  technology: 'Technology',
  special_needs: 'Special Needs',
  transportation: 'Transport',
};

const statusConfig = {
  pending: { label: 'Pending', variant: 'pending' as const, icon: Clock },
  approved: { label: 'Approved', variant: 'approved' as const, icon: CheckCircle2 },
  denied: { label: 'Denied', variant: 'denied' as const, icon: XCircle },
  under_review: { label: 'Under Review', variant: 'review' as const, icon: Search },
};

const auditStatusConfig: Record<string, { label: string; className: string }> = {
  not_audited: { label: 'Not Audited', className: 'bg-muted text-muted-foreground' },
  selected_for_audit: { label: 'Selected', className: 'bg-warning/10 text-warning border-warning/20' },
  audited: { label: 'Audited', className: 'bg-success/10 text-success border-success/20' },
};

export default function Transactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTxn, setSelectedTxn] = useState<Transaction | null>(null);
  const [receiptDialogOpen, setReceiptDialogOpen] = useState(false);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .order('request_date', { ascending: false });

      if (error) throw error;
      
      const typedTxns: Transaction[] = (data || []).map(txn => ({
        ...txn,
        receipt_extracted_fields: txn.receipt_extracted_fields as Record<string, any> | null,
        receipt_validation_results: txn.receipt_validation_results as any[] | null,
        receipt_quality_flags: txn.receipt_quality_flags as string[] | null,
        audit_findings: txn.audit_findings as any[] | null,
      }));
      
      setTransactions(typedTxns);
    } catch (error) {
      console.error('Error fetching transactions:', error);
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const handleSeedData = async () => {
    try {
      toast.info('Seeding transaction data...');
      const { data, error } = await supabase.functions.invoke('seed-transactions', {
        method: 'POST',
      });
      if (error) throw error;
      toast.success(data.message);
      fetchTransactions();
    } catch (error) {
      console.error('Seed error:', error);
      toast.error('Failed to seed data');
    }
  };

  const openReceiptDialog = (txn: Transaction) => {
    setSelectedTxn(txn);
    setReceiptDialogOpen(true);
  };

  const totals = {
    approved: transactions.filter(t => t.status === 'approved').reduce((sum, t) => sum + Number(t.amount), 0),
    pending: transactions.filter(t => t.status === 'pending' || t.status === 'under_review').reduce((sum, t) => sum + Number(t.amount), 0),
    denied: transactions.filter(t => t.status === 'denied').reduce((sum, t) => sum + Number(t.amount), 0),
    total: transactions.length,
  };

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Transactions</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review and validate ESA payment requests with receipt verification
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleSeedData}>
            <Database className="h-4 w-4 mr-2" />
            Seed Demo Data
          </Button>
          <Button variant="outline" onClick={fetchTransactions}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-4 gap-4">
        <div className="gov-card p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
              <DollarSign className="h-5 w-5 text-success" />
            </div>
            <div>
              <div className="text-2xl font-bold">${totals.approved.toLocaleString()}</div>
              <div className="text-sm text-muted-foreground">Total Approved</div>
            </div>
          </div>
        </div>
        <div className="gov-card p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning/10">
              <Clock className="h-5 w-5 text-warning" />
            </div>
            <div>
              <div className="text-2xl font-bold">${totals.pending.toLocaleString()}</div>
              <div className="text-sm text-muted-foreground">Pending Review</div>
            </div>
          </div>
        </div>
        <div className="gov-card p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-info/10">
              <CreditCard className="h-5 w-5 text-info" />
            </div>
            <div>
              <div className="text-2xl font-bold">{totals.total}</div>
              <div className="text-sm text-muted-foreground">Total Transactions</div>
            </div>
          </div>
        </div>
        <div className="gov-card p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/10">
              <XCircle className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <div className="text-2xl font-bold">${totals.denied.toLocaleString()}</div>
              <div className="text-sm text-muted-foreground">Denied</div>
            </div>
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : transactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 gov-card">
          <CreditCard className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">No Transactions</h3>
          <p className="text-sm text-muted-foreground mb-4">Click "Seed Demo Data" to add sample transactions</p>
          <Button onClick={handleSeedData}>
            <Database className="h-4 w-4 mr-2" />
            Seed Demo Data
          </Button>
        </div>
      ) : (
        <div className="gov-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="data-table-header">
                <TableHead>Provider</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Receipt</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Audit</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((txn) => {
                const status = statusConfig[txn.status as keyof typeof statusConfig] || statusConfig.pending;
                const StatusIcon = status.icon;
                const auditStatus = auditStatusConfig[txn.audit_status || 'not_audited'];
                const hasFlags = txn.receipt_quality_flags && txn.receipt_quality_flags.length > 0;
                const hasValidationFails = txn.receipt_validation_results?.some((r: any) => r.pass_fail === 'fail');
                const hasFindings = txn.audit_findings && txn.audit_findings.length > 0;

                return (
                  <TableRow key={txn.id} className="hover:bg-muted/50">
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{txn.provider_name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="docType">{expenseCategories[txn.category] || txn.category}</Badge>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-muted-foreground">
                      {txn.description}
                    </TableCell>
                    <TableCell className="font-semibold">
                      ${Number(txn.amount).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {txn.receipt_confidence !== null ? (
                          <Badge 
                            variant={txn.receipt_confidence >= 90 ? 'confidenceHigh' : txn.receipt_confidence >= 70 ? 'confidenceMedium' : 'confidenceLow'}
                            className="text-xs"
                          >
                            {txn.receipt_confidence}%
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-xs">N/A</span>
                        )}
                        {hasFlags && <AlertTriangle className="h-3 w-3 text-warning" />}
                        {hasValidationFails && <XCircle className="h-3 w-3 text-destructive" />}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={status.variant}>
                        <StatusIcon className="h-3 w-3 mr-1" />
                        {status.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={cn("text-xs", auditStatus.className)}>
                        {auditStatus.label}
                      </Badge>
                      {hasFindings && (
                        <Badge variant="pending" className="ml-1 text-xs">
                          {txn.audit_findings!.length} finding(s)
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(txn.request_date).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => openReceiptDialog(txn)}>
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Receipt Dialog */}
      <Dialog open={receiptDialogOpen} onOpenChange={setReceiptDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Receipt Details - {selectedTxn?.provider_name}
            </DialogTitle>
          </DialogHeader>
          
          {selectedTxn && (
            <div className="grid grid-cols-2 gap-6">
              {/* Receipt Image */}
              <div className="space-y-4">
                <h3 className="font-semibold text-sm text-muted-foreground uppercase">Receipt Image</h3>
                <div className="border rounded-lg overflow-hidden bg-white">
                  <img 
                    src={receiptImages[selectedTxn.category] || receiptTextbooks}
                    alt="Receipt"
                    className="w-full h-auto"
                  />
                </div>
                {selectedTxn.receipt_confidence !== null && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Extraction Confidence:</span>
                    <Badge 
                      variant={selectedTxn.receipt_confidence >= 90 ? 'confidenceHigh' : selectedTxn.receipt_confidence >= 70 ? 'confidenceMedium' : 'confidenceLow'}
                    >
                      {selectedTxn.receipt_confidence}%
                    </Badge>
                  </div>
                )}
              </div>

              {/* Extracted Info & Validation */}
              <div className="space-y-6">
                {/* Extracted Fields */}
                <div className="space-y-3">
                  <h3 className="font-semibold text-sm text-muted-foreground uppercase">Extracted Information</h3>
                  <div className="bg-muted/30 rounded-lg p-4 space-y-2">
                    {selectedTxn.receipt_extracted_fields && Object.entries(selectedTxn.receipt_extracted_fields).map(([key, value]) => (
                      <div key={key} className="flex justify-between text-sm">
                        <span className="text-muted-foreground capitalize">{key.replace(/_/g, ' ')}:</span>
                        <span className="font-medium text-right max-w-[60%]">
                          {Array.isArray(value) ? value.join(', ') : String(value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Validation Results */}
                {selectedTxn.receipt_validation_results && selectedTxn.receipt_validation_results.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-sm text-muted-foreground uppercase">Validation Checks</h3>
                    <div className="space-y-2">
                      {selectedTxn.receipt_validation_results.map((result: any, idx: number) => (
                        <div key={idx} className={cn(
                          "flex items-start gap-3 p-3 rounded-lg border",
                          result.pass_fail === 'pass' ? 'bg-success/5 border-success/20' :
                          result.pass_fail === 'warn' ? 'bg-warning/5 border-warning/20' :
                          'bg-destructive/5 border-destructive/20'
                        )}>
                          {result.pass_fail === 'pass' ? (
                            <CheckCircle2 className="h-4 w-4 text-success mt-0.5" />
                          ) : result.pass_fail === 'warn' ? (
                            <AlertTriangle className="h-4 w-4 text-warning mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-destructive mt-0.5" />
                          )}
                          <div>
                            <div className="font-medium text-sm">{result.rule_name}</div>
                            <div className="text-xs text-muted-foreground">{result.explanation}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Audit Findings */}
                {selectedTxn.audit_findings && selectedTxn.audit_findings.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-sm text-muted-foreground uppercase">Audit Findings</h3>
                    <div className="space-y-2">
                      {selectedTxn.audit_findings.map((finding: any, idx: number) => (
                        <div key={idx} className="p-3 rounded-lg border border-destructive/20 bg-destructive/5">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="denied" className="text-xs">{finding.severity}</Badge>
                            <span className="font-medium text-sm">{finding.type.replace(/_/g, ' ')}</span>
                          </div>
                          <p className="text-sm text-muted-foreground">{finding.description}</p>
                          {finding.recommendation && (
                            <p className="text-sm mt-2 text-destructive">{finding.recommendation}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Review Notes */}
                {selectedTxn.review_notes && (
                  <div className="space-y-2">
                    <h3 className="font-semibold text-sm text-muted-foreground uppercase">Review Notes</h3>
                    <div className="p-3 bg-muted/30 rounded-lg text-sm">
                      {selectedTxn.review_notes}
                    </div>
                  </div>
                )}

                {/* Auditor Review Panel */}
                <TransactionReviewPanel
                  transactionId={selectedTxn.id}
                  applicationId={selectedTxn.application_id}
                  currentStatus={selectedTxn.status}
                  aiRecommendation={
                    selectedTxn.receipt_confidence && selectedTxn.receipt_confidence >= 90 ? 'approve' :
                    selectedTxn.receipt_confidence && selectedTxn.receipt_confidence < 70 ? 'reject' :
                    'needs_review'
                  }
                  receiptConfidence={selectedTxn.receipt_confidence}
                  onDecisionMade={() => {
                    setReceiptDialogOpen(false);
                    fetchTransactions();
                  }}
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
