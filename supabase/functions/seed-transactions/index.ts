import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const testTransactions = [
  {
    amount: 2500.00,
    category: 'tuition_fees',
    providerName: 'Heritage Academy',
    providerId: 'prov-001',
    description: 'Spring 2025 Tuition Payment',
    requestDate: '2025-01-15',
    status: 'approved',
    receiptConfidence: 94,
    receiptExtractedFields: {
      vendor_name: 'Heritage Academy',
      vendor_address: '1000 Education Lane, Austin, TX 78701',
      receipt_date: '2025-01-15',
      receipt_number: '2025-0147',
      student_name: 'Emma Thompson',
      parent_name: 'Jennifer Thompson',
      amount: '$2,500.00',
      payment_method: 'ESA Account',
    },
    receiptValidationResults: [
      { rule_id: 'vendor_approved', rule_name: 'Vendor Approved', pass_fail: 'pass', severity: 'error', explanation: 'Heritage Academy is an approved ESA provider' },
      { rule_id: 'amount_match', rule_name: 'Amount Match', pass_fail: 'pass', severity: 'error', explanation: 'Receipt amount matches request' },
      { rule_id: 'student_match', rule_name: 'Student Match', pass_fail: 'pass', severity: 'error', explanation: 'Student name matches application' },
      { rule_id: 'category_eligible', rule_name: 'Category Eligible', pass_fail: 'pass', severity: 'error', explanation: 'Tuition is an approved expense category' },
    ],
    qualityFlags: [],
    applicationParent: 'Jennifer Thompson',
    applicationChild: 'Emma Thompson',
    auditStatus: 'audited',
    auditFindings: [],
  },
  {
    amount: 450.00,
    category: 'textbooks',
    providerName: 'Educational Supply Co',
    providerId: 'prov-002',
    description: 'Curriculum materials and textbooks - Grade 4',
    requestDate: '2025-01-08',
    status: 'pending',
    receiptConfidence: 87,
    receiptExtractedFields: {
      vendor_name: 'Educational Supply Co',
      vendor_address: '500 Commerce Street, Dallas, TX 75201',
      invoice_number: 'INV-2025-3892',
      invoice_date: '2025-01-08',
      customer_name: 'Jennifer Thompson',
      items: [
        'Math Curriculum Set - $185.00',
        'Science Textbook Grade 4 - $89.00',
        'Workbook Bundle - $95.00',
        'Educational Materials - $81.00',
      ],
      subtotal: '$450.00',
      tax: '$0.00',
      total: '$450.00',
    },
    receiptValidationResults: [
      { rule_id: 'vendor_approved', rule_name: 'Vendor Approved', pass_fail: 'pass', severity: 'error', explanation: 'Educational Supply Co is an approved curriculum provider' },
      { rule_id: 'amount_match', rule_name: 'Amount Match', pass_fail: 'pass', severity: 'error', explanation: 'Invoice total matches request amount' },
      { rule_id: 'itemized_receipt', rule_name: 'Itemized Receipt', pass_fail: 'pass', severity: 'warning', explanation: 'Receipt includes itemized breakdown' },
      { rule_id: 'category_eligible', rule_name: 'Category Eligible', pass_fail: 'pass', severity: 'error', explanation: 'Textbooks/curriculum is an approved expense' },
    ],
    qualityFlags: [],
    applicationParent: 'Jennifer Thompson',
    applicationChild: 'Emma Thompson',
    auditStatus: 'not_audited',
    auditFindings: [],
  },
  {
    amount: 1200.00,
    category: 'tutoring',
    providerName: 'Math Excellence Tutoring',
    providerId: 'prov-003',
    description: 'Monthly tutoring services - January 2025',
    requestDate: '2025-01-05',
    status: 'under_review',
    receiptConfidence: 78,
    receiptExtractedFields: {
      vendor_name: 'Math Excellence Tutoring',
      vendor_address: '200 Learning Center Way, Houston, TX 77001',
      invoice_number: 'MET-2025-0089',
      invoice_date: '2025-01-05',
      parent_name: 'Robert Davis',
      student_name: 'Michael Davis',
      service_description: '8 one-hour tutoring sessions @ $150/session',
      tutor_name: 'Sarah Mitchell, Certified Math Educator',
      total_due: '$1,200.00',
    },
    receiptValidationResults: [
      { rule_id: 'vendor_approved', rule_name: 'Vendor Approved', pass_fail: 'warn', severity: 'warning', explanation: 'Math Excellence Tutoring is pending full approval' },
      { rule_id: 'amount_match', rule_name: 'Amount Match', pass_fail: 'pass', severity: 'error', explanation: 'Invoice total matches request' },
      { rule_id: 'tutor_credentials', rule_name: 'Tutor Credentials', pass_fail: 'warn', severity: 'warning', explanation: 'Tutor certification needs verification' },
      { rule_id: 'category_eligible', rule_name: 'Category Eligible', pass_fail: 'pass', severity: 'error', explanation: 'Tutoring is an approved expense category' },
    ],
    qualityFlags: ['pending_vendor_approval', 'credential_verification_needed'],
    applicationParent: 'Robert Davis',
    applicationChild: 'Michael Davis',
    auditStatus: 'selected_for_audit',
    auditFindings: [],
  },
  {
    amount: 800.00,
    category: 'educational_therapy',
    providerName: 'Learning Solutions LLC',
    providerId: 'prov-004',
    description: 'Occupational therapy sessions - December 2024',
    requestDate: '2024-12-15',
    status: 'denied',
    receiptConfidence: 62,
    receiptExtractedFields: {
      vendor_name: 'Learning Solutions LLC',
      vendor_address: '450 Wellness Drive, Fort Worth, TX 76102',
      receipt_number: 'LS-2024-4521',
      date: '2024-12-15',
      patient_name: 'Olivia Brown',
      guardian_name: 'David Brown',
      services: '4 Occupational Therapy Sessions @ $200',
      therapist: 'Dr. Amanda Pierce, OTD',
      total: '$800.00',
      note: 'MISSING SUPPORTING IEP DOCUMENTATION',
    },
    receiptValidationResults: [
      { rule_id: 'vendor_approved', rule_name: 'Vendor Approved', pass_fail: 'pass', severity: 'error', explanation: 'Learning Solutions LLC is an approved therapy provider' },
      { rule_id: 'amount_match', rule_name: 'Amount Match', pass_fail: 'pass', severity: 'error', explanation: 'Receipt amount matches request' },
      { rule_id: 'iep_documentation', rule_name: 'IEP Documentation', pass_fail: 'fail', severity: 'error', explanation: 'Educational therapy requires IEP/504 plan documentation' },
      { rule_id: 'therapy_justification', rule_name: 'Therapy Justification', pass_fail: 'fail', severity: 'error', explanation: 'No supporting documentation for medical necessity' },
    ],
    qualityFlags: ['missing_iep_documentation', 'missing_medical_justification'],
    applicationParent: 'David Brown',
    applicationChild: 'Olivia Brown',
    auditStatus: 'audited',
    auditFindings: [
      { finding_id: 'AF-001', type: 'documentation_gap', description: 'Missing IEP/504 plan to support therapy expense', severity: 'critical', recommendation: 'Denial upheld - documentation required per ESA statute' },
    ],
  },
  {
    amount: 675.00,
    category: 'curriculum',
    providerName: 'Classical Education Press',
    providerId: 'prov-005',
    description: 'Classical curriculum package - 5th grade',
    requestDate: '2025-01-10',
    status: 'approved',
    receiptConfidence: 91,
    receiptExtractedFields: {
      vendor_name: 'Classical Education Press',
      order_number: 'CEP-20250110-4892',
      order_date: '2025-01-10',
      customer: 'Ana Martinez',
      items: ['Latin I Complete Set - $225.00', 'Logic Fundamentals - $150.00', 'Classical Literature Collection - $300.00'],
      shipping: '$0.00',
      total: '$675.00',
    },
    receiptValidationResults: [
      { rule_id: 'vendor_approved', rule_name: 'Vendor Approved', pass_fail: 'pass', severity: 'error', explanation: 'Classical Education Press is an approved curriculum provider' },
      { rule_id: 'amount_match', rule_name: 'Amount Match', pass_fail: 'pass', severity: 'error', explanation: 'Order total matches request' },
      { rule_id: 'category_eligible', rule_name: 'Category Eligible', pass_fail: 'pass', severity: 'error', explanation: 'Curriculum materials are approved expenses' },
    ],
    qualityFlags: [],
    applicationParent: 'Ana Martinez',
    applicationChild: 'Sophia Martinez',
    auditStatus: 'not_audited',
    auditFindings: [],
  },
  {
    amount: 1850.00,
    category: 'tuition_fees',
    providerName: 'Bright Futures Academy',
    providerId: 'prov-006',
    description: 'February 2025 Tuition',
    requestDate: '2025-01-20',
    status: 'pending',
    receiptConfidence: 89,
    receiptExtractedFields: {
      school_name: 'Bright Futures Academy',
      invoice_date: '2025-01-20',
      student: 'Michael Davis',
      parent: 'Robert Davis',
      description: 'Monthly Tuition - February 2025',
      amount: '$1,850.00',
    },
    receiptValidationResults: [
      { rule_id: 'vendor_approved', rule_name: 'Vendor Approved', pass_fail: 'pass', severity: 'error', explanation: 'Bright Futures Academy is accredited' },
      { rule_id: 'amount_match', rule_name: 'Amount Match', pass_fail: 'pass', severity: 'error', explanation: 'Invoice matches request' },
      { rule_id: 'category_eligible', rule_name: 'Category Eligible', pass_fail: 'pass', severity: 'error', explanation: 'Tuition is approved' },
    ],
    qualityFlags: [],
    applicationParent: 'Robert Davis',
    applicationChild: 'Michael Davis',
    auditStatus: 'not_audited',
    auditFindings: [],
  },
];

const expenseCategories: Record<string, string> = {
  tuition_fees: 'Tuition & Fees',
  textbooks: 'Textbooks & Curriculum',
  tutoring: 'Tutoring Services',
  educational_therapy: 'Educational Therapy',
  curriculum: 'Curriculum Materials',
  technology: 'Educational Technology',
  special_needs: 'Special Needs Services',
  transportation: 'Transportation',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('Starting transaction seeding...');

    // Delete existing test transactions
    await supabase.from('transactions').delete().neq('id', '00000000-0000-0000-0000-000000000000');

    const results = [];

    for (const txn of testTransactions) {
      // Find or create application
      let applicationId: string | null = null;
      
      const { data: existingApp } = await supabase
        .from('applications')
        .select('id')
        .eq('parent_name', txn.applicationParent)
        .single();

      if (existingApp) {
        applicationId = existingApp.id;
      } else {
        const appNumber = `ESA-2025-${String(Math.floor(Math.random() * 10000)).padStart(5, '0')}`;
        const { data: newApp } = await supabase
          .from('applications')
          .insert({
            application_number: appNumber,
            parent_name: txn.applicationParent,
            child_name: txn.applicationChild,
            status: 'approved',
          })
          .select('id')
          .single();
        
        if (newApp) applicationId = newApp.id;
      }

      // Create transaction
      const { data: txnData, error: txnError } = await supabase
        .from('transactions')
        .insert({
          application_id: applicationId,
          amount: txn.amount,
          category: txn.category,
          provider_name: txn.providerName,
          provider_id: txn.providerId,
          description: txn.description,
          request_date: txn.requestDate,
          status: txn.status,
          receipt_file_path: `test-receipts/${txn.category}.jpg`,
          receipt_file_name: `${txn.providerName.replace(/\s+/g, '_')}_receipt.jpg`,
          receipt_mime_type: 'image/jpeg',
          receipt_confidence: txn.receiptConfidence,
          receipt_extracted_fields: txn.receiptExtractedFields,
          receipt_validation_results: txn.receiptValidationResults,
          receipt_quality_flags: txn.qualityFlags,
          audit_status: txn.auditStatus,
          audit_findings: txn.auditFindings,
          review_notes: txn.status === 'denied' ? 'Missing required documentation per ESA statute requirements.' : null,
          reason_code: txn.status === 'denied' ? 'MISSING_DOCUMENTATION' : null,
        })
        .select('id')
        .single();

      if (txnError) {
        console.error('Error creating transaction:', txnError);
        results.push({ provider: txn.providerName, success: false, error: txnError.message });
      } else {
        results.push({ provider: txn.providerName, success: true, id: txnData?.id });
      }
    }

    // Create audit batch
    const { data: batchData } = await supabase
      .from('audit_batches')
      .upsert({
        batch_number: 'AUDIT-2025-Q1-001',
        population_start_date: '2024-10-01',
        population_end_date: '2024-12-31',
        region: 'All Regions',
        total_population: 1250,
        sample_size: 125,
        sample_percentage: 10.00,
        random_seed: `seed-${Date.now()}`,
        status: 'in_progress',
      }, { onConflict: 'batch_number' })
      .select('id')
      .single();

    return new Response(
      JSON.stringify({
        success: true,
        message: `Seeded ${results.filter(r => r.success).length} transactions`,
        results,
        auditBatchId: batchData?.id,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Seeding error:', error);
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
