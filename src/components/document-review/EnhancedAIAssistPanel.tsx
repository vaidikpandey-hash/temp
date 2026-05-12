import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Sparkles, Copy, Edit2, ThumbsUp, ThumbsDown, RefreshCw, Loader2, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getAIReviewerAssist, AIAssistResult } from '@/services/documentService';
import { toast } from 'sonner';

interface EnhancedAIAssistPanelProps {
  documentData: {
    id: string;
    doc_type: string | null;
    doc_type_confidence: number | null;
    classification_rationale: string | null;
    extracted_fields: Record<string, any>;
    validation_results: any[];
    quality_flags: string[];
    overall_confidence: number | null;
    ocr_text: string | null;
  };
  applicationData: {
    parent_name: string;
    child_name: string;
    address: string;
    application_number: string;
  };
  onInsertNote: (note: string) => void;
  onAcceptWithAI: (aiSnapshot: AIAssistResult) => void;
  onRejectWithAI: (aiSnapshot: AIAssistResult) => void;
}

export function EnhancedAIAssistPanel({
  documentData,
  applicationData,
  onInsertNote,
  onAcceptWithAI,
  onRejectWithAI,
}: EnhancedAIAssistPanelProps) {
  const [loading, setLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AIAssistResult | null>(null);
  const [editedNote, setEditedNote] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);

  const fetchAIAssist = async () => {
    setLoading(true);
    try {
      const result = await getAIReviewerAssist(documentData, applicationData);
      setAiResult(result);
      if (result.draft_audit_note) {
        setEditedNote(result.draft_audit_note);
      }
    } catch (error) {
      console.error('AI Assist error:', error);
      toast.error('Failed to get AI assistance');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Auto-fetch if document has been processed
    if (documentData.doc_type && !aiResult && !loading) {
      fetchAIAssist();
    }
  }, [documentData.doc_type]);

  const handleCopyNote = () => {
    navigator.clipboard.writeText(editedNote);
    toast.success('Note copied to clipboard');
  };

  const handleInsertNote = () => {
    onInsertNote(editedNote);
    toast.success('Note inserted');
  };

  const recommendationConfig = {
    LIKELY_ACCEPTABLE: { 
      label: 'Likely Acceptable', 
      className: 'bg-success/10 text-success border-success/20',
      icon: CheckCircle2
    },
    LIKELY_REJECT: { 
      label: 'Likely Reject', 
      className: 'bg-destructive/10 text-destructive border-destructive/20',
      icon: XCircle
    },
    NEEDS_REVIEW: { 
      label: 'Needs Review', 
      className: 'bg-warning/10 text-warning border-warning/20',
      icon: AlertTriangle
    },
  };

  if (loading) {
    return (
      <div className="ai-assist-panel p-6 flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 text-accent animate-spin" />
        <span className="text-sm text-muted-foreground">Generating AI review assist...</span>
      </div>
    );
  }

  if (!aiResult) {
    return (
      <div className="ai-assist-panel p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/20">
              <Sparkles className="h-4 w-4 text-accent" />
            </div>
            <div>
              <div className="font-semibold text-sm">AI Review Assistant</div>
              <div className="text-xs text-muted-foreground">Click to analyze document</div>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={fetchAIAssist}>
            <Sparkles className="h-4 w-4 mr-1" />
            Analyze
          </Button>
        </div>
        <p className="text-sm text-muted-foreground text-center py-4">
          {documentData.doc_type 
            ? 'Click "Analyze" to get AI-powered review assistance.'
            : 'Process the document first to enable AI assistance.'}
        </p>
      </div>
    );
  }

  const recConfig = recommendationConfig[aiResult.recommendation || 'NEEDS_REVIEW'];
  const RecommendationIcon = recConfig.icon;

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
        <Button variant="ghost" size="sm" className="text-xs" onClick={fetchAIAssist}>
          <RefreshCw className="h-3 w-3 mr-1" />
          Reanalyze
        </Button>
      </div>

      {/* Document Summary */}
      <div>
        <div className="text-xs font-medium text-muted-foreground mb-1">Document Summary</div>
        <p className="text-sm text-foreground">{aiResult.summary}</p>
      </div>

      {/* Document Type Rationale */}
      {aiResult.document_type_rationale && (
        <div className="p-3 bg-muted/50 rounded-lg">
          <div className="text-xs font-medium text-muted-foreground mb-1">Classification Rationale</div>
          <p className="text-xs text-foreground">{aiResult.document_type_rationale}</p>
        </div>
      )}

      {/* Key Extracted Info */}
      {aiResult.key_extracted_info && aiResult.key_extracted_info.length > 0 && (
        <div>
          <div className="text-xs font-medium text-muted-foreground mb-2">Key Information</div>
          <ul className="space-y-1">
            {aiResult.key_extracted_info.map((info, idx) => (
              <li key={idx} className="text-sm text-foreground flex items-start gap-2">
                <span className="text-accent">•</span>
                <span>{info}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Potential Issues */}
      {aiResult.potential_issues && aiResult.potential_issues.length > 0 && (
        <div>
          <div className="text-xs font-medium text-muted-foreground mb-2">Potential Issues</div>
          <div className="space-y-1">
            {aiResult.potential_issues.map((issue, idx) => (
              <div key={idx} className="flex items-start gap-2 text-sm">
                <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                <span className="text-foreground">{issue}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Recommendation */}
      <div className={cn('p-3 rounded-lg border', recConfig.className)}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <RecommendationIcon className="h-4 w-4" />
            <span className="text-xs font-medium">AI Recommendation</span>
          </div>
          <Badge variant="secondary" className="text-[10px]">
            {aiResult.recommendation_confidence || 0}% confidence
          </Badge>
        </div>
        <div className="font-semibold mb-1">{recConfig.label}</div>
        <p className="text-xs opacity-80">{aiResult.recommendation_rationale}</p>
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
          <div className="p-3 bg-muted/50 rounded-lg text-sm text-foreground max-h-32 overflow-y-auto">
            {editedNote || 'No draft note available'}
          </div>
        )}
        <Button 
          variant="outline" 
          size="sm" 
          className="w-full mt-2"
          onClick={handleInsertNote}
        >
          Insert Draft Note
        </Button>
      </div>

      {/* Quick Actions */}
      <div className="flex gap-2">
        <Button 
          variant="approve" 
          size="sm" 
          className="flex-1"
          onClick={() => onAcceptWithAI(aiResult)}
        >
          <CheckCircle2 className="h-4 w-4 mr-1" />
          Accept with AI
        </Button>
        <Button 
          variant="deny" 
          size="sm" 
          className="flex-1"
          onClick={() => onRejectWithAI(aiResult)}
        >
          <XCircle className="h-4 w-4 mr-1" />
          Reject with AI
        </Button>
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
        ⚠️ AI suggestions require human confirmation. Review all details before making a decision.
      </div>
    </div>
  );
}
