import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { 
  Search, 
  Filter, 
  FileText, 
  Eye, 
  User,
  Calendar,
  ArrowUpDown,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface Application {
  id: string;
  application_number: string;
  child_name: string;
  parent_name: string;
  status: string;
  priority: string | null;
  region: string | null;
  submitted_at: string;
  assigned_to: string | null;
}

const statusConfig = {
  submitted: { label: 'Submitted', variant: 'secondary' as const },
  pending_review: { label: 'Pending Review', variant: 'pending' as const },
  under_review: { label: 'Under Review', variant: 'review' as const },
  approved: { label: 'Audit Passed', variant: 'approved' as const },
  denied: { label: 'Audit Failed', variant: 'denied' as const },
  needs_more_info: { label: 'Needs Info', variant: 'pending' as const },
};

const priorityConfig = {
  low: { label: 'Low', className: 'text-muted-foreground' },
  medium: { label: 'Medium', className: 'text-foreground' },
  high: { label: 'High', className: 'text-warning' },
  urgent: { label: 'Urgent', className: 'text-destructive font-semibold' },
};

export default function Applications() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('applications')
        .select('*')
        .order('submitted_at', { ascending: false });

      if (error) throw error;
      setApplications(data || []);
    } catch (error) {
      console.error('Error fetching applications:', error);
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const filteredApplications = applications.filter(app => {
    const matchesSearch = 
      app.application_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.child_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.parent_name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || app.priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Application Queue</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage and review ESA applications
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={fetchApplications}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Badge variant="pending">{applications.filter(a => a.status === 'pending_review').length} Pending</Badge>
          <Badge variant="review">{applications.filter(a => a.status === 'under_review').length} In Review</Badge>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4 p-4 gov-card">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by ID, child name, or parent..."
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
            <SelectItem value="pending_review">Pending Review</SelectItem>
            <SelectItem value="under_review">Under Review</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="denied">Denied</SelectItem>
            <SelectItem value="needs_more_info">Needs Info</SelectItem>
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="urgent">Urgent</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="gov-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="data-table-header">
                <TableHead className="w-[140px]">
                  <div className="flex items-center gap-1">
                    Application ID
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead>Child Name</TableHead>
                <TableHead>Parent Name</TableHead>
                <TableHead>Region</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredApplications.map((app) => {
                const status = statusConfig[app.status as keyof typeof statusConfig] || statusConfig.pending_review;
                const priority = priorityConfig[app.priority as keyof typeof priorityConfig] || priorityConfig.medium;
                return (
                  <TableRow key={app.id} className="hover:bg-muted/50">
                    <TableCell className="font-mono text-sm font-medium">
                      {app.application_number}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        {app.child_name}
                      </div>
                    </TableCell>
                    <TableCell>{app.parent_name}</TableCell>
                    <TableCell className="text-muted-foreground">{app.region || '—'}</TableCell>
                    <TableCell>
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </TableCell>
                    <TableCell>
                      <span className={cn('text-sm', priority.className)}>
                        {priority.label}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {new Date(app.submitted_at).toLocaleDateString()}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/documents?app=${app.id}`)}
                          title="View documents"
                          className="text-xs"
                        >
                          <FileText className="h-4 w-4 mr-1" />
                          Documents
                        </Button>
                        <Button
                          variant={app.status === 'denied' ? 'destructive' : 'default'}
                          size="sm"
                          onClick={() => navigate(`/document-review?app=${app.id}`)}
                          title={app.status === 'denied' ? 'View rejection reasons' : 'Review documents'}
                          className="text-xs"
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          {app.status === 'denied' ? 'View Failure' : 'Review'}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filteredApplications.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    No applications found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
