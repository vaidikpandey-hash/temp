import { Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function BulkUpload() {
  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Bulk Upload</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Upload multiple documents at once
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center h-[400px] gov-card border-2 border-dashed border-border">
        <div className="text-center">
          <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">Drag & Drop Files</h2>
          <p className="text-muted-foreground max-w-md mb-4">
            Upload ZIP files containing scanned documents for batch processing.
          </p>
          <Button>
            <Upload className="h-4 w-4 mr-2" />
            Select Files
          </Button>
        </div>
      </div>
    </div>
  );
}
