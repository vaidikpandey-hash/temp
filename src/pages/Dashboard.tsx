import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, 
  FolderSearch, 
  CreditCard, 
  Building2,
  TrendingDown,
  CheckCircle2,
  XCircle,
  Sparkles,
  Loader2,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { MetricTile } from '@/components/dashboard/MetricTile';
import { RecentActivity } from '@/components/dashboard/RecentActivity';
import { StatusChart } from '@/components/dashboard/StatusChart';
import { TrendChart } from '@/components/dashboard/TrendChart';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getDashboardMetrics } from '@/services/applicationWorkflowService';

interface DashboardMetrics {
  applicationsPendingReview: number;
  applicationsUnderReview: number;
  applicationsApproved: number;
  applicationsDenied: number;
  applicationsNeedsInfo: number;
  documentsPendingReview: number;
  documentsAccepted: number;
  documentsRejected: number;
  transactionsPending: number;
  transactionsApproved: number;
  transactionsDenied: number;
  transactionsUnderReview: number;
  providersPendingReview: number;
  denialRate: number;
  totalApplications: number;
  totalDocuments: number;
  totalTransactions: number;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const fetchMetrics = async () => {
    setLoading(true);
    const data = await getDashboardMetrics();
    setMetrics(data);
    setLastUpdated(new Date());
    setLoading(false);
  };

  useEffect(() => {
    fetchMetrics();
    // Refresh every 30 seconds
    const interval = setInterval(fetchMetrics, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading && !metrics) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const m = metrics || {
    applicationsPendingReview: 0,
    applicationsUnderReview: 0,
    applicationsApproved: 0,
    applicationsDenied: 0,
    applicationsNeedsInfo: 0,
    documentsPendingReview: 0,
    documentsAccepted: 0,
    documentsRejected: 0,
    transactionsPending: 0,
    transactionsApproved: 0,
    transactionsDenied: 0,
    transactionsUnderReview: 0,
    providersPendingReview: 0,
    denialRate: 0,
    totalApplications: 0,
    totalDocuments: 0,
    totalTransactions: 0,
  };

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            SB2 Compliance Audit Overview • Last updated: {lastUpdated.toLocaleTimeString()}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={fetchMetrics} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Badge variant="gold" className="flex items-center gap-1">
            <Sparkles className="h-3 w-3" />
            AI-Powered Review Active
          </Badge>
        </div>
      </div>

      {/* Application Status Summary */}
      <div className="gov-card p-4">
        <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
          <FileText className="h-4 w-4" />
          Application Audit Status
        </h3>
        <div className="grid grid-cols-5 gap-4">
          <div className="text-center p-3 bg-muted/30 rounded-lg">
            <div className="text-2xl font-bold text-foreground">{m.applicationsPendingReview}</div>
            <div className="text-xs text-muted-foreground">Pending Review</div>
          </div>
          <div className="text-center p-3 bg-info/10 rounded-lg border border-info/20">
            <div className="text-2xl font-bold text-info">{m.applicationsUnderReview}</div>
            <div className="text-xs text-muted-foreground">Under Review</div>
          </div>
          <div className="text-center p-3 bg-success/10 rounded-lg border border-success/20">
            <div className="text-2xl font-bold text-success">{m.applicationsApproved}</div>
            <div className="text-xs text-muted-foreground">Audit Passed</div>
          </div>
          <div className="text-center p-3 bg-destructive/10 rounded-lg border border-destructive/20">
            <div className="text-2xl font-bold text-destructive">{m.applicationsDenied}</div>
            <div className="text-xs text-muted-foreground">Audit Failed</div>
          </div>
          <div className="text-center p-3 bg-warning/10 rounded-lg border border-warning/20">
            <div className="text-2xl font-bold text-warning">{m.applicationsNeedsInfo}</div>
            <div className="text-xs text-muted-foreground">Needs Info</div>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile
          label="Applications Pending Review"
          value={m.applicationsPendingReview + m.applicationsUnderReview}
          icon={FileText}
          variant="warning"
          onClick={() => navigate('/applications')}
        />
        <MetricTile
          label="Documents for AI Review"
          value={m.documentsPendingReview}
          icon={FolderSearch}
          variant="info"
          onClick={() => navigate('/documents')}
        />
        <MetricTile
          label="Transactions Pending"
          value={m.transactionsPending}
          icon={CreditCard}
          variant="default"
          onClick={() => navigate('/transactions')}
        />
        <MetricTile
          label="Provider Evidence Pending"
          value={m.providersPendingReview}
          icon={Building2}
          variant="default"
          onClick={() => navigate('/providers')}
        />
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile
          label="Denial Rate"
          value={`${m.denialRate}%`}
          icon={TrendingDown}
          variant={m.denialRate > 20 ? 'danger' : 'success'}
        />
        <MetricTile
          label="Documents Accepted"
          value={m.documentsAccepted}
          icon={CheckCircle2}
          variant="success"
        />
        <MetricTile
          label="Documents Rejected"
          value={m.documentsRejected}
          icon={XCircle}
          variant="danger"
        />
        <MetricTile
          label="Transactions Under Review"
          value={m.transactionsUnderReview}
          icon={AlertTriangle}
          variant="warning"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <StatusChart />
        <TrendChart />
      </div>

      {/* Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="gov-card p-5">
            <h3 className="font-semibold text-foreground mb-4">AI Processing Pipeline Status</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 bg-success/5 rounded-lg border border-success/20">
                <div className="text-2xl font-bold text-success">{m.documentsAccepted}</div>
                <div className="text-sm text-muted-foreground">Documents Accepted</div>
              </div>
              <div className="p-4 bg-info/5 rounded-lg border border-info/20">
                <div className="text-2xl font-bold text-info">{m.transactionsApproved}</div>
                <div className="text-sm text-muted-foreground">Transactions Approved</div>
              </div>
              <div className="p-4 bg-warning/5 rounded-lg border border-warning/20">
                <div className="text-2xl font-bold text-warning">{m.documentsRejected + m.transactionsDenied}</div>
                <div className="text-sm text-muted-foreground">Items Rejected</div>
              </div>
            </div>
          </div>
        </div>
        <RecentActivity />
      </div>
    </div>
  );
}
