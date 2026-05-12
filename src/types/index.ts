// User and Role Types
export type UserRole = 'eao_reviewer' | 'eao_supervisor' | 'auditor' | 'provider_reviewer' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: Date;
  lastLogin?: Date;
}

// Application Types
export type ApplicationStatus = 'submitted' | 'pending_review' | 'under_review' | 'approved' | 'denied' | 'needs_more_info';

export interface Application {
  id: string;
  applicationNumber: string;
  childName: string;
  childDob: Date;
  parentName: string;
  parentEmail: string;
  address: Address;
  status: ApplicationStatus;
  submittedAt: Date;
  assignedTo?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  documents: Document[];
  eligibilityChecklist?: EligibilityChecklist;
  region?: string;
}

export interface Address {
  street1: string;
  street2?: string;
  city: string;
  state: string;
  zip: string;
  standardized?: string;
}

// Document Types
export type DocumentType = 
  | 'utility_bill'
  | 'lease_mortgage'
  | 'drivers_license'
  | 'state_id'
  | 'voter_registration'
  | 'government_letter'
  | 'affidavit'
  | 'irs_transcript'
  | 'w2'
  | 'pay_stub'
  | 'iep_504'
  | 'birth_certificate'
  | 'naturalization_cert'
  | 'consular_report'
  | 'us_passport'
  | 'permanent_resident_card'
  | 'immigration_order'
  | 'dhs_documentation'
  | 'other';

export type DocumentStatus = 'pending_classification' | 'pending_review' | 'accepted' | 'rejected' | 'needs_more_info';

export type IntakeChannel = 'portal_upload' | 'email' | 'manual_scan' | 'bulk_upload';

export interface Document {
  id: string;
  applicationId?: string;
  fileName: string;
  fileUrl: string;
  fileHash: string;
  fileSize: number;
  mimeType: string;
  pageCount: number;
  documentType?: DocumentType;
  status: DocumentStatus;
  intakeChannel: IntakeChannel;
  intakeUser: string;
  intakeTimestamp: Date;
  sourceNotes?: string;
  extractedFields?: ExtractedFields;
  confidence?: number;
  reviewedBy?: string;
  reviewedAt?: Date;
  reviewNotes?: string;
  reasonCode?: string;
  mismatchFlags?: MismatchFlag[];
  versionHistory: DocumentVersion[];
}

export interface DocumentVersion {
  version: number;
  timestamp: Date;
  userId: string;
  action: string;
  notes?: string;
}

export interface ExtractedFields {
  applicantName?: { value: string; confidence: number };
  childName?: { value: string; confidence: number };
  parentName?: { value: string; confidence: number };
  address?: { value: string; confidence: number };
  documentType?: { value: string; confidence: number };
  issueDate?: { value: string; confidence: number };
  expirationDate?: { value: string; confidence: number };
  statementDate?: { value: string; confidence: number };
  accountNumber?: { value: string; confidence: number };
  notaryPresent?: { value: boolean; confidence: number };
  [key: string]: { value: any; confidence: number } | undefined;
}

export interface MismatchFlag {
  field: string;
  expected: string;
  found: string;
  severity: 'warning' | 'error';
}

// Eligibility Checklist
export interface EligibilityChecklist {
  id: string;
  applicationId: string;
  items: ChecklistItem[];
  completedAt?: Date;
  completedBy?: string;
}

export interface ChecklistItem {
  id: string;
  category: 'eligibility' | 'residency' | 'identity' | 'income';
  requirement: string;
  description: string;
  status: 'pending' | 'verified' | 'failed' | 'not_applicable';
  documentId?: string;
  notes?: string;
  verifiedBy?: string;
  verifiedAt?: Date;
}

// Transaction Types
export type ExpenseCategory = 
  | 'tuition_fees'
  | 'textbooks'
  | 'curriculum'
  | 'tutoring'
  | 'educational_therapy'
  | 'transportation'
  | 'technology'
  | 'supplies'
  | 'assessments'
  | 'other_approved';

export type TransactionStatus = 'pending' | 'approved' | 'denied' | 'under_review';

export interface Transaction {
  id: string;
  applicationId: string;
  amount: number;
  category: ExpenseCategory;
  provider: string;
  providerId?: string;
  description: string;
  requestDate: Date;
  status: TransactionStatus;
  documents: string[];
  reviewedBy?: string;
  reviewedAt?: Date;
  reasonCode?: string;
  notes?: string;
}

// Provider Types
export type ProviderStatus = 'active' | 'suspended' | 'pending_review' | 'inactive';

export interface Provider {
  id: string;
  name: string;
  type: string;
  status: ProviderStatus;
  address: Address;
  contactEmail: string;
  contactPhone: string;
  accreditationStatus: string;
  lastAuditDate?: Date;
  evidenceDocuments: string[];
  complianceChecklist: ProviderChecklistItem[];
}

export interface ProviderChecklistItem {
  id: string;
  requirement: string;
  status: 'pending' | 'verified' | 'failed';
  documentId?: string;
  verifiedAt?: Date;
}

// Audit Types
export interface AuditBatch {
  id: string;
  batchNumber: string;
  createdAt: Date;
  createdBy: string;
  populationStartDate: Date;
  populationEndDate: Date;
  region?: string;
  totalPopulation: number;
  sampleSize: number;
  samplePercentage: number;
  randomSeed: string;
  status: 'pending' | 'in_progress' | 'completed';
  items: AuditBatchItem[];
}

export interface AuditBatchItem {
  id: string;
  batchId: string;
  applicationId: string;
  status: 'pending' | 'reviewed' | 'finding_noted';
  assignedTo?: string;
  reviewedAt?: Date;
  findings?: AuditFinding[];
}

export interface AuditFinding {
  id: string;
  type: 'eligibility' | 'residency' | 'expense' | 'documentation' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  recommendation?: string;
  createdAt: Date;
  createdBy: string;
}

// Audit Log
export interface AuditLogEntry {
  id: string;
  timestamp: Date;
  userId: string;
  userName: string;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, any>;
  ipAddress?: string;
}

// AI Assist Types
export interface AIReviewSuggestion {
  documentType: string;
  documentTypeRationale: string;
  extractedFields: ExtractedFields;
  potentialIssues: string[];
  recommendation: 'approve' | 'deny' | 'needs_review';
  recommendationRationale: string;
  confidence: number;
  draftNote: string;
}

// Dashboard Types
export interface DashboardMetrics {
  applicationsPendingReview: number;
  documentsPendingClassification: number;
  transactionsPendingSample: number;
  providerEvidencePending: number;
  denialRate: number;
  avgReviewTime: number;
  todayApprovals: number;
  todayDenials: number;
}

export interface ChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    backgroundColor?: string[];
  }[];
}
