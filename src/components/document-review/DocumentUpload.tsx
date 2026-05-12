import { useState, useCallback, useRef } from 'react';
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
  Upload, 
  FileUp, 
  Loader2, 
  CheckCircle2, 
  AlertTriangle,
  X,
  FileText
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { uploadDocument, processDocument } from '@/services/documentService';
import { toast } from 'sonner';

interface DocumentUploadProps {
  applicationId?: string;
  onUploadComplete?: (documentId: string) => void;
}

interface UploadingFile {
  file: File;
  status: 'uploading' | 'processing' | 'complete' | 'error';
  progress: number;
  documentId?: string;
  error?: string;
}

export function DocumentUpload({ applicationId, onUploadComplete }: DocumentUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
  const [intakeChannel, setIntakeChannel] = useState('portal_upload');
  const [sourceNotes, setSourceNotes] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const processFiles = async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    
    // Add files to uploading state
    const newUploads: UploadingFile[] = fileArray.map(file => ({
      file,
      status: 'uploading' as const,
      progress: 0
    }));
    
    setUploadingFiles(prev => [...prev, ...newUploads]);

    // Process each file
    for (let i = 0; i < fileArray.length; i++) {
      const file = fileArray[i];
      const uploadIndex = uploadingFiles.length + i;

      try {
        // Upload file
        setUploadingFiles(prev => prev.map((u, idx) => 
          idx === uploadIndex ? { ...u, progress: 30 } : u
        ));

        const uploadResult = await uploadDocument(
          file,
          applicationId,
          intakeChannel,
          sourceNotes
        );

        if (!uploadResult.success) {
          throw new Error(uploadResult.error);
        }

        // Update to processing state
        setUploadingFiles(prev => prev.map((u, idx) => 
          idx === uploadIndex ? { 
            ...u, 
            status: 'processing', 
            progress: 50,
            documentId: uploadResult.documentId 
          } : u
        ));

        // Trigger AI processing
        const processResult = await processDocument(uploadResult.documentId!);

        if (processResult.success) {
          setUploadingFiles(prev => prev.map((u, idx) => 
            idx === uploadIndex ? { ...u, status: 'complete', progress: 100 } : u
          ));
          toast.success(`${file.name} processed successfully`, {
            description: `Classified as ${processResult.doc_type} with ${processResult.overall_confidence}% confidence`
          });
          onUploadComplete?.(uploadResult.documentId!);
        } else {
          throw new Error(processResult.error);
        }

      } catch (error) {
        console.error(`Error processing ${file.name}:`, error);
        setUploadingFiles(prev => prev.map((u, idx) => 
          idx === uploadIndex ? { 
            ...u, 
            status: 'error', 
            error: error instanceof Error ? error.message : 'Upload failed' 
          } : u
        ));
        toast.error(`Failed to process ${file.name}`);
      }
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    if (e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  }, [applicationId, intakeChannel, sourceNotes]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
    }
  };

  const removeUpload = (index: number) => {
    setUploadingFiles(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4">
      {/* Upload Options */}
      <div className="flex gap-4">
        <div className="flex-1">
          <label className="text-sm font-medium text-muted-foreground mb-1 block">
            Intake Channel
          </label>
          <Select value={intakeChannel} onValueChange={setIntakeChannel}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="portal_upload">Portal Upload</SelectItem>
              <SelectItem value="manual_scan">Manual Scan</SelectItem>
              <SelectItem value="email">Email Intake</SelectItem>
              <SelectItem value="bulk_upload">Bulk Upload</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex-1">
          <label className="text-sm font-medium text-muted-foreground mb-1 block">
            Source Notes
          </label>
          <Input
            value={sourceNotes}
            onChange={(e) => setSourceNotes(e.target.value)}
            placeholder="Optional notes about document source"
          />
        </div>
      </div>

      {/* Drop Zone */}
      <div
        className={cn(
          "border-2 border-dashed rounded-lg p-8 text-center transition-colors",
          isDragOver 
            ? "border-primary bg-primary/5" 
            : "border-border hover:border-primary/50 hover:bg-muted/30"
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".pdf,.jpg,.jpeg,.png,.webp,.tiff"
          multiple
          onChange={handleFileSelect}
        />
        
        <FileUp className={cn(
          "h-12 w-12 mx-auto mb-4",
          isDragOver ? "text-primary" : "text-muted-foreground"
        )} />
        
        <h3 className="text-lg font-medium text-foreground mb-2">
          Drop documents here
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          or click to select files (PDF, JPG, PNG, TIFF)
        </p>
        
        <Button onClick={() => fileInputRef.current?.click()}>
          <Upload className="h-4 w-4 mr-2" />
          Select Files
        </Button>
      </div>

      {/* Upload Progress */}
      {uploadingFiles.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">Processing Files</h4>
          {uploadingFiles.map((upload, idx) => (
            <div 
              key={idx}
              className={cn(
                "flex items-center gap-3 p-3 rounded-lg",
                upload.status === 'complete' && "bg-success/5 border border-success/20",
                upload.status === 'error' && "bg-destructive/5 border border-destructive/20",
                (upload.status === 'uploading' || upload.status === 'processing') && "bg-muted/50 border border-border"
              )}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                {upload.status === 'uploading' || upload.status === 'processing' ? (
                  <Loader2 className="h-5 w-5 text-muted-foreground animate-spin" />
                ) : upload.status === 'complete' ? (
                  <CheckCircle2 className="h-5 w-5 text-success" />
                ) : upload.status === 'error' ? (
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                ) : (
                  <FileText className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{upload.file.name}</div>
                <div className="text-xs text-muted-foreground">
                  {upload.status === 'uploading' && 'Uploading...'}
                  {upload.status === 'processing' && 'Processing with AI...'}
                  {upload.status === 'complete' && 'Processing complete'}
                  {upload.status === 'error' && (upload.error || 'Processing failed')}
                </div>
                {(upload.status === 'uploading' || upload.status === 'processing') && (
                  <div className="h-1 mt-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary transition-all"
                      style={{ width: `${upload.progress}%` }}
                    />
                  </div>
                )}
              </div>
              
              <Button
                variant="ghost"
                size="iconSm"
                onClick={() => removeUpload(idx)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
