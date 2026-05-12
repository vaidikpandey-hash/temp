import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  FileText,
  FolderSearch,
  CreditCard,
  ClipboardCheck,
  Building2,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Mail,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import buzzLogo from '@/assets/buzz-logo.svg';

interface NavItem {
  label: string;
  path: string;
  icon: React.ElementType;
  badge?: number;
}

const mainNavItems: NavItem[] = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Applications', path: '/applications', icon: FileText, badge: 47 },
  { label: 'Document Review', path: '/documents', icon: FolderSearch, badge: 23 },
  { label: 'Transactions', path: '/transactions', icon: CreditCard },
  { label: 'Audit Sampling', path: '/audit', icon: ClipboardCheck },
  { label: 'Providers', path: '/providers', icon: Building2 },
];

const secondaryNavItems: NavItem[] = [
  { label: 'Reports', path: '/reports', icon: BarChart3 },
  { label: 'Email Intake', path: '/email-intake', icon: Mail },
  { label: 'Bulk Upload', path: '/bulk-upload', icon: Upload },
  { label: 'Admin', path: '/admin', icon: Settings },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  const renderNavItem = (item: NavItem) => {
    const isActive = location.pathname === item.path;
    const Icon = item.icon;

    return (
      <NavLink
        key={item.path}
        to={item.path}
        className={cn(
          'nav-item',
          isActive && 'nav-item-active'
        )}
      >
        <Icon className="h-5 w-5 shrink-0" />
        {!collapsed && (
          <>
            <span className="flex-1">{item.label}</span>
            {item.badge && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-sidebar-primary px-1.5 text-xs font-medium text-sidebar-primary-foreground">
                {item.badge}
              </span>
            )}
          </>
        )}
      </NavLink>
    );
  };

  return (
    <aside
      className={cn(
        'flex flex-col bg-sidebar border-r border-sidebar-border transition-all duration-300',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-sidebar-border">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <img src={buzzLogo} alt="BuzzSB2" className="h-8 w-8" />
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-sidebar-foreground">BuzzSB2</span>
              <span className="text-[10px] text-sidebar-muted">Audit Desk</span>
            </div>
          </div>
        )}
        {collapsed && (
          <img src={buzzLogo} alt="BuzzSB2" className="h-8 w-8 mx-auto" />
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 scrollbar-thin">
        <div className="space-y-1">
          {mainNavItems.map(renderNavItem)}
        </div>

        <div className="my-4 mx-3 border-t border-sidebar-border" />

        <div className="space-y-1">
          {secondaryNavItems.map(renderNavItem)}
        </div>
      </nav>

      {/* Footer */}
      <div className="p-2 border-t border-sidebar-border">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCollapsed(!collapsed)}
          className="w-full justify-center text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <>
              <ChevronLeft className="h-4 w-4" />
              <span className="ml-2">Collapse</span>
            </>
          )}
        </Button>
      </div>
    </aside>
  );
}
