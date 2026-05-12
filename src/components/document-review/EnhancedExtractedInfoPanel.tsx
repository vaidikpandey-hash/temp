import { useState } from 'react';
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
import { Input } from '@/components/ui/input';
import { 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Info, 
  Edit2, 
  Save, 
  X,
  ArrowRight,
  FileCheck,
  FileX,
  Equal,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { reasonCodes } from '@/data/mockData';

interface ExtractedField {
  value: any;
  confidence: number;
  source_snippet?: string;
  source_page?: number;
}

interface ValidationResult {
  rule_id: string;
  rule_name: string;
  pass_fail: 'pass' | 'warn' | 'fail';
  severity: 'info' | 'warning' | 'error';
  explanation: string;
  evidence?: Record<string, any>;
}

interface EnhancedExtractedInfoPanelProps {
  document: {
    id: string;
    doc_type?: string;
    doc_type_confidence?: number;
    classification_rationale?: string;
    extracted_fields?: Record<string, any>;
    validation_results?: ValidationResult[];
    quality_flags?: string[];
    overall_confidence?: number;
    status: string;
    reason_code?: string;
    review_notes?: string;
  };
  applicationData: {
    parent_name: string;
    child_name: string;
    address: string;
    child_dob?: string;
  };
  highlightedField?: string | null;
  onAccept: (reasonCodes: string[], notes: string) => void;
  onReject: (reasonCodes: string[], notes: string) => void;
  onNeedsInfo: (reasonCodes: string[], notes: string) => void;
  onFieldEdit?: (fieldName: string, newValue: any) => void;
}

const documentTypeLabels: Record<string, string> = {
  utility_bill: 'Utility Bill',
  lease_mortgage: 'Lease/Mortgage Statement',
  drivers_license: "Driver's License",
  state_id: 'State ID',
  voter_registration: 'Voter Registration Card',
  government_letter: 'Government Letter',
  affidavit: 'Affidavit of Residency',
  irs_transcript: 'IRS Transcript',
  w2: 'W-2 Form',
  pay_stub: 'Pay Stub',
  iep_504: 'IEP/504 Plan',
  birth_certificate: 'Birth Certificate',
  naturalization_cert: 'Naturalization Certificate',
  consular_report: 'Consular Report of Birth',
  us_passport: 'US Passport',
  permanent_resident_card: 'Permanent Resident Card',
  immigration_order: 'Immigration Court Order',
  dhs_documentation: 'DHS Documentation',
  other: 'Other Document',
};

// Field name to application field mapping for comparison
const fieldToApplicationMapping: Record<string, string> = {
  'full_name': 'parent_name',
  'account_holder_name': 'parent_name',
  'voter_name': 'parent_name',
  'parent_name': 'parent_name',
  'child_name': 'child_name',
  'student_name': 'child_name',
  'service_address': 'address',
  'address': 'address',
  'property_address': 'address',
  'date_of_birth': 'child_dob',
};

// Friendly labels for fields
const fieldLabels: Record<string, string> = {
  'full_name': 'Name on Document',
  'account_holder_name': 'Account Holder',
  'voter_name': 'Voter Name',
  'parent_name': 'Parent Name',
  'child_name': 'Child Name',
  'student_name': 'Student Name',
  'service_address': 'Service Address',
  'address': 'Address',
  'property_address': 'Property Address',
  'date_of_birth': 'Date of Birth',
};

function ConfidenceBadge({ confidence }: { confidence: number }) {
  const variant = confidence >= 90 ? 'confidenceHigh' : confidence >= 70 ? 'confidenceMedium' : 'confidenceLow';
  return (
    <Badge variant={variant} className="text-[10px]">
      {confidence}%
    </Badge>
  );
}

interface ComparisonRowProps {
  fieldName: string;
  documentValue: string;
  applicationValue: string;
  confidence?: number;
  isMatch: boolean;
}

function ComparisonRow({ fieldName, documentValue, applicationValue, confidence, isMatch }: ComparisonRowProps) {
  const label = fieldLabels[fieldName] || fieldName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  
  // Normalize values for display
  const normalizedDocValue = typeof documentValue === 'string' ? documentValue : String(documentValue || '—');
  const normalizedAppValue = typeof applicationValue === 'string' ? applicationValue : String(applicationValue || '—');
  
  return (
    <div className={cn(
      "p-3 rounded-lg border-2 transition-colors",
      isMatch 
        ? "bg-success/5 border-success/30" 
        : "bg-destructive/5 border-destructive/30"
    )}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</span>
        <div className="flex items-center gap-2">
          {confidence !== undefined && <ConfidenceBadge confidence={confidence} />}
          {isMatch ? (
            <Badge variant="confidenceHigh" className="gap-1">
              <CheckCircle2 className="h-3 w-3" />
              Match
            </Badge>
          ) : (
            <Badge variant="confidenceLow" className="gap-1">
              <XCircle className="h-3 w-3" />
              Mismatch
            </Badge>
          )}
        </div>
      </div>
      
      <div className="grid grid-cols-[1fr,auto,1fr] gap-2 items-center">
        {/* Document Value */}
        <div className="bg-background/50 rounded px-3 py-2">
          <div className="text-[10px] text-muted-foreground mb-1">From Document</div>
          <div className={cn(
            "text-sm font-medium truncate",
            !isMatch && "text-destructive"
          )}>
            {normalizedDocValue}
          </div>
        </div>
        
        {/* Comparison Icon */}
        <div className="flex justify-center">
          {isMatch ? (
            <Equal className="h-4 w-4 text-success" />
          ) : (
            <AlertCircle className="h-4 w-4 text-destructive" />
          )}
        </div>
        
        {/* Application Value */}
        <div className="bg-background/50 rounded px-3 py-2">
          <div className="text-[10px] text-muted-foreground mb-1">On Application</div>
          <div className="text-sm font-medium truncate">
            {normalizedAppValue}
          </div>
        </div>
      </div>
    </div>
  );
}

function EditableFieldRow({ 
  fieldName,
  field, 
  isHighlighted,
  onEdit 
}: { 
  fieldName: string;
  field: ExtractedField;
  isHighlighted: boolean;
  onEdit?: (fieldName: string, newValue: any) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(String(field.value));
  
  const label = fieldName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  const displayValue = typeof field.value === 'boolean' 
    ? (field.value ? 'Yes' : 'No') 
    : String(field.value);

  const handleSave = () => {
    onEdit?.(fieldName, editValue);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditValue(String(field.value));
    setIsEditing(false);
  };

  return (
    <div className={cn(
      "extracted-field transition-colors rounded-md px-2 -mx-2",
      isHighlighted && "bg-sidebar-primary/10 ring-1 ring-sidebar-primary/30"
    )}>
      <div className="flex flex-col gap-1 flex-1">
        <span className="extracted-field-label">{label}</span>
      </div>
      <div className="flex items-center gap-2">
        {isEditing ? (
          <div className="flex items-center gap-1">
            <Input
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              className="h-7 text-sm w-32"
            />
            <Button variant="ghost" size="iconSm" onClick={handleSave}>
              <Save className="h-3 w-3 text-success" />
            </Button>
            <Button variant="ghost" size="iconSm" onClick={handleCancel}>
              <X className="h-3 w-3 text-destructive" />
            </Button>
          </div>
        ) : (
          <>
            <span className="extracted-field-value">{displayValue}</span>
            <ConfidenceBadge confidence={field.confidence} />
            {onEdit && (
              <Button variant="ghost" size="iconSm" onClick={() => setIsEditing(true)}>
                <Edit2 className="h-3 w-3" />
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function ValidationSummary({ validations }: { validations: ValidationResult[] }) {
  const passCount = validations.filter(r => r.pass_fail === 'pass').length;
  const warnCount = validations.filter(r => r.pass_fail === 'warn').length;
  const failCount = validations.filter(r => r.pass_fail === 'fail').length;
  
  return (
    <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
      <div className="flex items-center gap-1.5">
        <CheckCircle2 className="h-4 w-4 text-success" />
        <span className="text-sm font-medium">{passCount} Passed</span>
      </div>
      {warnCount > 0 && (
        <div className="flex items-center gap-1.5">
          <AlertTriangle className="h-4 w-4 text-warning" />
          <span className="text-sm font-medium">{warnCount} Warnings</span>
        </div>
      )}
      {failCount > 0 && (
        <div className="flex items-center gap-1.5">
          <XCircle className="h-4 w-4 text-destructive" />
          <span className="text-sm font-medium">{failCount} Failed</span>
        </div>
      )}
    </div>
  );
}

function ValidationResultRow({ result }: { result: ValidationResult }) {
  const getIcon = () => {
    switch (result.pass_fail) {
      case 'pass':
        return <CheckCircle2 className="h-4 w-4 text-success" />;
      case 'warn':
        return <AlertTriangle className="h-4 w-4 text-warning" />;
      case 'fail':
        return <XCircle className="h-4 w-4 text-destructive" />;
    }
  };

  return (
    <div className={cn(
      "flex items-start gap-2 p-2 rounded-md",
      result.pass_fail === 'pass' && "bg-success/5",
      result.pass_fail === 'warn' && "bg-warning/5",
      result.pass_fail === 'fail' && "bg-destructive/5"
    )}>
      {getIcon()}
      <div className="flex-1">
        <div className="text-sm font-medium">{result.rule_name}</div>
        <div className="text-xs text-muted-foreground">{result.explanation}</div>
      </div>
    </div>
  );
}

export function EnhancedExtractedInfoPanel({ 
  document, 
  applicationData, 
  highlightedField,
  onAccept, 
  onReject, 
  onNeedsInfo,
  onFieldEdit
}: EnhancedExtractedInfoPanelProps) {
  const [reviewNotes, setReviewNotes] = useState('');
  const [selectedReasonCodes, setSelectedReasonCodes] = useState<string[]>([]);
  
  const fields = document.extracted_fields || {};
  const validations = document.validation_results || [];
  const overallConfidence = document.overall_confidence || 0;

  // Build comparison data - check which fields can be compared
  const comparisonFields: Array<{
    fieldName: string;
    documentValue: string;
    applicationValue: string;
    confidence?: number;
    isMatch: boolean;
  }> = [];

  // Fields we can compare
  const comparableFields = ['full_name', 'account_holder_name', 'voter_name', 'parent_name', 
    'child_name', 'student_name', 'service_address', 'address', 'property_address', 'date_of_birth'];

  comparableFields.forEach(fieldName => {
    if (fields[fieldName]) {
      const appFieldName = fieldToApplicationMapping[fieldName];
      const appValue = applicationData[appFieldName as keyof typeof applicationData];
      if (appValue) {
        const docValue = String(fields[fieldName]);
        // Simple match check (case-insensitive, trim whitespace)
        const isMatch = docValue.toLowerCase().trim().includes(appValue.toLowerCase().trim()) ||
                       appValue.toLowerCase().trim().includes(docValue.toLowerCase().trim());
        comparisonFields.push({
          fieldName,
          documentValue: docValue,
          applicationValue: appValue,
          confidence: undefined, // No confidence for extracted fields in this format
          isMatch
        });
      }
    }
  });

  // Get other fields that aren't comparisons
  const otherFields = Object.entries(fields).filter(
    ([key]) => !comparableFields.includes(key)
  );

  const handleDecision = (action: 'accept' | 'reject' | 'needs_info') => {
    switch (action) {
      case 'accept':
        onAccept(selectedReasonCodes, reviewNotes);
        break;
      case 'reject':
        onReject(selectedReasonCodes, reviewNotes);
        break;
      case 'needs_info':
        onNeedsInfo(selectedReasonCodes, reviewNotes);
        break;
    }
  };

  const matchCount = comparisonFields.filter(f => f.isMatch).length;
  const mismatchCount = comparisonFields.filter(f => !f.isMatch).length;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-foreground">Document Analysis</h3>
          <Badge variant={overallConfidence >= 90 ? 'confidenceHigh' : overallConfidence >= 70 ? 'confidenceMedium' : 'confidenceLow'}>
            {overallConfidence}% Confidence
          </Badge>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="docType">
            {document.doc_type ? documentTypeLabels[document.doc_type] || document.doc_type : 'Unclassified'}
          </Badge>
          {document.doc_type_confidence && (
            <Badge variant="secondary" className="text-[10px]">
              Classification: {document.doc_type_confidence}%
            </Badge>
          )}
          <Badge variant="secondary">{document.status?.replace('_', ' ')}</Badge>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
        {/* Rejection Banner - Show prominently for rejected documents */}
        {document.status === 'rejected' && (
          <div className="p-4 bg-destructive/10 border-2 border-destructive/30 rounded-lg">
            <div className="flex items-start gap-3">
              <XCircle className="h-6 w-6 text-destructive flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-semibold text-destructive text-base">
                  Document Rejected
                </h4>
                {document.reason_code && (
                  <div className="mt-1">
                    <Badge variant="destructive" className="text-xs">
                      {document.reason_code.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                )}
                {document.review_notes && (
                  <p className="mt-2 text-sm text-destructive/90">
                    {document.review_notes}
                  </p>
                )}
                <p className="mt-3 text-xs text-destructive/70">
                  This rejection caused the application to fail the audit. The applicant must submit corrected documentation.
                </p>
              </div>
            </div>
          </div>
        )}
        {/* Comparison Summary */}
        {comparisonFields.length > 0 && (
          <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
            <div className="flex items-center gap-1.5">
              <FileCheck className="h-4 w-4 text-success" />
              <span className="text-sm font-medium">{matchCount} Matches</span>
            </div>
            {mismatchCount > 0 && (
              <div className="flex items-center gap-1.5">
                <FileX className="h-4 w-4 text-destructive" />
                <span className="text-sm font-medium">{mismatchCount} Mismatches</span>
              </div>
            )}
          </div>
        )}

        {/* Data Comparison Section */}
        {comparisonFields.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
              <ArrowRight className="h-4 w-4" />
              Application vs Document Comparison
            </h4>
            <div className="space-y-3">
              {comparisonFields.map((comparison) => (
                <ComparisonRow key={comparison.fieldName} {...comparison} />
              ))}
            </div>
          </div>
        )}

        {/* Other Extracted Fields */}
        {otherFields.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-2">Other Extracted Data</h4>
            <div className="space-y-1">
              {otherFields.map(([key, value]) => (
                <div key={key} className="extracted-field">
                  <span className="extracted-field-label">
                    {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </span>
                  <span className="extracted-field-value">{String(value)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quality Flags */}
        {document.quality_flags && document.quality_flags.length > 0 && (
          <div className="p-3 bg-warning/5 rounded-lg border border-warning/20">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="h-4 w-4 text-warning" />
              <span className="text-sm font-medium text-warning">Quality Issues</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {document.quality_flags.map((flag, idx) => (
                <Badge key={idx} variant="pending" className="text-[10px]">
                  {flag.replace(/_/g, ' ')}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Validation Results */}
        {validations.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-2">Validation Rules</h4>
            <ValidationSummary validations={validations} />
            <div className="space-y-2 mt-3">
              {validations.map((result, idx) => (
                <ValidationResultRow key={idx} result={result} />
              ))}
            </div>
          </div>
        )}

        {/* Application Reference */}
        <div className="p-3 bg-muted/50 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <Info className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-muted-foreground">Application Reference</span>
          </div>
          <div className="space-y-1 text-xs text-muted-foreground">
            <div className="flex justify-between">
              <span>Parent:</span>
              <span className="font-medium text-foreground">{applicationData.parent_name}</span>
            </div>
            <div className="flex justify-between">
              <span>Child:</span>
              <span className="font-medium text-foreground">{applicationData.child_name}</span>
            </div>
            <div className="flex justify-between">
              <span>Address:</span>
              <span className="font-medium text-foreground truncate max-w-[200px]">{applicationData.address}</span>
            </div>
            {applicationData.child_dob && (
              <div className="flex justify-between">
                <span>Child DOB:</span>
                <span className="font-medium text-foreground">{applicationData.child_dob}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Review Actions */}
      <div className="p-4 border-t border-border space-y-4">
        <div>
          <label className="text-sm font-medium text-muted-foreground mb-2 block">Reason Code</label>
          <Select 
            value={selectedReasonCodes[0] || ''} 
            onValueChange={(val) => setSelectedReasonCodes([val])}
          >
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
            rows={2}
          />
        </div>

        <div className="flex gap-2">
          <Button variant="approve" className="flex-1" onClick={() => handleDecision('accept')}>
            <CheckCircle2 className="h-4 w-4" />
            Accept
          </Button>
          <Button variant="deny" className="flex-1" onClick={() => handleDecision('reject')}>
            <XCircle className="h-4 w-4" />
            Reject
          </Button>
          <Button variant="warning" className="flex-1" onClick={() => handleDecision('needs_info')}>
            <AlertTriangle className="h-4 w-4" />
            Needs Info
          </Button>
        </div>
      </div>
    </div>
  );
}
