import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  CheckCircle2, 
  Circle, 
  XCircle, 
  AlertTriangle,
  ChevronDown, 
  ChevronRight,
  FileText,
  HelpCircle,
  Shield,
  Scale,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface ValidationResult {
  rule_id: string;
  rule_name: string;
  pass_fail: 'pass' | 'warn' | 'fail';
  severity: 'INFO' | 'WARN' | 'FAIL';
  explanation: string;
}

interface EnhancedRulesSidebarProps {
  documentType?: string;
  validationResults?: ValidationResult[];
  overallConfidence?: number;
  qualityFlags?: string[];
}

const residencyDocs = [
  { doc: 'Utility bill (within 60 days)', required: true },
  { doc: 'Lease or mortgage statement', required: false },
  { doc: "Driver's license or state ID", required: true },
  { doc: 'Voter registration card', required: false },
  { doc: 'Letter from US government agency', required: false },
  { doc: 'Notarized affidavit of residency', required: false },
];

const expenseCategories = [
  { name: 'Tuition & Fees', description: 'School tuition and mandatory fees', statute: '§29.360(c)(1)' },
  { name: 'Textbooks', description: 'Required textbooks and curriculum', statute: '§29.360(c)(2)' },
  { name: 'Tutoring', description: 'Academic tutoring services', statute: '§29.360(c)(3)' },
  { name: 'Therapy', description: 'Educational therapy services', statute: '§29.360(c)(4)' },
  { name: 'Transportation', description: 'To/from educational activities', statute: '§29.360(c)(5)' },
  { name: 'Technology', description: 'Computers and educational software', statute: '§29.360(c)(6)' },
];

const verificationTips: Record<string, string[]> = {
  utility_bill: [
    'Verify statement date is within 60 days',
    'Check name matches application',
    'Confirm service address matches',
    'Ensure bill is not a disconnect notice',
  ],
  drivers_license: [
    'Check expiration date is valid',
    'Verify name matches application',
    'Confirm address matches residence',
    'Check for any restrictions or endorsements',
  ],
  affidavit: [
    'Verify notary signature and seal present',
    'Check notary expiration date',
    'Confirm affiant signature matches name',
    'Ensure all required fields completed',
  ],
  default: [
    'Verify name matches application exactly',
    'Check address matches claimed residence',
    'Confirm document is not expired',
    'Ensure document is legible and complete',
  ],
};

function ValidationCheckItem({ result }: { result: ValidationResult }) {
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
      "flex items-start gap-2 p-2 rounded",
      result.pass_fail === 'pass' && "bg-success/5",
      result.pass_fail === 'warn' && "bg-warning/5",
      result.pass_fail === 'fail' && "bg-destructive/5"
    )}>
      {getIcon()}
      <div className="flex-1 min-w-0">
        <div className={cn(
          "text-sm font-medium",
          result.pass_fail === 'pass' && "text-success",
          result.pass_fail === 'warn' && "text-warning",
          result.pass_fail === 'fail' && "text-destructive"
        )}>
          {result.rule_name}
        </div>
        <div className="text-xs text-muted-foreground">{result.explanation}</div>
      </div>
    </div>
  );
}

export function EnhancedRulesSidebar({ 
  documentType,
  validationResults = [], 
  overallConfidence = 0,
  qualityFlags = []
}: EnhancedRulesSidebarProps) {
  const [validationOpen, setValidationOpen] = useState(true);
  const [residencyOpen, setResidencyOpen] = useState(true);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [tipsOpen, setTipsOpen] = useState(true);

  // Calculate decision readiness
  const passCount = validationResults.filter(r => r.pass_fail === 'pass').length;
  const warnCount = validationResults.filter(r => r.pass_fail === 'warn').length;
  const failCount = validationResults.filter(r => r.pass_fail === 'fail').length;
  
  let readiness: 'ready' | 'partial' | 'incomplete' = 'incomplete';
  if (validationResults.length > 0) {
    if (failCount === 0 && overallConfidence >= 85) {
      readiness = 'ready';
    } else if (failCount === 0 || (overallConfidence >= 70 && failCount <= 1)) {
      readiness = 'partial';
    }
  }

  const readinessConfig = {
    ready: { label: 'Ready for Decision', className: 'readiness-ready', icon: CheckCircle2 },
    partial: { label: 'Review Required', className: 'readiness-partial', icon: AlertTriangle },
    incomplete: { label: 'Issues Detected', className: 'readiness-incomplete', icon: XCircle },
  };

  const config = readinessConfig[readiness];
  const ReadinessIcon = config.icon;

  const tips = verificationTips[documentType || 'default'] || verificationTips.default;

  return (
    <div className="flex flex-col h-full overflow-hidden border-l border-border bg-card">
      {/* Decision Readiness Indicator */}
      <div className={cn('p-4 flex items-center gap-3', config.className)}>
        <ReadinessIcon className="h-6 w-6" />
        <div>
          <div className="font-semibold text-sm">{config.label}</div>
          <div className="text-xs opacity-80">
            {overallConfidence}% confidence • {passCount}✓ {warnCount}⚠ {failCount}✗
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {/* Validation Results */}
        <Collapsible open={validationOpen} onOpenChange={setValidationOpen}>
          <CollapsibleTrigger className="flex items-center justify-between w-full p-3 hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-primary" />
              <span className="font-medium text-sm">Validation Checks</span>
              {validationResults.length > 0 && (
                <Badge variant="secondary" className="text-[10px]">
                  {validationResults.length}
                </Badge>
              )}
            </div>
            {validationOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="px-3 pb-3 space-y-2">
              {validationResults.length > 0 ? (
                validationResults.map((result, idx) => (
                  <ValidationCheckItem key={idx} result={result} />
                ))
              ) : (
                <div className="text-sm text-muted-foreground italic py-2 text-center">
                  Process document to run validations
                </div>
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Quality Flags */}
        {qualityFlags.length > 0 && (
          <div className="px-3 py-3 border-t border-border">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="h-4 w-4 text-warning" />
              <span className="font-medium text-sm text-warning">Quality Issues</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {qualityFlags.map((flag, idx) => (
                <Badge key={idx} variant="pending" className="text-[10px]">
                  {flag.replace(/_/g, ' ')}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Residency Documentation */}
        <Collapsible open={residencyOpen} onOpenChange={setResidencyOpen}>
          <CollapsibleTrigger className="flex items-center justify-between w-full p-3 hover:bg-muted/50 transition-colors border-t border-border">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <span className="font-medium text-sm">Residency Requirements</span>
            </div>
            {residencyOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="px-3 pb-3">
              <div className="text-xs text-muted-foreground mb-2">Per SB2 §29.355(a-1):</div>
              <div className="space-y-1">
                {residencyDocs.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm text-muted-foreground">
                    {item.required ? (
                      <CheckCircle2 className="h-3 w-3 text-success" />
                    ) : (
                      <Circle className="h-3 w-3" />
                    )}
                    <span className={item.required ? 'text-foreground' : ''}>{item.doc}</span>
                  </div>
                ))}
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Approved Expenses */}
        <Collapsible open={expenseOpen} onOpenChange={setExpenseOpen}>
          <CollapsibleTrigger className="flex items-center justify-between w-full p-3 hover:bg-muted/50 transition-colors border-t border-border">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              <span className="font-medium text-sm">Approved Expenses</span>
            </div>
            {expenseOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="px-3 pb-3">
              <div className="text-xs text-muted-foreground mb-2">Per SB2 §29.360(c):</div>
              <div className="space-y-2">
                {expenseCategories.map((cat, idx) => (
                  <div key={idx} className="text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-foreground">{cat.name}</span>
                      <span className="text-[10px] text-muted-foreground font-mono">{cat.statute}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">{cat.description}</div>
                  </div>
                ))}
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Document-Specific Tips */}
        <Collapsible open={tipsOpen} onOpenChange={setTipsOpen}>
          <CollapsibleTrigger className="flex items-center justify-between w-full p-3 hover:bg-muted/50 transition-colors border-t border-border">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-accent" />
              <span className="font-medium text-sm">What to Verify</span>
            </div>
            {tipsOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="px-3 pb-3 space-y-1">
              {documentType && (
                <Badge variant="docType" className="mb-2 text-[10px]">
                  Tips for: {documentType.replace(/_/g, ' ')}
                </Badge>
              )}
              {tips.map((tip, idx) => (
                <div key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                  {tip}
                </div>
              ))}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    </div>
  );
}
