-- Create providers table
CREATE TABLE public.providers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_review',
  address_street1 TEXT,
  address_street2 TEXT,
  address_city TEXT,
  address_state TEXT,
  address_zip TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  website TEXT,
  accreditation_status TEXT,
  accreditation_expiry DATE,
  last_audit_date DATE,
  compliance_checklist JSONB DEFAULT '[]'::jsonb,
  total_transactions INTEGER DEFAULT 0,
  total_amount NUMERIC DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.providers ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Allow anonymous read providers" ON public.providers FOR SELECT USING (true);
CREATE POLICY "Allow anonymous insert providers" ON public.providers FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow anonymous update providers" ON public.providers FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can read providers" ON public.providers FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert providers" ON public.providers FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update providers" ON public.providers FOR UPDATE USING (true);

-- Update trigger
CREATE TRIGGER update_providers_updated_at
  BEFORE UPDATE ON public.providers
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();