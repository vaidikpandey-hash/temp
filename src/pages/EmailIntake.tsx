import { Mail, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function EmailIntake() {
  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Email Intake</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Process documents received via email
          </p>
        </div>
        <Button>
          <Upload className="h-4 w-4 mr-2" />
          Add Email
        </Button>
      </div>

      <div className="flex items-center justify-center h-[400px] gov-card">
        <div className="text-center">
          <Mail className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">Email Intake Module</h2>
          <p className="text-muted-foreground max-w-md">
            Paste email metadata, upload attachments, and match documents to applications.
          </p>
        </div>
      </div>
    </div>
  );
}
