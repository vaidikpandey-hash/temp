import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sparkles, Copy, Edit2, ThumbsUp, ThumbsDown, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';

interface AIAssistPanelProps {
  documentType: string;
  extractedSummary: string;
  potentialIssues: string[];
  recommendation: 'approve' | 'deny' | 'needs_review';
  recommendationRationale: string;
  confidence: number;
  draftNote: string;
}

export function AIAssistPanel({
  documentType,
  extractedSummary,
  potentialIssues,
  recommendation,
  recommendationRationale,
  confidence,
  draftNote,
}: AIAssistPanelProps) {
  const [editedNote, setEditedNote] = useState(draftNote);
  const [isEditing, setIsEditing] = useState(false);
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);

  const recommendationConfig = {
    approve: { label: 'Approve', className: 'bg-success/10 text-success border-success/20' },
    deny: { label: 'Deny', className: 'bg-destructive/10 text-destructive border-destructive/20' },
    needs_review: { label: 'Needs Review', className: 'bg-warning/10 text-warning border-warning/20' },
  };

  const recConfig = recommendationConfig[recommendation];

  const handleCopyNote = () => {
    navigator.clipboard.writeText(editedNote);
  };

  return (
    <div className="ai-assist-panel p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/20">
            <Sparkles className="h-4 w-4 text-accent" />
          </div>
          <div>
            <div className="font-semibold text-sm">AI Review Assistant</div>
            <div className="text-xs text-muted-foreground">Analysis complete</div>
          </div>
        </div>
        <Button variant="ghost" size="sm" className="text-xs">
          <RefreshCw className="h-3 w-3 mr-1" />
          Reanalyze
        </Button>
      </div>

      {/* Document Summary */}
      <div>
        <div className="text-xs font-medium text-muted-foreground mb-1">Document Analysis</div>
        <p className="text-sm text-foreground">{extractedSummary}</p>
      </div>

      {/* Document Type Rationale */}
      <div className="p-3 bg-muted/50 rounded-lg">
        <div className="text-xs font-medium text-muted-foreground mb-1">Document Classification</div>
        <Badge variant="docType" className="mb-1">{documentType}</Badge>
        <p className="text-xs text-muted-foreground">
          Classified based on header text, format patterns, and key field extraction.
        </p>
      </div>

      {/* Potential Issues */}
      {potentialIssues.length > 0 && (
        <div>
          <div className="text-xs font-medium text-muted-foreground mb-2">Potential Issues</div>
          <div className="space-y-1">
            {potentialIssues.map((issue, idx) => (
              <div key={idx} className="flex items-start gap-2 text-sm">
                <span className="text-warning">•</span>
                <span className="text-foreground">{issue}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Recommendation */}
      <div className={cn('p-3 rounded-lg border', recConfig.className)}>
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs font-medium">AI Recommendation</div>
          <Badge variant="secondary" className="text-[10px]">
            {Math.round(confidence * 100)}% confidence
          </Badge>
        </div>
        <div className="font-semibold mb-1">{recConfig.label}</div>
        <p className="text-xs opacity-80">{recommendationRationale}</p>
      </div>

      {/* Draft Note */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs font-medium text-muted-foreground">Draft Reviewer Note</div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" className="h-6 px-2" onClick={handleCopyNote}>
              <Copy className="h-3 w-3" />
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-6 px-2"
              onClick={() => setIsEditing(!isEditing)}
            >
              <Edit2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
        {isEditing ? (
          <Textarea
            value={editedNote}
            onChange={(e) => setEditedNote(e.target.value)}
            rows={4}
            className="text-sm"
          />
        ) : (
          <div className="p-3 bg-muted/50 rounded-lg text-sm text-foreground">
            {editedNote}
          </div>
        )}
      </div>

      {/* Feedback */}
      <div className="flex items-center justify-between pt-2 border-t border-accent/20">
        <span className="text-xs text-muted-foreground">Was this helpful?</span>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className={cn("h-7 px-2", feedback === 'up' && "text-success bg-success/10")}
            onClick={() => setFeedback('up')}
          >
            <ThumbsUp className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className={cn("h-7 px-2", feedback === 'down' && "text-destructive bg-destructive/10")}
            onClick={() => setFeedback('down')}
          >
            <ThumbsDown className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="text-[10px] text-muted-foreground text-center pt-2 border-t border-accent/20">
        AI suggestions require human confirmation. Review all details before making a decision.
      </div>
    </div>
  );
}
