-- Allow anonymous read access to documents and applications for demo purposes
CREATE POLICY "Allow anonymous read documents"
ON public.documents FOR SELECT
TO anon
USING (true);

CREATE POLICY "Allow anonymous read applications"
ON public.applications FOR SELECT
TO anon
USING (true);

CREATE POLICY "Allow anonymous read eligibility_checklists"
ON public.eligibility_checklists FOR SELECT
TO anon
USING (true);

CREATE POLICY "Allow anonymous read audit_log"
ON public.audit_log FOR SELECT
TO anon
USING (true);

-- Also allow anon insert for demo (document upload/decisions without auth)
CREATE POLICY "Allow anonymous insert documents"
ON public.documents FOR INSERT
TO anon
WITH CHECK (true);

CREATE POLICY "Allow anonymous update documents"
ON public.documents FOR UPDATE
TO anon
USING (true);

CREATE POLICY "Allow anonymous insert document_decisions"
ON public.document_decisions FOR INSERT
TO anon
WITH CHECK (true);

CREATE POLICY "Allow anonymous read document_decisions"
ON public.document_decisions FOR SELECT
TO anon
USING (true);

CREATE POLICY "Allow anonymous insert audit_log"
ON public.audit_log FOR INSERT
TO anon
WITH CHECK (true);

-- Allow anon access to storage for demo
CREATE POLICY "Allow anonymous view storage"
ON storage.objects FOR SELECT
TO anon
USING (bucket_id = 'documents');

CREATE POLICY "Allow anonymous upload storage"
ON storage.objects FOR INSERT
TO anon
WITH CHECK (bucket_id = 'documents');