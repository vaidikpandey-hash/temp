import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AlertTriangle, CheckCircle2, XCircle, Info, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Document, ExtractedFields, MismatchFlag } from '@/types';
import { documentTypeLabels, reasonCodes } from '@/data/mockData';
import { useState } from 'react';

interface ExtractedInfoPanelProps {
  document: Document;
  applicationData: {
    parentName: string;
    childName: string;
    address: string;
  };
  onAccept: () => void;
  onReject: () => void;
  onNeedsInfo: () => void;
}

function ConfidenceBadge({ confidence }: { confidence: number }) {
  const variant = confidence >= 0.9 ? 'confidenceHigh' : confidence >= 0.7 ? 'confidenceMedium' : 'confidenceLow';
  return (
    <Badge variant={variant} className="text-[10px]">
      {Math.round(confidence * 100)}%
    </Badge>
  );
}

function FieldRow({ label, value, confidence, mismatch }: { 
  label: string; 
  value: string; 
  confidence?: number;
  mismatch?: MismatchFlag;
}) {
  return (
    <div className="extracted-field">
      <div className="flex flex-col gap-1">
        <span className="extracted-field-label">{label}</span>
        {mismatch && (
          <div className="mismatch-flag">
            <AlertTriangle className="h-3 w-3" />
            <span>{mismatch.field}: Expected "{mismatch.expected}"</span>
          </div>
        )}
      </div>
      <div className="flex items-center gap-2">
        <span className={cn("extracted-field-value", mismatch && "text-destructive")}>
          {value}
        </span>
        {confidence !== undefined && <ConfidenceBadge confidence={confidence} />}
      </div>
    </div>
  );
}

export function ExtractedInfoPanel({ document, applicationData, onAccept, onReject, onNeedsInfo }: ExtractedInfoPanelProps) {
  const [reviewNotes, setReviewNotes] = useState('');
  const [selectedReasonCode, setSelectedReasonCode] = useState('');
  
  const fields = document.extractedFields || {};
  const overallConfidence = document.confidence || 0;
  
  // Find mismatch for a field
  const getMismatch = (field: string) => 
    document.mismatchFlags?.find(m => m.field === field);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-foreground">Extracted Information</h3>
          <Badge variant={overallConfidence >= 0.9 ? 'confidenceHigh' : overallConfidence >= 0.7 ? 'confidenceMedium' : 'confidenceLow'}>
            {Math.round(overallConfidence * 100)}% Overall
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="docType">
            {document.documentType ? documentTypeLabels[document.documentType] : 'Unclassified'}
          </Badge>
          <Badge variant="secondary">{document.status.replace('_', ' ')}</Badge>
        </div>
      </div>

      {/* Extracted Fields */}
      <div className="flex-1 overflow-y-auto p-4 space-y-1 scrollbar-thin">
        {fields.applicantName && (
          <FieldRow
            label="Applicant Name"
            value={fields.applicantName.value}
            confidence={fields.applicantName.confidence}
            mismatch={getMismatch('applicantName')}
          />
        )}
        {fields.childName && (
          <FieldRow
            label="Child Name"
            value={fields.childName.value}
            confidence={fields.childName.confidence}
            mismatch={getMismatch('childName')}
          />
        )}
        {fields.parentName && (
          <FieldRow
            label="Parent Name"
            value={fields.parentName.value}
            confidence={fields.parentName.confidence}
            mismatch={getMismatch('parentName')}
          />
        )}
        {fields.address && (
          <FieldRow
            label="Address"
            value={fields.address.value}
            confidence={fields.address.confidence}
            mismatch={getMismatch('address')}
          />
        )}
        {fields.statementDate && (
          <FieldRow
            label="Statement Date"
            value={fields.statementDate.value}
            confidence={fields.statementDate.confidence}
          />
        )}
        {fields.issueDate && (
          <FieldRow
            label="Issue Date"
            value={fields.issueDate.value}
            confidence={fields.issueDate.confidence}
          />
        )}
        {fields.expirationDate && (
          <FieldRow
            label="Expiration Date"
            value={fields.expirationDate.value}
            confidence={fields.expirationDate.confidence}
          />
        )}
        {fields.accountNumber && (
          <FieldRow
            label="Account Number"
            value={fields.accountNumber.value}
            confidence={fields.accountNumber.confidence}
          />
        )}
        {fields.notaryPresent && (
          <FieldRow
            label="Notary Present"
            value={fields.notaryPresent.value ? 'Yes' : 'No'}
            confidence={fields.notaryPresent.confidence}
            mismatch={getMismatch('notaryPresent')}
          />
        )}

        {/* Mismatch Flags Section */}
        {document.mismatchFlags && document.mismatchFlags.length > 0 && (
          <div className="mt-4 p-3 bg-destructive/5 rounded-lg border border-destructive/20">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              <span className="text-sm font-medium text-destructive">Mismatch Alerts</span>
            </div>
            <div className="space-y-2">
              {document.mismatchFlags.map((flag, idx) => (
                <div key={idx} className="text-xs text-muted-foreground">
                  <span className="font-medium capitalize">{flag.field}:</span> Expected "{flag.expected}", found "{flag.found}"
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Application Reference */}
        <div className="mt-4 p-3 bg-muted/50 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <Info className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-muted-foreground">Application Data</span>
          </div>
          <div className="space-y-1 text-xs text-muted-foreground">
            <div>Parent: {applicationData.parentName}</div>
            <div>Child: {applicationData.childName}</div>
            <div>Address: {applicationData.address}</div>
          </div>
        </div>
      </div>

      {/* Review Actions */}
      <div className="p-4 border-t border-border space-y-4">
        <div>
          <label className="text-sm font-medium text-muted-foreground mb-2 block">Reason Code</label>
          <Select value={selectedReasonCode} onValueChange={setSelectedReasonCode}>
            <SelectTrigger>
              <SelectValue placeholder="Select reason code..." />
            </SelectTrigger>
            <SelectContent>
              {reasonCodes.map(code => (
                <SelectItem key={code.code} value={code.code}>
                  {code.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-sm font-medium text-muted-foreground mb-2 block">Review Notes</label>
          <Textarea
            value={reviewNotes}
            onChange={(e) => setReviewNotes(e.target.value)}
            placeholder="Add notes for the audit trail..."
            rows={3}
          />
        </div>

        <div className="flex gap-2">
          <Button variant="approve" className="flex-1" onClick={onAccept}>
            <CheckCircle2 className="h-4 w-4" />
            Accept
          </Button>
          <Button variant="deny" className="flex-1" onClick={onReject}>
            <XCircle className="h-4 w-4" />
            Reject
          </Button>
          <Button variant="warning" className="flex-1" onClick={onNeedsInfo}>
            <AlertTriangle className="h-4 w-4" />
            Needs Info
          </Button>
        </div>
      </div>
    </div>
  );
}
