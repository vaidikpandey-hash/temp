import { Settings } from 'lucide-react';

export default function Admin() {
  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Admin</h1>
          <p className="text-sm text-muted-foreground mt-1">
            System settings and user management
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center h-[400px] gov-card">
        <div className="text-center">
          <Settings className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">Admin Module</h2>
          <p className="text-muted-foreground max-w-md">
            User management, role configuration, expense categories, and system settings.
          </p>
        </div>
      </div>
    </div>
  );
}
