-- Create enum types for document processing
CREATE TYPE public.doc_classification_type AS ENUM (
  'utility_bill',
  'lease_mortgage',
  'drivers_license',
  'state_id',
  'voter_registration',
  'government_letter',
  'affidavit',
  'irs_transcript',
  'w2',
  'pay_stub',
  'iep_504',
  'birth_certificate',
  'naturalization_cert',
  'consular_report',
  'us_passport',
  'permanent_resident_card',
  'immigration_order',
  'dhs_documentation',
  'other'
);

CREATE TYPE public.validation_status AS ENUM (
  'valid',
  'invalid',
  'partial',
  'not_found',
  'pending'
);

CREATE TYPE public.review_priority AS ENUM (
  'high',
  'medium',
  'low'
);

CREATE TYPE public.decision_type AS ENUM (
  'accept',
  'reject',
  'needs_info'
);

-- Create storage bucket for documents
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents',
  'documents',
  false,
  52428800, -- 50MB limit
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/tiff']
);

-- Create documents table with AI pipeline fields
CREATE TABLE public.documents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  application_id UUID,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_hash TEXT,
  file_size INTEGER,
  mime_type TEXT NOT NULL,
  page_count INTEGER DEFAULT 1,
  
  -- Intake metadata
  intake_channel TEXT NOT NULL DEFAULT 'portal_upload',
  intake_user_id UUID,
  intake_timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  source_notes TEXT,
  
  -- OCR results
  ocr_text TEXT,
  ocr_blocks JSONB,
  ocr_processed_at TIMESTAMPTZ,
  
  -- Classification
  doc_type public.doc_classification_type,
  doc_type_confidence INTEGER, -- 0-100
  classification_rationale TEXT,
  classification_processed_at TIMESTAMPTZ,
  
  -- Extracted fields
  extracted_fields JSONB DEFAULT '{}',
  extraction_processed_at TIMESTAMPTZ,
  
  -- Address validation
  address_raw TEXT,
  address_standardized TEXT,
  address_validation_status public.validation_status DEFAULT 'pending',
  address_validation_notes TEXT,
  
  -- Quality signals
  overall_confidence INTEGER, -- 0-100
  quality_flags TEXT[] DEFAULT ARRAY[]::TEXT[],
  review_priority public.review_priority DEFAULT 'medium',
  
  -- Validation results
  validation_results JSONB DEFAULT '[]',
  
  -- Processing status
  processing_status TEXT DEFAULT 'pending',
  processing_error TEXT,
  processing_started_at TIMESTAMPTZ,
  processing_completed_at TIMESTAMPTZ,
  
  -- Review status
  status TEXT NOT NULL DEFAULT 'pending_review',
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  reason_code TEXT,
  
  -- Page images/thumbnails
  page_images JSONB DEFAULT '[]',
  
  -- Version history
  version_history JSONB DEFAULT '[]',
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create document_decisions table for audit trail
CREATE TABLE public.document_decisions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  decision public.decision_type NOT NULL,
  reason_codes TEXT[] DEFAULT ARRAY[]::TEXT[],
  reviewer_notes TEXT,
  validation_results_snapshot JSONB,
  ai_assist_snapshot JSONB,
  extracted_fields_snapshot JSONB,
  reviewer_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create applications table
CREATE TABLE public.applications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  application_number TEXT NOT NULL UNIQUE,
  child_name TEXT NOT NULL,
  child_dob DATE,
  parent_name TEXT NOT NULL,
  parent_email TEXT,
  address_street1 TEXT,
  address_street2 TEXT,
  address_city TEXT,
  address_state TEXT,
  address_zip TEXT,
  address_standardized TEXT,
  status TEXT NOT NULL DEFAULT 'pending_review',
  priority TEXT DEFAULT 'medium',
  region TEXT,
  assigned_to UUID,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create eligibility_checklists table
CREATE TABLE public.eligibility_checklists (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  items JSONB DEFAULT '[]',
  completed_at TIMESTAMPTZ,
  completed_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create audit_log table for complete audit trail
CREATE TABLE public.audit_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  user_id UUID,
  user_name TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  details JSONB DEFAULT '{}',
  ip_address TEXT
);

-- Add foreign key to documents
ALTER TABLE public.documents
ADD CONSTRAINT fk_documents_application
FOREIGN KEY (application_id) REFERENCES public.applications(id) ON DELETE SET NULL;

-- Enable RLS on all tables
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eligibility_checklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Create policies - for now, allow authenticated users full access (RBAC will be added later)
CREATE POLICY "Authenticated users can read documents"
ON public.documents FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert documents"
ON public.documents FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update documents"
ON public.documents FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can read document_decisions"
ON public.document_decisions FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert document_decisions"
ON public.document_decisions FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can read applications"
ON public.applications FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert applications"
ON public.applications FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update applications"
ON public.applications FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can read eligibility_checklists"
ON public.eligibility_checklists FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert eligibility_checklists"
ON public.eligibility_checklists FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update eligibility_checklists"
ON public.eligibility_checklists FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can read audit_log"
ON public.audit_log FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert audit_log"
ON public.audit_log FOR INSERT
TO authenticated
WITH CHECK (true);

-- Storage policies for documents bucket
CREATE POLICY "Authenticated users can upload documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'documents');

CREATE POLICY "Authenticated users can view documents"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'documents');

CREATE POLICY "Authenticated users can update documents"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'documents');

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_documents_updated_at
BEFORE UPDATE ON public.documents
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_applications_updated_at
BEFORE UPDATE ON public.applications
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_eligibility_checklists_updated_at
BEFORE UPDATE ON public.eligibility_checklists
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();