import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Building2, 
  CheckCircle2, 
  XCircle, 
  Clock,
  FileText,
  Phone,
  Mail,
  MapPin,
  Globe,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  DollarSign,
  Receipt,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface Provider {
  id: string;
  name: string;
  type: string;
  status: string;
  address_street1: string | null;
  address_city: string | null;
  address_state: string | null;
  address_zip: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  website: string | null;
  accreditation_status: string | null;
  accreditation_expiry: string | null;
  last_audit_date: string | null;
  compliance_checklist: any;
  total_transactions: number;
  total_amount: number;
}

const statusConfig = {
  active: { label: 'Active', variant: 'approved' as const, icon: CheckCircle2, color: 'text-success' },
  suspended: { label: 'Suspended', variant: 'denied' as const, icon: XCircle, color: 'text-destructive' },
  pending_review: { label: 'Pending Review', variant: 'pending' as const, icon: Clock, color: 'text-warning' },
  inactive: { label: 'Inactive', variant: 'secondary' as const, icon: XCircle, color: 'text-muted-foreground' },
};

export default function Providers() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);

  const fetchProviders = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('providers')
      .select('*')
      .order('name');
    
    if (error) {
      toast.error('Failed to fetch providers');
    } else {
      setProviders(data || []);
    }
    setLoading(false);
  };

  const seedProviders = async () => {
    setSeeding(true);
    try {
      const response = await supabase.functions.invoke('seed-providers');
      if (response.error) throw response.error;
      toast.success('Provider data seeded successfully');
      fetchProviders();
    } catch (error: any) {
      toast.error(error.message || 'Failed to seed providers');
    }
    setSeeding(false);
  };

  useEffect(() => {
    fetchProviders();
  }, []);

  const statusCounts = {
    active: providers.filter(p => p.status === 'active').length,
    suspended: providers.filter(p => p.status === 'suspended').length,
    pending_review: providers.filter(p => p.status === 'pending_review').length,
    inactive: providers.filter(p => p.status === 'inactive').length,
  };

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Education Service Providers</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage provider compliance and accreditation status
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchProviders} disabled={loading}>
            <RefreshCw className={cn("h-4 w-4 mr-2", loading && "animate-spin")} />
            Refresh
          </Button>
          <Button variant="outline" onClick={seedProviders} disabled={seeding}>
            <Building2 className="h-4 w-4 mr-2" />
            {seeding ? 'Seeding...' : 'Seed Demo Data'}
          </Button>
          <Button>
            <Building2 className="h-4 w-4 mr-2" />
            Add Provider
          </Button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-4 gap-4">
        {Object.entries(statusConfig).map(([status, config]) => {
          const count = statusCounts[status as keyof typeof statusCounts];
          const Icon = config.icon;
          return (
            <div key={status} className="gov-card p-4">
              <div className="flex items-center justify-between">
                <Icon className={cn('h-5 w-5', config.color)} />
                <Badge variant={config.variant}>{count}</Badge>
              </div>
              <div className="mt-2 text-sm font-medium">{config.label}</div>
            </div>
          );
        })}
      </div>

      {/* Provider Cards */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : providers.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 gov-card">
          <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">No Providers Found</h2>
          <p className="text-muted-foreground mb-4">Click "Seed Demo Data" to populate test providers</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {providers.map((provider) => {
            const status = statusConfig[provider.status as keyof typeof statusConfig] || statusConfig.inactive;
            const StatusIcon = status.icon;
            const checklist = Array.isArray(provider.compliance_checklist) ? provider.compliance_checklist : [];
            const completedChecks = checklist.filter((c: any) => c.status === 'verified').length;
            const totalChecks = checklist.length;

            return (
              <div key={provider.id} className="gov-card p-5 hover:shadow-gov-md transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                      <Building2 className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{provider.name}</h3>
                      <p className="text-sm text-muted-foreground">{provider.type}</p>
                    </div>
                  </div>
                  <Badge variant={status.variant}>
                    <StatusIcon className="h-3 w-3 mr-1" />
                    {status.label}
                  </Badge>
                </div>

                <div className="space-y-2 text-sm mb-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <MapPin className="h-4 w-4" />
                    <span>{provider.address_city}, {provider.address_state}</span>
                  </div>
                  <a 
                    href={`mailto:${provider.contact_email}`}
                    className="flex items-center gap-2 text-primary hover:underline"
                  >
                    <Mail className="h-4 w-4" />
                    <span>{provider.contact_email}</span>
                  </a>
                  <a 
                    href={`tel:${provider.contact_phone}`}
                    className="flex items-center gap-2 text-primary hover:underline"
                  >
                    <Phone className="h-4 w-4" />
                    <span>{provider.contact_phone}</span>
                  </a>
                  {provider.website && (
                    <a 
                      href={provider.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-primary hover:underline"
                    >
                      <Globe className="h-4 w-4" />
                      <span>Visit Website</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-2 mb-4">
                  <div className="p-2 bg-muted/50 rounded-lg text-center">
                    <div className="flex items-center justify-center gap-1 text-muted-foreground">
                      <Receipt className="h-3 w-3" />
                      <span className="text-xs">Transactions</span>
                    </div>
                    <div className="font-semibold">{provider.total_transactions}</div>
                  </div>
                  <div className="p-2 bg-muted/50 rounded-lg text-center">
                    <div className="flex items-center justify-center gap-1 text-muted-foreground">
                      <DollarSign className="h-3 w-3" />
                      <span className="text-xs">Total</span>
                    </div>
                    <div className="font-semibold">${provider.total_amount?.toLocaleString()}</div>
                  </div>
                </div>

                <div className="p-3 bg-muted/50 rounded-lg mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Compliance Status</span>
                    <span className="text-sm text-muted-foreground">{completedChecks}/{totalChecks}</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className={cn(
                        "h-full rounded-full transition-all",
                        completedChecks === totalChecks ? 'bg-success' : 
                        completedChecks > 0 ? 'bg-warning' : 'bg-muted-foreground'
                      )}
                      style={{ width: totalChecks > 0 ? `${(completedChecks / totalChecks) * 100}%` : '0%' }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-muted-foreground mb-4">
                  <span>
                    {provider.accreditation_status === 'Suspended' ? (
                      <span className="flex items-center gap-1 text-destructive">
                        <AlertTriangle className="h-3 w-3" />
                        Suspended
                      </span>
                    ) : (
                      provider.accreditation_status || 'No accreditation'
                    )}
                  </span>
                  {provider.last_audit_date && (
                    <span>Last audit: {new Date(provider.last_audit_date).toLocaleDateString()}</span>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    onClick={() => setSelectedProvider(provider)}
                  >
                    <FileText className="h-4 w-4 mr-1" />
                    View Details
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1">
                    Review
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Provider Detail Dialog */}
      <Dialog open={!!selectedProvider} onOpenChange={() => setSelectedProvider(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          {selectedProvider && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  <Building2 className="h-6 w-6 text-primary" />
                  {selectedProvider.name}
                </DialogTitle>
              </DialogHeader>
              
              <div className="space-y-6">
                {/* Contact Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold mb-2">Contact Information</h4>
                    <div className="space-y-2 text-sm">
                      <p>{selectedProvider.address_street1}</p>
                      <p>{selectedProvider.address_city}, {selectedProvider.address_state} {selectedProvider.address_zip}</p>
                      <a href={`mailto:${selectedProvider.contact_email}`} className="text-primary hover:underline block">
                        {selectedProvider.contact_email}
                      </a>
                      <a href={`tel:${selectedProvider.contact_phone}`} className="text-primary hover:underline block">
                        {selectedProvider.contact_phone}
                      </a>
                      {selectedProvider.website && (
                        <a href={selectedProvider.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                          {selectedProvider.website} <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Accreditation</h4>
                    <div className="space-y-2 text-sm">
                      <p><strong>Status:</strong> {selectedProvider.accreditation_status || 'N/A'}</p>
                      {selectedProvider.accreditation_expiry && (
                        <p><strong>Expires:</strong> {new Date(selectedProvider.accreditation_expiry).toLocaleDateString()}</p>
                      )}
                      {selectedProvider.last_audit_date && (
                        <p><strong>Last Audit:</strong> {new Date(selectedProvider.last_audit_date).toLocaleDateString()}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Compliance Checklist */}
                <div>
                  <h4 className="font-semibold mb-3">Compliance Checklist</h4>
                  <div className="space-y-2">
                    {(Array.isArray(selectedProvider.compliance_checklist) ? selectedProvider.compliance_checklist : []).map((item: any, idx: number) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                        <div className="flex items-center gap-2">
                          {item.status === 'verified' ? (
                            <CheckCircle2 className="h-4 w-4 text-success" />
                          ) : item.status === 'failed' ? (
                            <XCircle className="h-4 w-4 text-destructive" />
                          ) : (
                            <Clock className="h-4 w-4 text-warning" />
                          )}
                          <span className="text-sm">{item.requirement}</span>
                        </div>
                        <Badge variant={
                          item.status === 'verified' ? 'approved' : 
                          item.status === 'failed' ? 'denied' : 'pending'
                        }>
                          {item.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Transaction Summary */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <div className="text-sm text-muted-foreground">Total Transactions</div>
                    <div className="text-2xl font-bold">{selectedProvider.total_transactions}</div>
                  </div>
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <div className="text-sm text-muted-foreground">Total Amount</div>
                    <div className="text-2xl font-bold">${selectedProvider.total_amount?.toLocaleString()}</div>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
