import { Badge } from '@/components/ui/badge';
import { FileText, CheckCircle2, XCircle, AlertCircle, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ActivityItem {
  id: string;
  type: 'document_reviewed' | 'application_approved' | 'application_denied' | 'document_uploaded' | 'audit_started';
  description: string;
  timestamp: Date;
  user: string;
}

const mockActivity: ActivityItem[] = [
  {
    id: '1',
    type: 'document_reviewed',
    description: 'Utility bill reviewed for ESA-2025-00147',
    timestamp: new Date(Date.now() - 1000 * 60 * 5),
    user: 'Maria Garcia',
  },
  {
    id: '2',
    type: 'application_approved',
    description: 'Application ESA-2025-00145 approved',
    timestamp: new Date(Date.now() - 1000 * 60 * 15),
    user: 'James Wilson',
  },
  {
    id: '3',
    type: 'document_uploaded',
    description: 'Birth certificate uploaded for ESA-2025-00148',
    timestamp: new Date(Date.now() - 1000 * 60 * 30),
    user: 'System',
  },
  {
    id: '4',
    type: 'application_denied',
    description: 'Application ESA-2025-00142 denied - Missing documentation',
    timestamp: new Date(Date.now() - 1000 * 60 * 45),
    user: 'Maria Garcia',
  },
  {
    id: '5',
    type: 'audit_started',
    description: 'Audit batch AUDIT-2025-Q1-001 initiated',
    timestamp: new Date(Date.now() - 1000 * 60 * 60),
    user: 'Sarah Chen',
  },
];

const activityConfig = {
  document_reviewed: { icon: FileText, color: 'text-info', bg: 'bg-info/10' },
  application_approved: { icon: CheckCircle2, color: 'text-success', bg: 'bg-success/10' },
  application_denied: { icon: XCircle, color: 'text-destructive', bg: 'bg-destructive/10' },
  document_uploaded: { icon: Clock, color: 'text-muted-foreground', bg: 'bg-muted' },
  audit_started: { icon: AlertCircle, color: 'text-warning', bg: 'bg-warning/10' },
};

function formatTimeAgo(date: Date): string {
  const minutes = Math.floor((Date.now() - date.getTime()) / 1000 / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function RecentActivity() {
  return (
    <div className="gov-card p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-foreground">Recent Activity</h3>
        <Badge variant="secondary" className="text-xs">Live</Badge>
      </div>
      <div className="space-y-4">
        {mockActivity.map((item) => {
          const config = activityConfig[item.type];
          const Icon = config.icon;
          return (
            <div key={item.id} className="flex items-start gap-3">
              <div className={cn('flex h-8 w-8 items-center justify-center rounded-full shrink-0', config.bg)}>
                <Icon className={cn('h-4 w-4', config.color)} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-foreground line-clamp-2">{item.description}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-muted-foreground">{item.user}</span>
                  <span className="text-xs text-muted-foreground">•</span>
                  <span className="text-xs text-muted-foreground">{formatTimeAgo(item.timestamp)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
