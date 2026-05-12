import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const testProviders = [
  {
    name: 'Heritage Academy of Texas',
    type: 'Private School',
    status: 'active',
    address_street1: '1200 Education Boulevard',
    address_city: 'Austin',
    address_state: 'TX',
    address_zip: '78701',
    contact_email: 'admissions@heritageacademytx.edu',
    contact_phone: '(512) 555-0100',
    website: 'https://heritageacademytx.edu',
    accreditation_status: 'TEPSAC Accredited',
    accreditation_expiry: '2026-08-15',
    last_audit_date: '2024-06-15',
    total_transactions: 47,
    total_amount: 125000,
    compliance_checklist: [
      { id: 'pc-1', requirement: 'Third-party financial audit', status: 'verified', verified_at: '2024-06-15' },
      { id: 'pc-2', requirement: 'TEPSAC accreditation certificate', status: 'verified', verified_at: '2024-06-15' },
      { id: 'pc-3', requirement: 'Background check compliance', status: 'verified', verified_at: '2024-06-15' },
      { id: 'pc-4', requirement: 'Insurance documentation', status: 'verified', verified_at: '2024-06-15' },
    ],
  },
  {
    name: 'Texas Educational Supply Co',
    type: 'Curriculum Provider',
    status: 'active',
    address_street1: '500 Commerce Street',
    address_city: 'Dallas',
    address_state: 'TX',
    address_zip: '75201',
    contact_email: 'orders@texasedusupply.com',
    contact_phone: '(214) 555-0200',
    website: 'https://texasedusupply.com',
    accreditation_status: 'N/A',
    last_audit_date: '2024-08-01',
    total_transactions: 89,
    total_amount: 45600,
    compliance_checklist: [
      { id: 'pc-5', requirement: 'Texas business license', status: 'verified', verified_at: '2024-08-01' },
      { id: 'pc-6', requirement: 'Product catalog approval', status: 'verified', verified_at: '2024-08-01' },
      { id: 'pc-7', requirement: 'Pricing transparency', status: 'verified', verified_at: '2024-08-01' },
    ],
  },
  {
    name: 'Math Excellence Tutoring',
    type: 'Tutoring Service',
    status: 'active',
    address_street1: '200 Learning Center Way',
    address_city: 'Houston',
    address_state: 'TX',
    address_zip: '77001',
    contact_email: 'info@mathexcellence.com',
    contact_phone: '(713) 555-0300',
    website: 'https://mathexcellence.com',
    accreditation_status: 'TEA Approved',
    accreditation_expiry: '2025-12-31',
    last_audit_date: '2024-09-15',
    total_transactions: 156,
    total_amount: 78000,
    compliance_checklist: [
      { id: 'pc-8', requirement: 'Instructor credentials', status: 'verified', verified_at: '2024-09-15' },
      { id: 'pc-9', requirement: 'Insurance verification', status: 'verified', verified_at: '2024-09-15' },
      { id: 'pc-10', requirement: 'Background checks', status: 'verified', verified_at: '2024-09-15' },
    ],
  },
  {
    name: 'Lone Star Speech Therapy',
    type: 'Therapy Service',
    status: 'active',
    address_street1: '800 Medical Center Drive',
    address_city: 'San Antonio',
    address_state: 'TX',
    address_zip: '78205',
    contact_email: 'appointments@lonestarspeech.com',
    contact_phone: '(210) 555-0400',
    website: 'https://lonestarspeech.com',
    accreditation_status: 'ASHA Certified',
    accreditation_expiry: '2026-03-01',
    last_audit_date: '2024-07-20',
    total_transactions: 234,
    total_amount: 187200,
    compliance_checklist: [
      { id: 'pc-11', requirement: 'ASHA certification', status: 'verified', verified_at: '2024-07-20' },
      { id: 'pc-12', requirement: 'State license', status: 'verified', verified_at: '2024-07-20' },
      { id: 'pc-13', requirement: 'Liability insurance', status: 'verified', verified_at: '2024-07-20' },
      { id: 'pc-14', requirement: 'HIPAA compliance', status: 'verified', verified_at: '2024-07-20' },
    ],
  },
  {
    name: 'Fort Worth Learning Center',
    type: 'Learning Center',
    status: 'pending_review',
    address_street1: '1500 Education Parkway',
    address_city: 'Fort Worth',
    address_state: 'TX',
    address_zip: '76102',
    contact_email: 'info@fwlearning.com',
    contact_phone: '(817) 555-0500',
    website: 'https://fwlearning.com',
    accreditation_status: 'Pending Review',
    total_transactions: 0,
    total_amount: 0,
    compliance_checklist: [
      { id: 'pc-15', requirement: 'Business license', status: 'pending' },
      { id: 'pc-16', requirement: 'Instructor credentials', status: 'pending' },
      { id: 'pc-17', requirement: 'Facility inspection', status: 'pending' },
    ],
  },
  {
    name: 'Texas Virtual Academy',
    type: 'Online School',
    status: 'active',
    address_street1: '2200 Digital Drive',
    address_city: 'Plano',
    address_state: 'TX',
    address_zip: '75024',
    contact_email: 'enroll@texasvirtualacademy.org',
    contact_phone: '(469) 555-0600',
    website: 'https://texasvirtualacademy.org',
    accreditation_status: 'TEA Accredited',
    accreditation_expiry: '2027-06-30',
    last_audit_date: '2024-05-10',
    total_transactions: 312,
    total_amount: 234000,
    compliance_checklist: [
      { id: 'pc-18', requirement: 'TEA accreditation', status: 'verified', verified_at: '2024-05-10' },
      { id: 'pc-19', requirement: 'Curriculum approval', status: 'verified', verified_at: '2024-05-10' },
      { id: 'pc-20', requirement: 'Data privacy compliance', status: 'verified', verified_at: '2024-05-10' },
      { id: 'pc-21', requirement: 'Technical infrastructure audit', status: 'verified', verified_at: '2024-05-10' },
    ],
  },
  {
    name: 'Bluebonnet Music Academy',
    type: 'Enrichment',
    status: 'suspended',
    address_street1: '400 Arts Lane',
    address_city: 'Round Rock',
    address_state: 'TX',
    address_zip: '78664',
    contact_email: 'lessons@bluebonnetmusic.com',
    contact_phone: '(512) 555-0700',
    website: 'https://bluebonnetmusic.com',
    accreditation_status: 'Suspended',
    last_audit_date: '2024-10-01',
    total_transactions: 28,
    total_amount: 8400,
    compliance_checklist: [
      { id: 'pc-22', requirement: 'Instructor credentials', status: 'failed', notes: 'Missing documentation for 2 instructors' },
      { id: 'pc-23', requirement: 'Background checks', status: 'failed', notes: 'Expired background checks' },
      { id: 'pc-24', requirement: 'Insurance verification', status: 'verified', verified_at: '2024-10-01' },
    ],
  },
  {
    name: 'Gulf Coast OT Services',
    type: 'Therapy Service',
    status: 'active',
    address_street1: '600 Therapy Center Road',
    address_city: 'Corpus Christi',
    address_state: 'TX',
    address_zip: '78401',
    contact_email: 'referrals@gulfcoastot.com',
    contact_phone: '(361) 555-0800',
    website: 'https://gulfcoastot.com',
    accreditation_status: 'AOTA Certified',
    accreditation_expiry: '2025-09-30',
    last_audit_date: '2024-04-15',
    total_transactions: 178,
    total_amount: 142400,
    compliance_checklist: [
      { id: 'pc-25', requirement: 'AOTA certification', status: 'verified', verified_at: '2024-04-15' },
      { id: 'pc-26', requirement: 'State license', status: 'verified', verified_at: '2024-04-15' },
      { id: 'pc-27', requirement: 'Insurance', status: 'verified', verified_at: '2024-04-15' },
    ],
  },
];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Delete existing providers
    await supabase.from('providers').delete().neq('id', '00000000-0000-0000-0000-000000000000');

    // Insert test providers
    const { data, error } = await supabase
      .from('providers')
      .insert(testProviders)
      .select();

    if (error) throw error;

    return new Response(
      JSON.stringify({ success: true, message: `Seeded ${data.length} providers` }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
