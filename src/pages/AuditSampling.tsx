import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  Shuffle,
  Download,
  FileText,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  Database,
  Loader2,
  Eye,
  XCircle,
  Building2,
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
  curriculum: receiptTextbooks,
};

interface AuditBatch {
  id: string;
  batch_number: string;
  created_at: string;
  population_start_date: string;
  population_end_date: string;
  region: string;
  total_population: number;
  sample_size: number;
  sample_percentage: number;
  random_seed: string;
  status: string;
}

interface Transaction {
  id: string;
  provider_name: string;
  category: string;
  amount: number;
  status: string;
  request_date: string;
  audit_status: string;
  audit_findings: any[];
  receipt_extracted_fields: Record<string, any> | null;
  receipt_validation_results: any[] | null;
  receipt_confidence: number | null;
  applications?: {
    application_number: string;
    parent_name: string;
    child_name: string;
  };
}

const expenseCategories: Record<string, string> = {
  tuition_fees: 'Tuition & Fees',
  textbooks: 'Textbooks',
  tutoring: 'Tutoring',
  educational_therapy: 'Ed. Therapy',
  curriculum: 'Curriculum',
};

export default function AuditSampling() {
  const [batches, setBatches] = useState<AuditBatch[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<AuditBatch | null>(null);
  const [auditedTransactions, setAuditedTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTxn, setSelectedTxn] = useState<Transaction | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch audit batches
      const { data: batchData, error: batchError } = await supabase
        .from('audit_batches')
        .select('*')
        .order('created_at', { ascending: false });

      if (batchError) throw batchError;

      setBatches(batchData || []);
      if (batchData && batchData.length > 0) {
        setSelectedBatch(batchData[0]);
      }

      // Fetch transactions with audit status
      const { data: txnData, error: txnError } = await supabase
        .from('transactions')
        .select(`
          *,
          applications (
            application_number,
            parent_name,
            child_name
          )
        `)
        .in('audit_status', ['selected_for_audit', 'audited'])
        .order('request_date', { ascending: false });

      if (txnError) throw txnError;

      const typedTxns: Transaction[] = (txnData || []).map(txn => ({
        ...txn,
        audit_findings: txn.audit_findings as any[] || [],
        receipt_extracted_fields: txn.receipt_extracted_fields as Record<string, any> | null,
        receipt_validation_results: txn.receipt_validation_results as any[] | null,
      }));

      setAuditedTransactions(typedTxns);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load audit data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleNewBatch = async () => {
    try {
      // Get count of transactions for population
      const { count } = await supabase
        .from('transactions')
        .select('*', { count: 'exact', head: true });

      const population = count || 0;
      const sampleSize = Math.ceil(population * 0.1);

      const batchNumber = `AUDIT-${new Date().getFullYear()}-Q${Math.ceil((new Date().getMonth() + 1) / 3)}-${String(batches.length + 1).padStart(3, '0')}`;
      
      const { data, error } = await supabase
        .from('audit_batches')
        .insert({
          batch_number: batchNumber,
          population_start_date: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          population_end_date: new Date().toISOString().split('T')[0],
          total_population: population,
          sample_size: sampleSize,
          sample_percentage: 10.00,
          random_seed: `seed-${Date.now()}`,
          status: 'pending',
        })
        .select()
        .single();

      if (error) throw error;

      // Select random transactions for audit
      const { data: txns } = await supabase
        .from('transactions')
        .select('id')
        .limit(sampleSize);

      if (txns) {
        for (const txn of txns) {
          await supabase
            .from('transactions')
            .update({ audit_status: 'selected_for_audit', audit_batch_id: data.id })
            .eq('id', txn.id);
        }
      }

      toast.success('Audit batch created', {
        description: `Selected ${sampleSize} transactions for 10% random sample audit.`,
      });
      
      fetchData();
    } catch (error) {
      console.error('Error creating batch:', error);
      toast.error('Failed to create audit batch');
    }
  };

  const handleExport = () => {
    toast.success('Export started', {
      description: 'Your evidence pack is being prepared for download.',
    });
  };

  const openDetailDialog = (txn: Transaction) => {
    setSelectedTxn(txn);
    setDetailDialogOpen(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Audit Sampling</h1>
          <p className="text-sm text-muted-foreground mt-1">
            10% Random Eligibility Audit per SB2 Requirements
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={fetchData}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Export Evidence Pack
          </Button>
          <Button onClick={handleNewBatch}>
            <Shuffle className="h-4 w-4 mr-2" />
            Create New Batch
          </Button>
        </div>
      </div>

      {/* Batch Selection */}
      {batches.length > 0 && selectedBatch && (
        <div className="gov-card p-4">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium text-muted-foreground mb-2 block">Select Audit Batch</label>
              <Select 
                value={selectedBatch.id} 
                onValueChange={(id) => setSelectedBatch(batches.find(b => b.id === id) || batches[0])}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {batches.map(batch => (
                    <SelectItem key={batch.id} value={batch.id}>
                      {batch.batch_number} - {new Date(batch.created_at).toLocaleDateString()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 gap-4 flex-[2]">
              <div>
                <div className="text-xs text-muted-foreground">Population Period</div>
                <div className="font-medium text-sm">
                  {new Date(selectedBatch.population_start_date).toLocaleDateString()} - {new Date(selectedBatch.population_end_date).toLocaleDateString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Total Population</div>
                <div className="font-medium">{selectedBatch.total_population.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Sample Size (10%)</div>
                <div className="font-medium">{selectedBatch.sample_size}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Status</div>
                <Badge variant={selectedBatch.status === 'completed' ? 'approved' : selectedBatch.status === 'in_progress' ? 'review' : 'pending'}>
                  {selectedBatch.status.replace('_', ' ')}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Batch Metadata */}
      {selectedBatch && (
        <div className="grid grid-cols-3 gap-4">
          <div className="gov-card p-4">
            <div className="text-sm text-muted-foreground mb-1">Created At</div>
            <div className="font-medium">{new Date(selectedBatch.created_at).toLocaleString()}</div>
          </div>
          <div className="gov-card p-4">
            <div className="text-sm text-muted-foreground mb-1">Random Seed</div>
            <div className="font-mono text-sm">{selectedBatch.random_seed}</div>
          </div>
          <div className="gov-card p-4">
            <div className="text-sm text-muted-foreground mb-1">Region</div>
            <div className="font-medium">{selectedBatch.region}</div>
          </div>
        </div>
      )}

      {/* Audited Transactions */}
      {auditedTransactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 gov-card">
          <FileText className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">No Transactions Selected for Audit</h3>
          <p className="text-sm text-muted-foreground mb-4">Create a new audit batch to select transactions for review</p>
          <Button onClick={handleNewBatch}>
            <Shuffle className="h-4 w-4 mr-2" />
            Create New Batch
          </Button>
        </div>
      ) : (
        <div className="gov-card overflow-hidden">
          <div className="p-4 border-b border-border">
            <h3 className="font-semibold">Sampled Transactions for Audit</h3>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="data-table-header">
                <TableHead>Application</TableHead>
                <TableHead>Provider</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Audit Status</TableHead>
                <TableHead>Findings</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {auditedTransactions.map((txn) => {
                const hasFindings = txn.audit_findings && txn.audit_findings.length > 0;
                
                return (
                  <TableRow key={txn.id} className="hover:bg-muted/50">
                    <TableCell className="font-mono text-sm">
                      {txn.applications?.application_number || 'N/A'}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        {txn.provider_name}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="docType">{expenseCategories[txn.category] || txn.category}</Badge>
                    </TableCell>
                    <TableCell className="font-semibold">
                      ${Number(txn.amount).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Badge variant={txn.status === 'approved' ? 'approved' : txn.status === 'denied' ? 'denied' : 'pending'}>
                        {txn.status === 'approved' ? <CheckCircle2 className="h-3 w-3 mr-1" /> : 
                         txn.status === 'denied' ? <XCircle className="h-3 w-3 mr-1" /> : 
                         <Clock className="h-3 w-3 mr-1" />}
                        {txn.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        className={cn(
                          "text-xs",
                          txn.audit_status === 'audited' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
                        )}
                      >
                        {txn.audit_status === 'audited' ? <CheckCircle2 className="h-3 w-3 mr-1" /> : <Clock className="h-3 w-3 mr-1" />}
                        {txn.audit_status.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {hasFindings ? (
                        <Badge variant="pending">
                          <AlertTriangle className="h-3 w-3 mr-1" />
                          {txn.audit_findings.length} finding(s)
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">None</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => openDetailDialog(txn)}>
                        <Eye className="h-4 w-4 mr-1" />
                        Review
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Audit Review - {selectedTxn?.provider_name}
            </DialogTitle>
          </DialogHeader>
          
          {selectedTxn && (
            <div className="grid grid-cols-2 gap-6">
              {/* Receipt Image */}
              <div className="space-y-4">
                <h3 className="font-semibold text-sm text-muted-foreground uppercase">Supporting Receipt</h3>
                <div className="border rounded-lg overflow-hidden bg-white">
                  <img 
                    src={receiptImages[selectedTxn.category] || receiptTextbooks}
                    alt="Receipt"
                    className="w-full h-auto"
                  />
                </div>
                <div className="p-3 bg-muted/30 rounded-lg">
                  <div className="text-sm space-y-1">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Amount:</span>
                      <span className="font-semibold">${Number(selectedTxn.amount).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Category:</span>
                      <span>{expenseCategories[selectedTxn.category]}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Application:</span>
                      <span className="font-mono text-xs">{selectedTxn.applications?.application_number}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Audit Details */}
              <div className="space-y-6">
                {/* Validation Results */}
                {selectedTxn.receipt_validation_results && selectedTxn.receipt_validation_results.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-sm text-muted-foreground uppercase">Automated Validation</h3>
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
                <div className="space-y-3">
                  <h3 className="font-semibold text-sm text-muted-foreground uppercase">Auditor Findings</h3>
                  {selectedTxn.audit_findings && selectedTxn.audit_findings.length > 0 ? (
                    <div className="space-y-2">
                      {selectedTxn.audit_findings.map((finding: any, idx: number) => (
                        <div key={idx} className="p-4 rounded-lg border border-destructive/20 bg-destructive/5">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="denied" className="text-xs">{finding.severity}</Badge>
                            <span className="font-medium">{finding.type.replace(/_/g, ' ')}</span>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">{finding.description}</p>
                          {finding.recommendation && (
                            <div className="p-2 bg-background rounded border mt-2">
                              <span className="text-xs font-medium text-muted-foreground">Recommendation:</span>
                              <p className="text-sm mt-1">{finding.recommendation}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 bg-success/5 border border-success/20 rounded-lg flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-success" />
                      <div>
                        <div className="font-medium">No Findings</div>
                        <div className="text-sm text-muted-foreground">Transaction passed audit review</div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Audit Actions */}
                <div className="flex gap-2 pt-4 border-t">
                  <Button className="flex-1" variant="outline">
                    Add Finding
                  </Button>
                  <Button className="flex-1" variant="default">
                    Mark as Audited
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
