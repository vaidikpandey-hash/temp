-- Create transactions table for ESA payment requests
CREATE TABLE public.transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  application_id UUID REFERENCES public.applications(id),
  amount DECIMAL(10,2) NOT NULL,
  category TEXT NOT NULL,
  provider_name TEXT NOT NULL,
  provider_id TEXT,
  description TEXT,
  request_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'pending',
  receipt_file_path TEXT,
  receipt_file_name TEXT,
  receipt_mime_type TEXT,
  receipt_confidence INTEGER,
  receipt_extracted_fields JSONB DEFAULT '{}'::jsonb,
  receipt_validation_results JSONB DEFAULT '[]'::jsonb,
  receipt_quality_flags TEXT[] DEFAULT ARRAY[]::TEXT[],
  reviewed_by UUID,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  review_notes TEXT,
  reason_code TEXT,
  audit_status TEXT DEFAULT 'not_audited',
  audit_batch_id UUID,
  audit_findings JSONB DEFAULT '[]'::jsonb,
  audited_by UUID,
  audited_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create audit_batches table for tracking audit samples
CREATE TABLE public.audit_batches (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  batch_number TEXT NOT NULL UNIQUE,
  created_by UUID,
  population_start_date DATE NOT NULL,
  population_end_date DATE NOT NULL,
  region TEXT DEFAULT 'All Regions',
  total_population INTEGER NOT NULL,
  sample_size INTEGER NOT NULL,
  sample_percentage DECIMAL(5,2) DEFAULT 10.00,
  random_seed TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on transactions
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_batches ENABLE ROW LEVEL SECURITY;

-- Anonymous and authenticated read/write for demo
CREATE POLICY "Allow anonymous read transactions" ON public.transactions FOR SELECT USING (true);
CREATE POLICY "Allow anonymous insert transactions" ON public.transactions FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow anonymous update transactions" ON public.transactions FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can read transactions" ON public.transactions FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert transactions" ON public.transactions FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update transactions" ON public.transactions FOR UPDATE USING (true);

CREATE POLICY "Allow anonymous read audit_batches" ON public.audit_batches FOR SELECT USING (true);
CREATE POLICY "Allow anonymous insert audit_batches" ON public.audit_batches FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow anonymous update audit_batches" ON public.audit_batches FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can read audit_batches" ON public.audit_batches FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert audit_batches" ON public.audit_batches FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update audit_batches" ON public.audit_batches FOR UPDATE USING (true);

-- Add update triggers
CREATE TRIGGER update_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_audit_batches_updated_at
  BEFORE UPDATE ON public.audit_batches
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();