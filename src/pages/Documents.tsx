import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  DialogTrigger,
} from '@/components/ui/dialog';
import { 
  Search, 
  Filter, 
  FileText, 
  Eye, 
  Upload,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  Sparkles,
  RefreshCw,
  Database,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { DocumentUpload } from '@/components/document-review/DocumentUpload';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface Document {
  id: string;
  file_name: string;
  file_path: string;
  application_id: string | null;
  doc_type: string | null;
  doc_type_confidence: number | null;
  overall_confidence: number | null;
  review_priority: string | null;
  quality_flags: string[] | null;
  validation_results: any[] | null;
  status: string;
  intake_channel: string;
  intake_timestamp: string;
  processing_status: string | null;
}

const documentTypeLabels: Record<string, string> = {
  utility_bill: 'Utility Bill',
  lease_mortgage: 'Lease/Mortgage',
  drivers_license: "Driver's License",
  state_id: 'State ID',
  voter_registration: 'Voter Registration',
  government_letter: 'Govt Letter',
  affidavit: 'Affidavit',
  irs_transcript: 'IRS Transcript',
  w2: 'W-2',
  pay_stub: 'Pay Stub',
  iep_504: 'IEP/504',
  birth_certificate: 'Birth Cert',
  naturalization_cert: 'Naturalization',
  consular_report: 'Consular Report',
  us_passport: 'US Passport',
  permanent_resident_card: 'Green Card',
  immigration_order: 'Immigration Order',
  dhs_documentation: 'DHS Doc',
  other: 'Other',
};

const statusConfig = {
  pending_classification: { label: 'Pending Classification', icon: Clock, variant: 'secondary' as const },
  pending_review: { label: 'Pending Review', icon: Clock, variant: 'pending' as const },
  accepted: { label: 'Accepted', icon: CheckCircle2, variant: 'approved' as const },
  rejected: { label: 'Rejected', icon: XCircle, variant: 'denied' as const },
  needs_more_info: { label: 'Needs Info', icon: AlertTriangle, variant: 'pending' as const },
};

const priorityConfig = {
  high: { label: 'High Priority', className: 'bg-destructive/10 text-destructive border-destructive/20' },
  medium: { label: 'Medium', className: 'bg-warning/10 text-warning border-warning/20' },
  low: { label: 'Low', className: 'bg-success/10 text-success border-success/20' },
};

export default function Documents() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const appFilter = searchParams.get('app');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('documents')
        .select('*');
      
      if (appFilter) {
        query = query.eq('application_id', appFilter);
      }
      
      const { data, error } = await query
        .order('review_priority', { ascending: true })
        .order('overall_confidence', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      // Type-safe mapping
      const typedDocs: Document[] = (data || []).map(doc => ({
        id: doc.id,
        file_name: doc.file_name,
        file_path: doc.file_path,
        application_id: doc.application_id,
        doc_type: doc.doc_type,
        doc_type_confidence: doc.doc_type_confidence,
        overall_confidence: doc.overall_confidence,
        review_priority: doc.review_priority,
        quality_flags: doc.quality_flags as string[] | null,
        validation_results: doc.validation_results as any[] | null,
        status: doc.status,
        intake_channel: doc.intake_channel,
        intake_timestamp: doc.intake_timestamp,
        processing_status: doc.processing_status,
      }));
      setDocuments(typedDocs);
    } catch (error) {
      console.error('Error fetching documents:', error);
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [appFilter]);

  const filteredDocs = documents.filter(doc => {
    const matchesSearch = 
      doc.file_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (doc.application_id || '').toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
    const matchesType = typeFilter === 'all' || doc.doc_type === typeFilter;
    const matchesPriority = priorityFilter === 'all' || doc.review_priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesType && matchesPriority;
  });

  const statusCounts = {
    pending_review: documents.filter(d => d.status === 'pending_review').length,
    accepted: documents.filter(d => d.status === 'accepted').length,
    rejected: documents.filter(d => d.status === 'rejected').length,
    needs_more_info: documents.filter(d => d.status === 'needs_more_info').length,
  };

  const handleSeedDemoData = async () => {
    try {
      toast.info('Seeding demo documents...');
      const { data, error } = await supabase.functions.invoke('seed-test-documents', {
        method: 'POST',
      });
      if (error) throw error;
      toast.success(data.message);
      fetchDocuments();
    } catch (error) {
      console.error('Seed error:', error);
      toast.error('Failed to seed demo data');
    }
  };

  const handleUploadComplete = () => {
    fetchDocuments();
    setUploadDialogOpen(false);
    toast.success('Document uploaded and processed');
  };

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Document Queue</h1>
          <p className="text-sm text-muted-foreground mt-1">
            AI-powered document review and classification
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleSeedDemoData}>
            <Database className="h-4 w-4 mr-2" />
            Seed Demo Data
          </Button>
          <Button variant="outline" onClick={fetchDocuments}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Upload className="h-4 w-4 mr-2" />
                Upload Documents
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Upload Documents</DialogTitle>
              </DialogHeader>
              <DocumentUpload onUploadComplete={handleUploadComplete} />
            </DialogContent>
          </Dialog>
          <Button onClick={() => navigate('/document-review')}>
            <Sparkles className="h-4 w-4 mr-2" />
            Start Review
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-4 gap-4">
        {Object.entries(statusConfig).filter(([key]) => key !== 'pending_classification').map(([status, config]) => {
          const count = statusCounts[status as keyof typeof statusCounts] || 0;
          const Icon = config.icon;
          return (
            <div
              key={status}
              className={cn(
                'gov-card p-4 cursor-pointer hover:shadow-gov-md transition-shadow',
                statusFilter === status && 'ring-2 ring-primary'
              )}
              onClick={() => setStatusFilter(status === statusFilter ? 'all' : status)}
            >
              <div className="flex items-center justify-between">
                <Icon className="h-5 w-5 text-muted-foreground" />
                <Badge variant={config.variant}>{count}</Badge>
              </div>
              <div className="mt-2 text-sm font-medium">{config.label}</div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4 p-4 gov-card">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by filename or application ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {Object.entries(statusConfig).map(([value, config]) => (
              <SelectItem key={value} value={value}>{config.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Document Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {Object.entries(documentTypeLabels).map(([value, label]) => (
              <SelectItem key={value} value={value}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="high">High Priority</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Document Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 gov-card">
          <FileText className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">No Documents Found</h3>
          <p className="text-sm text-muted-foreground mb-4">
            {documents.length === 0 ? 'Upload documents to get started' : 'Try adjusting your filters'}
          </p>
          <Button onClick={() => setUploadDialogOpen(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Upload Documents
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocs.map((doc) => {
            const status = statusConfig[doc.status as keyof typeof statusConfig] || statusConfig.pending_review;
            const StatusIcon = status.icon;
            const priority = doc.review_priority ? priorityConfig[doc.review_priority as keyof typeof priorityConfig] : null;
            const hasFlags = doc.quality_flags && doc.quality_flags.length > 0;
            const hasValidationFails = doc.validation_results?.some((r: any) => r.pass_fail === 'fail');
            const isSynthetic = doc.file_name.startsWith('SYNTHETIC_');

            return (
              <div
                key={doc.id}
                className="queue-item group"
                onClick={() => navigate(`/document-review?id=${doc.id}`)}
              >
                {/* Synthetic Badge */}
                {isSynthetic && (
                  <div className="absolute -top-2 -right-2">
                    <Badge variant="gold" className="text-[9px]">DEMO</Badge>
                  </div>
                )}

                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted relative">
                      <FileText className="h-5 w-5 text-muted-foreground" />
                      {doc.processing_status === 'processing' && (
                        <div className="absolute inset-0 flex items-center justify-center bg-background/80 rounded-lg">
                          <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="font-medium text-sm truncate max-w-[180px]">
                        {doc.file_name.replace('SYNTHETIC_', '')}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {doc.application_id ? doc.application_id.slice(0, 8) + '...' : 'Unassigned'}
                      </div>
                    </div>
                  </div>
                  <Badge variant={status.variant} className="shrink-0">
                    <StatusIcon className="h-3 w-3 mr-1" />
                    {status.label.split(' ')[0]}
                  </Badge>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Type</span>
                    <Badge variant="docType" className="text-xs">
                      {doc.doc_type ? documentTypeLabels[doc.doc_type] || doc.doc_type : 'Unclassified'}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Source</span>
                    <span className="capitalize">{doc.intake_channel?.replace('_', ' ')}</span>
                  </div>
                  {doc.overall_confidence !== null && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Confidence</span>
                      <Badge 
                        variant={doc.overall_confidence >= 90 ? 'confidenceHigh' : doc.overall_confidence >= 70 ? 'confidenceMedium' : 'confidenceLow'}
                        className="text-xs"
                      >
                        {doc.overall_confidence}%
                      </Badge>
                    </div>
                  )}
                  {priority && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Priority</span>
                      <Badge className={cn("text-xs", priority.className)}>
                        {priority.label}
                      </Badge>
                    </div>
                  )}
                </div>

                {/* Alerts */}
                {(hasFlags || hasValidationFails) && (
                  <div className="mt-3 space-y-2">
                    {hasValidationFails && (
                      <div className="p-2 bg-destructive/5 rounded border border-destructive/20 flex items-center gap-2">
                        <XCircle className="h-4 w-4 text-destructive" />
                        <span className="text-xs text-destructive">Validation failed</span>
                      </div>
                    )}
                    {hasFlags && !hasValidationFails && (
                      <div className="p-2 bg-warning/5 rounded border border-warning/20 flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-warning" />
                        <span className="text-xs text-warning">
                          {doc.quality_flags!.length} quality issue{doc.quality_flags!.length > 1 ? 's' : ''}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button variant="outline" size="sm" className="flex-1">
                    <Eye className="h-4 w-4 mr-1" />
                    Review
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
