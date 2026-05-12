import { useState, useEffect } from 'react';
import { 
  BarChart3, 
  FileText, 
  Download, 
  TrendingUp, 
  TrendingDown,
  Users,
  DollarSign,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Building2,
  Calendar,
  Filter,
  RefreshCw,
  Shield,
  Target,
  ChevronRight,
  FileCheck,
  Scale,
  Gavel,
  Eye,
  BookOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from 'recharts';

interface DashboardStats {
  totalApplications: number;
  approvedApplications: number;
  deniedApplications: number;
  pendingApplications: number;
  underReviewApplications: number;
  needsInfoApplications: number;
  totalDocuments: number;
  reviewedDocuments: number;
  pendingDocuments: number;
  acceptedDocuments: number;
  rejectedDocuments: number;
  totalTransactions: number;
  approvedTransactions: number;
  pendingTransactions: number;
  deniedTransactions: number;
  totalTransactionAmount: number;
  approvedTransactionAmount: number;
  auditedTransactions: number;
  totalProviders: number;
  activeProviders: number;
  suspendedProviders: number;
}

interface Finding {
  id: string;
  severity: 'priority' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  requirement: string;
  affectedCount: number;
  status: 'open' | 'in_progress' | 'resolved';
}

const COLORS = {
  success: 'hsl(var(--success))',
  warning: 'hsl(var(--warning))',
  destructive: 'hsl(var(--destructive))',
  primary: 'hsl(var(--primary))',
  muted: 'hsl(var(--muted-foreground))',
};

const PIE_COLORS = ['#10b981', '#f59e0b', '#ef4444', '#6366f1', '#8b5cf6'];

const severityConfig = {
  priority: { label: 'Priority', color: 'bg-purple-600 text-white', textColor: 'text-purple-600' },
  high: { label: 'High', color: 'bg-destructive text-destructive-foreground', textColor: 'text-destructive' },
  medium: { label: 'Medium', color: 'bg-warning text-warning-foreground', textColor: 'text-warning' },
  low: { label: 'Low', color: 'bg-amber-400 text-amber-900', textColor: 'text-amber-600' },
};

export default function Reports() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30');
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [regionData, setRegionData] = useState<any[]>([]);
  const [providerData, setProviderData] = useState<any[]>([]);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [trendData, setTrendData] = useState<any[]>([]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      // Fetch applications
      const { data: applications } = await supabase.from('applications').select('status, region, created_at');
      
      // Fetch documents
      const { data: documents } = await supabase.from('documents').select('status, doc_type, overall_confidence');
      
      // Fetch transactions
      const { data: transactions } = await supabase.from('transactions').select('status, amount, category, audit_status, reason_code, receipt_confidence');
      
      // Fetch providers
      const { data: providers } = await supabase.from('providers').select('status, total_amount, type');

      const appStats = {
        total: applications?.length || 0,
        approved: applications?.filter(a => a.status === 'approved').length || 0,
        denied: applications?.filter(a => a.status === 'denied').length || 0,
        pending: applications?.filter(a => a.status === 'pending_review').length || 0,
        underReview: applications?.filter(a => a.status === 'in_review' || a.status === 'under_review').length || 0,
        needsInfo: applications?.filter(a => a.status === 'needs_info').length || 0,
      };

      const docStats = {
        total: documents?.length || 0,
        reviewed: documents?.filter(d => d.status === 'accepted' || d.status === 'rejected').length || 0,
        pending: documents?.filter(d => d.status === 'pending_review').length || 0,
        accepted: documents?.filter(d => d.status === 'accepted').length || 0,
        rejected: documents?.filter(d => d.status === 'rejected').length || 0,
      };

      const txStats = {
        total: transactions?.length || 0,
        approved: transactions?.filter(t => t.status === 'approved').length || 0,
        pending: transactions?.filter(t => t.status === 'pending' || t.status === 'under_review').length || 0,
        denied: transactions?.filter(t => t.status === 'denied').length || 0,
        totalAmount: transactions?.reduce((sum, t) => sum + Number(t.amount || 0), 0) || 0,
        approvedAmount: transactions?.filter(t => t.status === 'approved').reduce((sum, t) => sum + Number(t.amount || 0), 0) || 0,
        audited: transactions?.filter(t => t.audit_status === 'audited').length || 0,
      };

      const providerStats = {
        total: providers?.length || 0,
        active: providers?.filter(p => p.status === 'active').length || 0,
        suspended: providers?.filter(p => p.status === 'suspended').length || 0,
      };

      // Category breakdown
      const categories: Record<string, number> = {};
      transactions?.forEach(t => {
        const cat = t.category || 'Other';
        categories[cat] = (categories[cat] || 0) + Number(t.amount || 0);
      });
      setCategoryData(Object.entries(categories).map(([name, value]) => ({ 
        name: formatCategoryName(name), 
        value,
        displayValue: `$${value.toLocaleString()}`
      })));

      // Provider type breakdown
      const providerTypes: Record<string, number> = {};
      providers?.forEach(p => {
        const type = p.type || 'Other';
        providerTypes[type] = (providerTypes[type] || 0) + 1;
      });
      setProviderData(Object.entries(providerTypes).map(([name, value]) => ({ 
        name: formatCategoryName(name), 
        value 
      })));

      // Region data from actual applications
      const regions: Record<string, { applications: number; approved: number }> = {};
      applications?.forEach(app => {
        const region = app.region || 'Unassigned';
        if (!regions[region]) {
          regions[region] = { applications: 0, approved: 0 };
        }
        regions[region].applications++;
        if (app.status === 'approved') {
          regions[region].approved++;
        }
      });
      setRegionData(Object.entries(regions).map(([name, data]) => ({ 
        name, 
        applications: data.applications,
        approved: data.approved,
        rate: data.applications > 0 ? Math.round((data.approved / data.applications) * 100) : 0
      })));

      // Generate mock findings based on actual data patterns
      const mockFindings: Finding[] = [];
      
      // Low confidence documents finding
      const lowConfidenceDocs = documents?.filter(d => d.overall_confidence && d.overall_confidence < 70).length || 0;
      if (lowConfidenceDocs > 0) {
        mockFindings.push({
          id: 'F001',
          severity: 'medium',
          title: 'Low Confidence Document Extractions',
          description: `${lowConfidenceDocs} documents have extraction confidence below 70%, requiring additional manual review.`,
          requirement: 'SB2 Section 29.355 - Document Verification',
          affectedCount: lowConfidenceDocs,
          status: 'open',
        });
      }

      // Pending transactions finding
      if (txStats.pending > txStats.total * 0.3) {
        mockFindings.push({
          id: 'F002',
          severity: 'high',
          title: 'Transaction Review Backlog',
          description: `${txStats.pending} transactions (${Math.round((txStats.pending / txStats.total) * 100)}%) are pending review, exceeding the 30% threshold.`,
          requirement: 'SB2 Section 29.360 - Timely Processing',
          affectedCount: txStats.pending,
          status: 'in_progress',
        });
      }

      // Suspended providers finding
      if (providerStats.suspended > 0) {
        mockFindings.push({
          id: 'F003',
          severity: 'priority',
          title: 'Suspended Provider Transactions',
          description: `${providerStats.suspended} provider(s) currently suspended. Review for any pending transactions.`,
          requirement: 'SB2 Section 29.362 - Provider Compliance',
          affectedCount: providerStats.suspended,
          status: 'open',
        });
      }

      // Rejected documents finding
      if (docStats.rejected > 0) {
        mockFindings.push({
          id: 'F004',
          severity: 'low',
          title: 'Document Rejection Rate',
          description: `${docStats.rejected} documents rejected. Review rejection patterns for process improvement.`,
          requirement: 'SB2 Section 29.355 - Eligibility Documentation',
          affectedCount: docStats.rejected,
          status: 'resolved',
        });
      }

      setFindings(mockFindings);

      // Trend data (mock for demo)
      setTrendData([
        { week: 'Week 1', applications: 12, approved: 8, transactions: 45 },
        { week: 'Week 2', applications: 18, approved: 14, transactions: 62 },
        { week: 'Week 3', applications: 15, approved: 11, transactions: 51 },
        { week: 'Week 4', applications: 22, approved: 18, transactions: 78 },
      ]);

      setStats({
        totalApplications: appStats.total,
        approvedApplications: appStats.approved,
        deniedApplications: appStats.denied,
        pendingApplications: appStats.pending,
        underReviewApplications: appStats.underReview,
        needsInfoApplications: appStats.needsInfo,
        totalDocuments: docStats.total,
        reviewedDocuments: docStats.reviewed,
        pendingDocuments: docStats.pending,
        acceptedDocuments: docStats.accepted,
        rejectedDocuments: docStats.rejected,
        totalTransactions: txStats.total,
        approvedTransactions: txStats.approved,
        pendingTransactions: txStats.pending,
        deniedTransactions: txStats.denied,
        totalTransactionAmount: txStats.totalAmount,
        approvedTransactionAmount: txStats.approvedAmount,
        auditedTransactions: txStats.audited,
        totalProviders: providerStats.total,
        activeProviders: providerStats.active,
        suspendedProviders: providerStats.suspended,
      });
    } catch (error) {
      toast.error('Failed to fetch report data');
    }
    setLoading(false);
  };

  const formatCategoryName = (name: string) => {
    return name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  useEffect(() => {
    fetchStats();
  }, [dateRange]);

  const exportReport = (type: string) => {
    toast.success(`Generating ${type} report...`);
  };

  const getFindingCounts = () => {
    return {
      priority: findings.filter(f => f.severity === 'priority').length,
      high: findings.filter(f => f.severity === 'high').length,
      medium: findings.filter(f => f.severity === 'medium').length,
      low: findings.filter(f => f.severity === 'low').length,
    };
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center h-[60vh]">
        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const applicationStatusData = [
    { name: 'Approved', value: stats?.approvedApplications || 0 },
    { name: 'Pending Review', value: stats?.pendingApplications || 0 },
    { name: 'Under Review', value: stats?.underReviewApplications || 0 },
    { name: 'Needs Info', value: stats?.needsInfoApplications || 0 },
    { name: 'Denied', value: stats?.deniedApplications || 0 },
  ].filter(d => d.value > 0);

  const findingCounts = getFindingCounts();

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header - SAO Style */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Shield className="h-7 w-7 text-primary" />
            <h1 className="text-2xl font-bold text-foreground">Audit Report Dashboard</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Texas Education Savings Account (ESA) Program Compliance Report • SB2 Section 29.355
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-40">
              <Calendar className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
              <SelectItem value="365">Fiscal Year</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => fetchStats()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* SAO-Style Executive Summary */}
      <div className="gov-card p-6 border-l-4 border-l-primary">
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-primary" />
          Executive Summary
        </h2>
        <p className="text-muted-foreground leading-relaxed">
          The Education Assistance Office (EAO) has processed <span className="font-semibold text-foreground">{stats?.totalApplications || 0} applications</span> with 
          an approval rate of <span className="font-semibold text-success">{stats?.totalApplications ? Math.round((stats.approvedApplications / stats.totalApplications) * 100) : 0}%</span>. 
          Total transaction value of <span className="font-semibold text-foreground">${(stats?.totalTransactionAmount || 0).toLocaleString()}</span> has been reviewed, 
          with <span className="font-semibold text-success">${(stats?.approvedTransactionAmount || 0).toLocaleString()}</span> approved for disbursement. 
          {findings.length > 0 && (
            <span className="text-destructive font-medium"> {findings.filter(f => f.status !== 'resolved').length} open finding(s) require attention.</span>
          )}
        </p>
      </div>

      {/* Finding Ratings Summary - SAO Style */}
      <div className="gov-card p-5">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Target className="h-5 w-5 text-primary" />
          Report Ratings Summary
        </h3>
        <div className="grid grid-cols-4 gap-4">
          <div className={cn(
            "p-4 rounded-lg text-center border-2",
            findingCounts.priority > 0 ? "border-purple-600 bg-purple-50 dark:bg-purple-950/20" : "border-muted bg-muted/30"
          )}>
            <div className={cn("text-3xl font-bold", findingCounts.priority > 0 ? "text-purple-600" : "text-muted-foreground")}>
              {findingCounts.priority}
            </div>
            <div className="text-sm font-medium mt-1">Priority</div>
            <div className="text-xs text-muted-foreground">Immediate Action</div>
          </div>
          <div className={cn(
            "p-4 rounded-lg text-center border-2",
            findingCounts.high > 0 ? "border-destructive bg-destructive/5" : "border-muted bg-muted/30"
          )}>
            <div className={cn("text-3xl font-bold", findingCounts.high > 0 ? "text-destructive" : "text-muted-foreground")}>
              {findingCounts.high}
            </div>
            <div className="text-sm font-medium mt-1">High</div>
            <div className="text-xs text-muted-foreground">Significant Issue</div>
          </div>
          <div className={cn(
            "p-4 rounded-lg text-center border-2",
            findingCounts.medium > 0 ? "border-warning bg-warning/5" : "border-muted bg-muted/30"
          )}>
            <div className={cn("text-3xl font-bold", findingCounts.medium > 0 ? "text-warning" : "text-muted-foreground")}>
              {findingCounts.medium}
            </div>
            <div className="text-sm font-medium mt-1">Medium</div>
            <div className="text-xs text-muted-foreground">Control Weakness</div>
          </div>
          <div className={cn(
            "p-4 rounded-lg text-center border-2",
            findingCounts.low > 0 ? "border-amber-400 bg-amber-50 dark:bg-amber-950/20" : "border-muted bg-muted/30"
          )}>
            <div className={cn("text-3xl font-bold", findingCounts.low > 0 ? "text-amber-600" : "text-muted-foreground")}>
              {findingCounts.low}
            </div>
            <div className="text-sm font-medium mt-1">Low</div>
            <div className="text-xs text-muted-foreground">Minor Issue</div>
          </div>
        </div>
      </div>

      {/* Tabs for Different Report Views */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
          <TabsTrigger value="overview" className="gap-2">
            <BarChart3 className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="findings" className="gap-2">
            <AlertTriangle className="h-4 w-4" />
            Findings
          </TabsTrigger>
          <TabsTrigger value="compliance" className="gap-2">
            <Scale className="h-4 w-4" />
            Compliance
          </TabsTrigger>
          <TabsTrigger value="exports" className="gap-2">
            <Download className="h-4 w-4" />
            Export
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Key Metrics Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="gov-card p-4">
              <div className="flex items-center justify-between mb-2">
                <Users className="h-5 w-5 text-primary" />
                <Badge variant="secondary">{stats?.totalApplications || 0}</Badge>
              </div>
              <div className="text-2xl font-bold">{stats?.approvedApplications || 0}</div>
              <div className="text-sm text-muted-foreground">Approved Applications</div>
              <div className="mt-2 text-xs text-success flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                {stats?.totalApplications ? Math.round((stats.approvedApplications / stats.totalApplications) * 100) : 0}% approval rate
              </div>
            </div>

            <div className="gov-card p-4">
              <div className="flex items-center justify-between mb-2">
                <DollarSign className="h-5 w-5 text-success" />
                <Badge variant="approved">{stats?.totalTransactions || 0}</Badge>
              </div>
              <div className="text-2xl font-bold">${(stats?.approvedTransactionAmount || 0).toLocaleString()}</div>
              <div className="text-sm text-muted-foreground">Approved Disbursements</div>
              <div className="mt-2 text-xs text-muted-foreground">
                of ${(stats?.totalTransactionAmount || 0).toLocaleString()} total
              </div>
            </div>

            <div className="gov-card p-4">
              <div className="flex items-center justify-between mb-2">
                <FileText className="h-5 w-5 text-primary" />
                <Badge variant={stats?.pendingDocuments ? "pending" : "approved"}>{stats?.pendingDocuments || 0} pending</Badge>
              </div>
              <div className="text-2xl font-bold">{stats?.acceptedDocuments || 0}</div>
              <div className="text-sm text-muted-foreground">Documents Verified</div>
              <div className="mt-2 text-xs text-muted-foreground">
                {stats?.totalDocuments || 0} total processed
              </div>
            </div>

            <div className="gov-card p-4">
              <div className="flex items-center justify-between mb-2">
                <Building2 className="h-5 w-5 text-primary" />
                <Badge variant={stats?.suspendedProviders ? "denied" : "approved"}>
                  {stats?.suspendedProviders || 0} suspended
                </Badge>
              </div>
              <div className="text-2xl font-bold">{stats?.activeProviders || 0}</div>
              <div className="text-sm text-muted-foreground">Active Providers</div>
              <div className="mt-2 text-xs text-muted-foreground">
                {stats?.totalProviders || 0} total registered
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Application Status */}
            <div className="gov-card p-5">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                Application Status Distribution
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={applicationStatusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {applicationStatusData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Transaction by Category */}
            <div className="gov-card p-5">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-success" />
                Transaction Amount by Category
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="name" className="text-xs" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} />
                    <YAxis className="text-xs" tick={{ fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))', 
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }} 
                      formatter={(value: number) => [`$${value.toLocaleString()}`, 'Amount']}
                    />
                    <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Trend Chart */}
          <div className="gov-card p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Weekly Processing Trend
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="week" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }} 
                  />
                  <Legend />
                  <Area type="monotone" dataKey="applications" stackId="1" stroke="hsl(var(--primary))" fill="hsl(var(--primary)/0.3)" name="Applications" />
                  <Area type="monotone" dataKey="approved" stackId="2" stroke="hsl(var(--success))" fill="hsl(var(--success)/0.3)" name="Approved" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </TabsContent>

        {/* Findings Tab - SAO Style */}
        <TabsContent value="findings" className="space-y-6">
          <div className="gov-card p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Gavel className="h-5 w-5 text-primary" />
              Audit Findings Detail
            </h3>
            {findings.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-success" />
                <p className="font-medium">No Active Findings</p>
                <p className="text-sm">All compliance checks have passed.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {findings.map((finding) => (
                  <div 
                    key={finding.id}
                    className={cn(
                      "p-4 rounded-lg border-l-4",
                      finding.severity === 'priority' ? "border-l-purple-600 bg-purple-50 dark:bg-purple-950/20" :
                      finding.severity === 'high' ? "border-l-destructive bg-destructive/5" :
                      finding.severity === 'medium' ? "border-l-warning bg-warning/5" :
                      "border-l-amber-400 bg-amber-50 dark:bg-amber-950/20"
                    )}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <Badge className={severityConfig[finding.severity].color}>
                            {severityConfig[finding.severity].label}
                          </Badge>
                          <span className="font-semibold">{finding.title}</span>
                          <Badge variant="outline" className="text-xs">
                            {finding.status === 'open' ? 'Open' : finding.status === 'in_progress' ? 'In Progress' : 'Resolved'}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{finding.description}</p>
                        <div className="flex items-center gap-4 text-xs">
                          <span className="text-muted-foreground">
                            <strong>Requirement:</strong> {finding.requirement}
                          </span>
                          <span className="text-muted-foreground">
                            <strong>Affected:</strong> {finding.affectedCount} item(s)
                          </span>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        <Eye className="h-4 w-4 mr-1" />
                        Details
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Compliance Tab */}
        <TabsContent value="compliance" className="space-y-6">
          {/* Compliance Summary Table */}
          <div className="gov-card p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <FileCheck className="h-5 w-5 text-primary" />
              Compliance Summary by Category
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="text-left py-3 px-4 font-semibold">Compliance Area</th>
                    <th className="text-right py-3 px-4 font-semibold">Total</th>
                    <th className="text-right py-3 px-4 font-semibold">Compliant</th>
                    <th className="text-right py-3 px-4 font-semibold">Pending</th>
                    <th className="text-right py-3 px-4 font-semibold">Non-Compliant</th>
                    <th className="text-right py-3 px-4 font-semibold">Rate</th>
                    <th className="text-center py-3 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b hover:bg-muted/30">
                    <td className="py-3 px-4 font-medium">Eligibility Applications</td>
                    <td className="text-right py-3 px-4">{stats?.totalApplications || 0}</td>
                    <td className="text-right py-3 px-4 text-success">{stats?.approvedApplications || 0}</td>
                    <td className="text-right py-3 px-4 text-warning">{(stats?.pendingApplications || 0) + (stats?.underReviewApplications || 0)}</td>
                    <td className="text-right py-3 px-4 text-destructive">{stats?.deniedApplications || 0}</td>
                    <td className="text-right py-3 px-4">
                      {stats?.totalApplications ? Math.round((stats.approvedApplications / stats.totalApplications) * 100) : 0}%
                    </td>
                    <td className="text-center py-3 px-4">
                      <Badge variant={stats?.deniedApplications === 0 ? "approved" : "pending"}>
                        {stats?.deniedApplications === 0 ? 'Compliant' : 'Review'}
                      </Badge>
                    </td>
                  </tr>
                  <tr className="border-b hover:bg-muted/30">
                    <td className="py-3 px-4 font-medium">Document Verification</td>
                    <td className="text-right py-3 px-4">{stats?.totalDocuments || 0}</td>
                    <td className="text-right py-3 px-4 text-success">{stats?.acceptedDocuments || 0}</td>
                    <td className="text-right py-3 px-4 text-warning">{stats?.pendingDocuments || 0}</td>
                    <td className="text-right py-3 px-4 text-destructive">{stats?.rejectedDocuments || 0}</td>
                    <td className="text-right py-3 px-4">
                      {stats?.totalDocuments ? Math.round((stats.acceptedDocuments / stats.totalDocuments) * 100) : 0}%
                    </td>
                    <td className="text-center py-3 px-4">
                      <Badge variant={stats?.pendingDocuments === 0 ? "approved" : "pending"}>
                        {stats?.pendingDocuments === 0 ? 'Complete' : 'In Progress'}
                      </Badge>
                    </td>
                  </tr>
                  <tr className="border-b hover:bg-muted/30">
                    <td className="py-3 px-4 font-medium">Transaction Review</td>
                    <td className="text-right py-3 px-4">{stats?.totalTransactions || 0}</td>
                    <td className="text-right py-3 px-4 text-success">{stats?.approvedTransactions || 0}</td>
                    <td className="text-right py-3 px-4 text-warning">{stats?.pendingTransactions || 0}</td>
                    <td className="text-right py-3 px-4 text-destructive">{stats?.deniedTransactions || 0}</td>
                    <td className="text-right py-3 px-4">
                      {stats?.totalTransactions ? Math.round((stats.approvedTransactions / stats.totalTransactions) * 100) : 0}%
                    </td>
                    <td className="text-center py-3 px-4">
                      <Badge variant={stats?.deniedTransactions === 0 ? "approved" : "denied"}>
                        {stats?.deniedTransactions === 0 ? 'Compliant' : 'Exceptions'}
                      </Badge>
                    </td>
                  </tr>
                  <tr className="hover:bg-muted/30">
                    <td className="py-3 px-4 font-medium">Provider Compliance</td>
                    <td className="text-right py-3 px-4">{stats?.totalProviders || 0}</td>
                    <td className="text-right py-3 px-4 text-success">{stats?.activeProviders || 0}</td>
                    <td className="text-right py-3 px-4 text-muted-foreground">-</td>
                    <td className="text-right py-3 px-4 text-destructive">{stats?.suspendedProviders || 0}</td>
                    <td className="text-right py-3 px-4">
                      {stats?.totalProviders ? Math.round((stats.activeProviders / stats.totalProviders) * 100) : 0}%
                    </td>
                    <td className="text-center py-3 px-4">
                      <Badge variant={stats?.suspendedProviders === 0 ? "approved" : "denied"}>
                        {stats?.suspendedProviders === 0 ? 'Compliant' : 'Action Needed'}
                      </Badge>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Audit Coverage */}
          <div className="gov-card p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              Audit Coverage Metrics
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-muted/50 rounded-lg text-center">
                <div className="text-3xl font-bold text-success">{stats?.auditedTransactions || 0}</div>
                <div className="text-sm text-muted-foreground">Transactions Audited</div>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg text-center">
                <div className="text-3xl font-bold text-primary">
                  {stats?.totalTransactions ? Math.round((stats.auditedTransactions / stats.totalTransactions) * 100) : 0}%
                </div>
                <div className="text-sm text-muted-foreground">Audit Coverage</div>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg text-center">
                <div className="text-3xl font-bold text-warning">{stats?.pendingTransactions || 0}</div>
                <div className="text-sm text-muted-foreground">Pending Review</div>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg text-center">
                <div className="text-3xl font-bold text-destructive">{findings.filter(f => f.status !== 'resolved').length}</div>
                <div className="text-sm text-muted-foreground">Open Findings</div>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Export Tab */}
        <TabsContent value="exports" className="space-y-6">
          <div className="gov-card p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Download className="h-5 w-5 text-primary" />
              Generate Reports
            </h3>
            <p className="text-sm text-muted-foreground mb-6">
              Generate compliance reports following Texas State Auditor's Office (SAO) standards for submission to oversight authorities.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Button 
                variant="outline" 
                className="h-auto p-4 justify-start"
                onClick={() => exportReport('Executive Summary')}
              >
                <div className="flex items-start gap-3">
                  <FileText className="h-6 w-6 text-primary" />
                  <div className="text-left">
                    <div className="font-semibold">Executive Summary Report</div>
                    <div className="text-xs text-muted-foreground">High-level overview for leadership review</div>
                  </div>
                </div>
              </Button>
              <Button 
                variant="outline" 
                className="h-auto p-4 justify-start"
                onClick={() => exportReport('Detailed Audit Trail')}
              >
                <div className="flex items-start gap-3">
                  <FileCheck className="h-6 w-6 text-success" />
                  <div className="text-left">
                    <div className="font-semibold">Detailed Audit Trail</div>
                    <div className="text-xs text-muted-foreground">Complete audit log with timestamps</div>
                  </div>
                </div>
              </Button>
              <Button 
                variant="outline" 
                className="h-auto p-4 justify-start"
                onClick={() => exportReport('Transaction Detail')}
              >
                <div className="flex items-start gap-3">
                  <DollarSign className="h-6 w-6 text-warning" />
                  <div className="text-left">
                    <div className="font-semibold">Transaction Detail Report</div>
                    <div className="text-xs text-muted-foreground">All transactions with receipt verification</div>
                  </div>
                </div>
              </Button>
              <Button 
                variant="outline" 
                className="h-auto p-4 justify-start"
                onClick={() => exportReport('Provider Compliance')}
              >
                <div className="flex items-start gap-3">
                  <Building2 className="h-6 w-6 text-destructive" />
                  <div className="text-left">
                    <div className="font-semibold">Provider Compliance Report</div>
                    <div className="text-xs text-muted-foreground">Provider status and accreditation details</div>
                  </div>
                </div>
              </Button>
              <Button 
                variant="outline" 
                className="h-auto p-4 justify-start"
                onClick={() => exportReport('Findings Summary')}
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-6 w-6 text-warning" />
                  <div className="text-left">
                    <div className="font-semibold">Audit Findings Summary</div>
                    <div className="text-xs text-muted-foreground">All findings with severity ratings</div>
                  </div>
                </div>
              </Button>
              <Button 
                variant="outline" 
                className="h-auto p-4 justify-start"
                onClick={() => exportReport('SB2 Compliance')}
              >
                <div className="flex items-start gap-3">
                  <Scale className="h-6 w-6 text-primary" />
                  <div className="text-left">
                    <div className="font-semibold">SB2 Compliance Certificate</div>
                    <div className="text-xs text-muted-foreground">Official compliance attestation</div>
                  </div>
                </div>
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
