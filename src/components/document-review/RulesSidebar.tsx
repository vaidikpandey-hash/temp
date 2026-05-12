import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  CheckCircle2, 
  Circle, 
  XCircle, 
  ChevronDown, 
  ChevronRight,
  FileText,
  HelpCircle,
  Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface RulesSidebarProps {
  eligibilityChecklist: {
    id: string;
    category: string;
    requirement: string;
    description: string;
    status: string;
    documentId?: string;
  }[];
  decisionReadiness: 'ready' | 'partial' | 'incomplete';
}

const residencyDocs = [
  'Utility bill (within 60 days)',
  'Lease or mortgage statement',
  "Driver's license or state ID",
  'Voter registration card',
  'Letter from US government agency',
  'Notarized affidavit of residency',
];

const expenseCategories = [
  { name: 'Tuition & Fees', description: 'School tuition and mandatory fees' },
  { name: 'Textbooks', description: 'Required textbooks and curriculum' },
  { name: 'Tutoring', description: 'Academic tutoring services' },
  { name: 'Therapy', description: 'Educational therapy services' },
  { name: 'Transportation', description: 'To/from educational activities' },
  { name: 'Technology', description: 'Computers and educational software' },
];

const verificationTips = [
  'Verify name matches application exactly',
  'Check address matches claimed residence',
  'Confirm document is not expired',
  'Ensure document is legible and complete',
  'Verify notarization for affidavits',
];

function ChecklistItemRow({ item }: { item: RulesSidebarProps['eligibilityChecklist'][0] }) {
  const getStatusIcon = () => {
    switch (item.status) {
      case 'verified':
        return <CheckCircle2 className="h-4 w-4 text-success" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-destructive" />;
      default:
        return <Circle className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <div className="checklist-item">
      {getStatusIcon()}
      <div className="flex-1 min-w-0">
        <div className={cn(
          "text-sm",
          item.status === 'verified' ? 'text-foreground' : 'text-muted-foreground'
        )}>
          {item.requirement}
        </div>
        {item.documentId && (
          <div className="flex items-center gap-1 mt-0.5">
            <FileText className="h-3 w-3 text-muted-foreground" />
            <span className="text-xs text-muted-foreground truncate">
              {item.documentId}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function RulesSidebar({ eligibilityChecklist, decisionReadiness }: RulesSidebarProps) {
  const [eligibilityOpen, setEligibilityOpen] = useState(true);
  const [residencyOpen, setResidencyOpen] = useState(true);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [tipsOpen, setTipsOpen] = useState(true);

  const readinessConfig = {
    ready: { label: 'Ready for Decision', className: 'readiness-ready', icon: CheckCircle2 },
    partial: { label: 'Partially Complete', className: 'readiness-partial', icon: HelpCircle },
    incomplete: { label: 'Incomplete', className: 'readiness-incomplete', icon: XCircle },
  };

  const readiness = readinessConfig[decisionReadiness];
  const ReadinessIcon = readiness.icon;

  const eligibilityItems = eligibilityChecklist.filter(i => i.category === 'eligibility');
  const residencyItems = eligibilityChecklist.filter(i => i.category === 'residency');
  const identityItems = eligibilityChecklist.filter(i => i.category === 'identity');

  return (
    <div className="flex flex-col h-full overflow-hidden border-l border-border bg-card">
      {/* Decision Readiness Indicator */}
      <div className={cn('p-4 flex items-center gap-2', readiness.className)}>
        <ReadinessIcon className="h-5 w-5" />
        <div>
          <div className="font-semibold text-sm">{readiness.label}</div>
          <div className="text-xs opacity-80">
            {eligibilityChecklist.filter(i => i.status === 'verified').length} of {eligibilityChecklist.length} items verified
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {/* Eligibility Section */}
        <Collapsible open={eligibilityOpen} onOpenChange={setEligibilityOpen}>
          <CollapsibleTrigger className="flex items-center justify-between w-full p-3 hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              <span className="font-medium text-sm">Eligibility (SB2 §29.355)</span>
            </div>
            {eligibilityOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="px-3 pb-3 space-y-1">
              {eligibilityItems.map(item => (
                <ChecklistItemRow key={item.id} item={item} />
              ))}
              {identityItems.map(item => (
                <ChecklistItemRow key={item.id} item={item} />
              ))}
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Residency Documentation */}
        <Collapsible open={residencyOpen} onOpenChange={setResidencyOpen}>
          <CollapsibleTrigger className="flex items-center justify-between w-full p-3 hover:bg-muted/50 transition-colors border-t border-border">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <span className="font-medium text-sm">Residency (§29.355(a-1))</span>
            </div>
            {residencyOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="px-3 pb-3">
              <div className="text-xs text-muted-foreground mb-2">Acceptable document types:</div>
              <div className="space-y-1">
                {residencyDocs.map((doc, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Circle className="h-2 w-2" />
                    {doc}
                  </div>
                ))}
              </div>
              <div className="mt-3 space-y-1">
                {residencyItems.map(item => (
                  <ChecklistItemRow key={item.id} item={item} />
                ))}
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Approved Expenses */}
        <Collapsible open={expenseOpen} onOpenChange={setExpenseOpen}>
          <CollapsibleTrigger className="flex items-center justify-between w-full p-3 hover:bg-muted/50 transition-colors border-t border-border">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <span className="font-medium text-sm">Expenses (§29.360(c))</span>
            </div>
            {expenseOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="px-3 pb-3">
              <div className="text-xs text-muted-foreground mb-2">Approved expense categories:</div>
              <div className="space-y-2">
                {expenseCategories.map((cat, idx) => (
                  <div key={idx} className="text-sm">
                    <div className="font-medium text-foreground">{cat.name}</div>
                    <div className="text-xs text-muted-foreground">{cat.description}</div>
                  </div>
                ))}
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Quick Tips */}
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
              {verificationTips.map((tip, idx) => (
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
