import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Complete TEFA (Texas SB2) applications with all required documents:
// 1. Proof of Citizenship (Birth Certificate, Passport, etc.)
// 2. Proof of Texas Residency (Utility Bill, Lease, DL, Voter Registration)
// 3. Proof of Income (W-2, Tax Returns, Pay Stubs) - for prioritization
// 4. Proof of Disability (IEP/504) - if applicable for higher funding

const texasTestDocuments = [
  // ============ Thompson Family - Austin, TX (Priority 1: Child with Disability) ============
  {
    applicationId: 'a0000001-0000-0000-0000-000000000001',
    documents: [
      // Citizenship Proof - Birth Certificate
      {
        fileName: 'SYNTHETIC_Thompson_Birth_Certificate.jpg',
        docType: 'birth_certificate',
        extractedFields: {
          child_name: 'Emily Thompson',
          date_of_birth: '2018-08-15',
          place_of_birth: 'Austin, Travis County, Texas',
          parent_name: 'Jennifer Thompson',
          certificate_number: '2018-TX-847563',
          registration_date: '2018-08-20'
        },
        validationResults: [
          { rule_id: 'child_name_match', rule_name: 'Child Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Child name matches application' },
          { rule_id: 'dob_match', rule_name: 'DOB Match', pass_fail: 'pass', severity: 'error', explanation: 'Date of birth matches application' },
          { rule_id: 'us_citizenship', rule_name: 'US Citizenship Proof', pass_fail: 'pass', severity: 'error', explanation: 'Texas birth certificate confirms US citizenship' },
          { rule_id: 'parent_name_match', rule_name: 'Parent Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Parent name on certificate matches applicant' },
        ],
        confidence: 96,
        priority: 'low'
      },
      // Residency Proof 1 - Texas Driver's License
      {
        fileName: 'SYNTHETIC_Thompson_TX_DL.jpg',
        docType: 'drivers_license',
        extractedFields: {
          full_name: 'Jennifer Thompson',
          address: '4521 Oak Valley Drive, Austin, TX 78745',
          date_of_birth: '1985-03-15',
          license_number: 'TX-12847563',
          issue_date: '2023-01-15',
          expiration_date: '2031-03-15',
          document_class: 'C',
          state: 'Texas'
        },
        validationResults: [
          { rule_id: 'name_match', rule_name: 'Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Name on license matches applicant name' },
          { rule_id: 'address_match', rule_name: 'Address Match', pass_fail: 'pass', severity: 'error', explanation: 'Address matches application' },
          { rule_id: 'expiration', rule_name: 'Document Expiration', pass_fail: 'pass', severity: 'error', explanation: 'Texas DL is not expired' },
          { rule_id: 'state_residency', rule_name: 'Texas Residency', pass_fail: 'pass', severity: 'error', explanation: 'Confirmed Texas resident' },
        ],
        confidence: 97,
        priority: 'low'
      },
      // Residency Proof 2 - Utility Bill
      {
        fileName: 'SYNTHETIC_Thompson_Austin_Energy_Bill.jpg',
        docType: 'utility_bill',
        extractedFields: {
          account_holder_name: 'Jennifer Thompson',
          service_address: '4521 Oak Valley Drive, Austin, TX 78745',
          account_number: '5847-987-40025',
          statement_date: '2025-12-20',
          due_date: '2026-01-10',
          amount_due: '$156.78',
          utility_provider: 'Austin Energy'
        },
        validationResults: [
          { rule_id: 'name_match', rule_name: 'Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Account holder matches applicant' },
          { rule_id: 'address_match', rule_name: 'Address Match', pass_fail: 'pass', severity: 'error', explanation: 'Service address matches application' },
          { rule_id: 'date_freshness', rule_name: 'Date Freshness', pass_fail: 'pass', severity: 'warning', explanation: 'Document dated within 60 days' },
          { rule_id: 'provider_verified', rule_name: 'Provider Verified', pass_fail: 'pass', severity: 'info', explanation: 'Austin Energy is a verified Texas utility provider' },
        ],
        confidence: 95,
        priority: 'low'
      },
      // Residency Proof 3 - Voter Registration
      {
        fileName: 'SYNTHETIC_Thompson_Voter_Registration.jpg',
        docType: 'voter_registration',
        extractedFields: {
          voter_name: 'Jennifer Thompson',
          address: '4521 Oak Valley Drive, Austin, TX 78745',
          county: 'Travis',
          registration_number: '12345678',
          effective_date: '2022-04-15'
        },
        validationResults: [
          { rule_id: 'name_match', rule_name: 'Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Voter name matches applicant' },
          { rule_id: 'address_match', rule_name: 'Address Match', pass_fail: 'pass', severity: 'error', explanation: 'Address matches application' },
          { rule_id: 'texas_county', rule_name: 'Texas County', pass_fail: 'pass', severity: 'info', explanation: 'Travis County is a valid Texas county' },
        ],
        confidence: 94,
        priority: 'low'
      },
      // Disability Proof - IEP (qualifies for up to $30,000)
      {
        fileName: 'SYNTHETIC_Thompson_IEP_2025.jpg',
        docType: 'iep_504',
        extractedFields: {
          student_name: 'Emily Thompson',
          school_district: 'Austin Independent School District',
          grade: '2nd',
          school_year: '2025-2026',
          date_of_birth: '2018-08-15',
          disability_category: 'Speech-Language Impairment',
          parent_name: 'Jennifer Thompson',
          iep_meeting_date: '2025-09-15',
          annual_review_date: '2026-09-15'
        },
        validationResults: [
          { rule_id: 'student_name_match', rule_name: 'Student Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Student name matches child on application' },
          { rule_id: 'iep_current', rule_name: 'IEP Current', pass_fail: 'pass', severity: 'error', explanation: 'IEP is for current school year (2025-2026)' },
          { rule_id: 'disability_documented', rule_name: 'Disability Documented', pass_fail: 'pass', severity: 'error', explanation: 'Valid disability category documented' },
          { rule_id: 'tea_filed', rule_name: 'TEA Filing', pass_fail: 'warning', severity: 'warning', explanation: 'IEP must be on file with TEA for disability funding' },
        ],
        confidence: 92,
        priority: 'high'
      }
    ]
  },
  
  // ============ Davis Family - Houston, TX (Priority 2: Low Income <200% FPL) ============
  {
    applicationId: 'a0000001-0000-0000-0000-000000000002',
    documents: [
      // Citizenship Proof - US Passport
      {
        fileName: 'SYNTHETIC_Davis_US_Passport.jpg',
        docType: 'us_passport',
        extractedFields: {
          full_name: 'Robert James Davis',
          date_of_birth: '1988-04-22',
          place_of_birth: 'Texas, USA',
          passport_number: 'TE042-19580730',
          issue_date: '2022-06-15',
          expiration_date: '2032-06-14',
          nationality: 'United States'
        },
        validationResults: [
          { rule_id: 'name_match', rule_name: 'Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Passport name matches applicant' },
          { rule_id: 'us_citizenship', rule_name: 'US Citizenship', pass_fail: 'pass', severity: 'error', explanation: 'Valid US passport confirms citizenship' },
          { rule_id: 'expiration', rule_name: 'Not Expired', pass_fail: 'pass', severity: 'error', explanation: 'Passport is valid until 2032' },
        ],
        confidence: 98,
        priority: 'low'
      },
      // Citizenship Proof - Child's Birth Certificate
      {
        fileName: 'SYNTHETIC_Davis_Child_Birth_Certificate.jpg',
        docType: 'birth_certificate',
        extractedFields: {
          child_name: 'Marcus Davis',
          date_of_birth: '2015-06-10',
          place_of_birth: 'Houston, Harris County, Texas',
          parent_name: 'Robert Davis',
          certificate_number: '2015-TX-456789',
          registration_date: '2015-06-15'
        },
        validationResults: [
          { rule_id: 'child_name_match', rule_name: 'Child Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Child name matches application' },
          { rule_id: 'dob_match', rule_name: 'DOB Match', pass_fail: 'pass', severity: 'error', explanation: 'Date of birth matches application (Grade 4)' },
          { rule_id: 'us_citizenship', rule_name: 'US Citizenship', pass_fail: 'pass', severity: 'error', explanation: 'Texas birth certificate confirms citizenship' },
        ],
        confidence: 95,
        priority: 'low'
      },
      // Residency Proof - Utility Bill
      {
        fileName: 'SYNTHETIC_Davis_CenterPoint_Bill.jpg',
        docType: 'utility_bill',
        extractedFields: {
          account_holder_name: 'Robert Davis',
          service_address: '789 Maple Street Apt 204, Houston, TX 77002',
          account_number: '2847-5993-1025',
          statement_date: '2025-12-15',
          due_date: '2026-01-17',
          amount_due: '$187.42',
          utility_provider: 'CenterPoint Energy'
        },
        validationResults: [
          { rule_id: 'name_match', rule_name: 'Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Account holder matches applicant' },
          { rule_id: 'address_match', rule_name: 'Address Match', pass_fail: 'pass', severity: 'error', explanation: 'Service address matches application' },
          { rule_id: 'date_freshness', rule_name: 'Date Freshness', pass_fail: 'pass', severity: 'warning', explanation: 'Document dated within 60 days' },
          { rule_id: 'provider_verified', rule_name: 'Provider Verified', pass_fail: 'pass', severity: 'info', explanation: 'CenterPoint Energy is a verified Houston utility provider' },
        ],
        confidence: 94,
        priority: 'low'
      },
      // Income Proof - W-2 (Shows low income for priority tier)
      {
        fileName: 'SYNTHETIC_Davis_W2_2024.jpg',
        docType: 'w2',
        extractedFields: {
          employee_name: 'Robert James Davis',
          employee_address: '789 Maple Street Apt 204, Houston, TX 77002',
          employer_name: 'Houston Retail Services LLC',
          employer_address: '1500 Commerce Street, Houston, TX 77010',
          wages: '$38,500.00',
          federal_tax_withheld: '$4,200.00',
          social_security_wages: '$38,500.00',
          tax_year: '2024'
        },
        validationResults: [
          { rule_id: 'name_match', rule_name: 'Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Employee name matches applicant' },
          { rule_id: 'address_match', rule_name: 'Address Match', pass_fail: 'pass', severity: 'error', explanation: 'Employee address matches application' },
          { rule_id: 'tax_year', rule_name: 'Tax Year Current', pass_fail: 'pass', severity: 'warning', explanation: 'W-2 is from most recent tax year (2024)' },
          { rule_id: 'income_tier', rule_name: 'Income Tier', pass_fail: 'pass', severity: 'info', explanation: 'Income qualifies for Priority Tier 2 (<200% FPL for family of 3)' },
        ],
        confidence: 93,
        priority: 'medium'
      }
    ]
  },
  
  // ============ Martinez Family - Dallas, TX (Priority 3: Income 200-500% FPL) ============
  {
    applicationId: 'a0000001-0000-0000-0000-000000000003',
    documents: [
      // Citizenship Proof - Birth Certificate
      {
        fileName: 'SYNTHETIC_Martinez_Child_Birth_Certificate.jpg',
        docType: 'birth_certificate',
        extractedFields: {
          child_name: 'Sofia Martinez',
          date_of_birth: '2017-03-22',
          place_of_birth: 'Dallas, Dallas County, Texas',
          parent_name: 'Ana Martinez',
          certificate_number: '2017-TX-234567',
          registration_date: '2017-03-25'
        },
        validationResults: [
          { rule_id: 'child_name_match', rule_name: 'Child Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Child name matches application' },
          { rule_id: 'dob_match', rule_name: 'DOB Match', pass_fail: 'pass', severity: 'error', explanation: 'Date of birth matches (Grade 2)' },
          { rule_id: 'us_citizenship', rule_name: 'US Citizenship', pass_fail: 'pass', severity: 'error', explanation: 'Texas birth confirms citizenship' },
        ],
        confidence: 96,
        priority: 'low'
      },
      // Residency Proof 1 - Texas DL
      {
        fileName: 'SYNTHETIC_Martinez_TX_DL.jpg',
        docType: 'drivers_license',
        extractedFields: {
          full_name: 'Ana Martinez',
          address: '2345 Sunset Boulevard, Dallas, TX 75201',
          date_of_birth: '1990-11-03',
          license_number: 'DL-45678901',
          issue_date: '2023-05-10',
          expiration_date: '2031-11-03',
          document_class: 'C',
          state: 'Texas'
        },
        validationResults: [
          { rule_id: 'name_match', rule_name: 'Name Match', pass_fail: 'pass', severity: 'error', explanation: 'License name matches applicant' },
          { rule_id: 'address_match', rule_name: 'Address Match', pass_fail: 'pass', severity: 'error', explanation: 'Address matches application' },
          { rule_id: 'expiration', rule_name: 'Not Expired', pass_fail: 'pass', severity: 'error', explanation: 'License valid until 2031' },
        ],
        confidence: 97,
        priority: 'low'
      },
      // Residency Proof 2 - Lease Agreement
      {
        fileName: 'SYNTHETIC_Martinez_Lease_Dallas.jpg',
        docType: 'lease_mortgage',
        extractedFields: {
          tenant_name: 'Ana Martinez',
          property_address: '2345 Sunset Boulevard, Dallas, TX 75201',
          landlord_name: 'Sunset Properties LLC',
          lease_start_date: '2025-01-01',
          lease_end_date: '2025-12-31',
          monthly_rent: '$1,850.00',
          security_deposit: '$1,850.00'
        },
        validationResults: [
          { rule_id: 'name_match', rule_name: 'Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Tenant name matches applicant' },
          { rule_id: 'address_match', rule_name: 'Address Match', pass_fail: 'pass', severity: 'error', explanation: 'Property address matches application' },
          { rule_id: 'lease_current', rule_name: 'Lease Current', pass_fail: 'pass', severity: 'warning', explanation: 'Lease is currently active' },
        ],
        confidence: 93,
        priority: 'low'
      },
      // Income Proof - W-2 (Middle income tier)
      {
        fileName: 'SYNTHETIC_Martinez_W2_2024.jpg',
        docType: 'w2',
        extractedFields: {
          employee_name: 'Ana Martinez',
          employee_address: '2345 Sunset Boulevard, Dallas, TX 75201',
          employer_name: 'Dallas Medical Center',
          employer_address: '3500 Gaston Avenue, Dallas, TX 75246',
          wages: '$72,000.00',
          federal_tax_withheld: '$11,500.00',
          social_security_wages: '$72,000.00',
          tax_year: '2024'
        },
        validationResults: [
          { rule_id: 'name_match', rule_name: 'Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Employee name matches applicant' },
          { rule_id: 'address_match', rule_name: 'Address Match', pass_fail: 'pass', severity: 'error', explanation: 'Address matches application' },
          { rule_id: 'tax_year', rule_name: 'Tax Year', pass_fail: 'pass', severity: 'warning', explanation: 'W-2 from current tax year' },
          { rule_id: 'income_tier', rule_name: 'Income Tier', pass_fail: 'pass', severity: 'info', explanation: 'Income in Priority Tier 3 (200-500% FPL)' },
        ],
        confidence: 91,
        priority: 'medium'
      }
    ]
  },
  
  // ============ Johnson Family - San Antonio, TX (Priority 2: Low Income) ============
  {
    applicationId: 'a0000001-0000-0000-0000-000000000004',
    documents: [
      // Citizenship Proof - Birth Certificate
      {
        fileName: 'SYNTHETIC_Johnson_Child_Birth_Certificate.jpg',
        docType: 'birth_certificate',
        extractedFields: {
          child_name: 'Michael Johnson',
          date_of_birth: '2016-12-05',
          place_of_birth: 'San Antonio, Bexar County, Texas',
          parent_name: 'Patricia Johnson',
          certificate_number: '2016-TX-789012',
          registration_date: '2016-12-10'
        },
        validationResults: [
          { rule_id: 'child_name_match', rule_name: 'Child Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Child name matches application' },
          { rule_id: 'dob_match', rule_name: 'DOB Match', pass_fail: 'pass', severity: 'error', explanation: 'Date of birth matches (Grade 3)' },
          { rule_id: 'us_citizenship', rule_name: 'US Citizenship', pass_fail: 'pass', severity: 'error', explanation: 'Texas birth confirms citizenship' },
        ],
        confidence: 95,
        priority: 'low'
      },
      // Residency Proof - Texas DL
      {
        fileName: 'SYNTHETIC_Johnson_TX_DL.jpg',
        docType: 'drivers_license',
        extractedFields: {
          full_name: 'Patricia Johnson',
          address: '567 River Road, San Antonio, TX 78201',
          date_of_birth: '1983-09-12',
          license_number: 'DL-78901234',
          issue_date: '2024-02-01',
          expiration_date: '2032-09-12',
          document_class: 'C',
          state: 'Texas'
        },
        validationResults: [
          { rule_id: 'name_match', rule_name: 'Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Name matches applicant' },
          { rule_id: 'address_match', rule_name: 'Address Match', pass_fail: 'pass', severity: 'error', explanation: 'Address matches application' },
          { rule_id: 'expiration', rule_name: 'Not Expired', pass_fail: 'pass', severity: 'error', explanation: 'License valid' },
        ],
        confidence: 96,
        priority: 'low'
      },
      // Income Proof - W-2
      {
        fileName: 'SYNTHETIC_Johnson_W2_SanAntonio.jpg',
        docType: 'w2',
        extractedFields: {
          employee_name: 'Patricia Johnson',
          employee_address: '567 River Road, San Antonio, TX 78201',
          employer_name: 'Alamo Healthcare Systems',
          employer_address: '1000 Medical Drive, San Antonio, TX 78205',
          wages: '$52,400.00',
          federal_tax_withheld: '$7,200.00',
          social_security_wages: '$52,400.00',
          tax_year: '2024'
        },
        validationResults: [
          { rule_id: 'name_match', rule_name: 'Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Employee name matches applicant' },
          { rule_id: 'address_match', rule_name: 'Address Match', pass_fail: 'pass', severity: 'error', explanation: 'Address matches' },
          { rule_id: 'tax_year', rule_name: 'Tax Year', pass_fail: 'pass', severity: 'warning', explanation: 'W-2 from 2024' },
          { rule_id: 'income_tier', rule_name: 'Income Tier', pass_fail: 'pass', severity: 'info', explanation: 'Income qualifies for Priority Tier 2 (<200% FPL)' },
        ],
        confidence: 91,
        priority: 'medium'
      }
    ]
  },
  
  // ============ Brown Family - Fort Worth, TX (Homeschool - $2,000 tier) ============
  {
    applicationId: 'a0000001-0000-0000-0000-000000000005',
    documents: [
      // Citizenship Proof - Birth Certificate
      {
        fileName: 'SYNTHETIC_Brown_Child_Birth_Certificate.jpg',
        docType: 'birth_certificate',
        extractedFields: {
          child_name: 'James Brown',
          date_of_birth: '2019-01-18',
          place_of_birth: 'Fort Worth, Tarrant County, Texas',
          parent_name: 'David Brown',
          certificate_number: '2019-TX-345678',
          registration_date: '2019-01-22'
        },
        validationResults: [
          { rule_id: 'child_name_match', rule_name: 'Child Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Child name matches application' },
          { rule_id: 'dob_match', rule_name: 'DOB Match', pass_fail: 'pass', severity: 'error', explanation: 'Date of birth matches (Pre-K eligible)' },
          { rule_id: 'us_citizenship', rule_name: 'US Citizenship', pass_fail: 'pass', severity: 'error', explanation: 'Texas birth confirms citizenship' },
        ],
        confidence: 96,
        priority: 'low'
      },
      // Residency Proof 1 - Texas DL
      {
        fileName: 'SYNTHETIC_Brown_TX_DL.jpg',
        docType: 'drivers_license',
        extractedFields: {
          full_name: 'David Brown',
          address: '1234 Pine Avenue, Fort Worth, TX 76102',
          date_of_birth: '1982-06-22',
          license_number: 'TX-98765442',
          issue_date: '2022-08-15',
          expiration_date: '2030-06-22',
          document_class: 'C',
          state: 'Texas'
        },
        validationResults: [
          { rule_id: 'name_match', rule_name: 'Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Name matches applicant' },
          { rule_id: 'address_match', rule_name: 'Address Match', pass_fail: 'pass', severity: 'error', explanation: 'Address matches' },
          { rule_id: 'expiration', rule_name: 'Not Expired', pass_fail: 'pass', severity: 'error', explanation: 'License valid' },
        ],
        confidence: 96,
        priority: 'low'
      },
      // Residency Proof 2 - Utility Bill
      {
        fileName: 'SYNTHETIC_Brown_Oncor_Bill.jpg',
        docType: 'utility_bill',
        extractedFields: {
          account_holder_name: 'David Brown',
          service_address: '1234 Pine Avenue, Fort Worth, TX 76102',
          account_number: '9876-543-21098',
          statement_date: '2025-12-01',
          due_date: '2026-01-15',
          amount_due: '$142.56',
          utility_provider: 'Oncor Electric Delivery'
        },
        validationResults: [
          { rule_id: 'name_match', rule_name: 'Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Account holder matches' },
          { rule_id: 'address_match', rule_name: 'Address Match', pass_fail: 'pass', severity: 'error', explanation: 'Service address matches' },
          { rule_id: 'date_freshness', rule_name: 'Date Freshness', pass_fail: 'pass', severity: 'warning', explanation: 'Recent statement' },
        ],
        confidence: 94,
        priority: 'low'
      },
      // Income Proof - W-2
      {
        fileName: 'SYNTHETIC_Brown_W2_FortWorth.jpg',
        docType: 'w2',
        extractedFields: {
          employee_name: 'David Brown',
          employee_address: '1234 Pine Avenue, Fort Worth, TX 76102',
          employer_name: 'Texas Manufacturing Inc',
          employer_address: '500 Industrial Blvd, Fort Worth, TX 76106',
          wages: '$78,500.00',
          federal_tax_withheld: '$12,200.00',
          social_security_wages: '$78,500.00',
          tax_year: '2024'
        },
        validationResults: [
          { rule_id: 'name_match', rule_name: 'Name Match', pass_fail: 'pass', severity: 'error', explanation: 'Employee name matches' },
          { rule_id: 'address_match', rule_name: 'Address Match', pass_fail: 'pass', severity: 'error', explanation: 'Address matches' },
          { rule_id: 'tax_year', rule_name: 'Tax Year', pass_fail: 'pass', severity: 'warning', explanation: 'Current tax year' },
          { rule_id: 'income_tier', rule_name: 'Income Tier', pass_fail: 'pass', severity: 'info', explanation: 'Income in Tier 3 (200-500% FPL)' },
        ],
        confidence: 92,
        priority: 'medium'
      }
    ]
  }
];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('Starting complete TEFA (Texas SB2) test document seeding...');

    // First, delete ALL existing synthetic documents
    const { error: deleteError } = await supabase
      .from('documents')
      .delete()
      .like('file_name', 'SYNTHETIC_%');
    
    if (deleteError) {
      console.error('Error deleting old synthetic docs:', deleteError);
    }

    // Delete old demo applications
    const { error: deleteAppsError } = await supabase
      .from('applications')
      .delete()
      .like('application_number', 'APP-%');
    
    if (deleteAppsError) {
      console.error('Error deleting old demo applications:', deleteAppsError);
    }

    // Create Texas applications - mix of pending, approved, and denied statuses
    const applicationsToCreate = [
      {
        id: 'a0000001-0000-0000-0000-000000000001',
        application_number: 'TEFA-2026-001',
        parent_name: 'Jennifer Thompson',
        parent_email: 'jennifer.thompson@email.com',
        child_name: 'Emily Thompson',
        child_dob: '2018-08-15',
        address_street1: '4521 Oak Valley Drive',
        address_city: 'Austin',
        address_state: 'TX',
        address_zip: '78745',
        region: 'Central Texas',
        status: 'approved', // APPROVED - all docs passed
        priority: 'high'
      },
      {
        id: 'a0000001-0000-0000-0000-000000000002',
        application_number: 'TEFA-2026-002',
        parent_name: 'Robert Davis',
        parent_email: 'robert.davis@email.com',
        child_name: 'Marcus Davis',
        child_dob: '2015-06-10',
        address_street1: '789 Maple Street',
        address_street2: 'Apt 204',
        address_city: 'Houston',
        address_state: 'TX',
        address_zip: '77002',
        region: 'Gulf Coast',
        status: 'approved', // APPROVED
        priority: 'high'
      },
      {
        id: 'a0000001-0000-0000-0000-000000000003',
        application_number: 'TEFA-2026-003',
        parent_name: 'Ana Martinez',
        parent_email: 'ana.martinez@email.com',
        child_name: 'Sofia Martinez',
        child_dob: '2017-03-22',
        address_street1: '2345 Sunset Boulevard',
        address_city: 'Dallas',
        address_state: 'TX',
        address_zip: '75201',
        region: 'North Texas',
        status: 'pending_review', // Still pending
        priority: 'medium'
      },
      {
        id: 'a0000001-0000-0000-0000-000000000004',
        application_number: 'TEFA-2026-004',
        parent_name: 'Patricia Johnson',
        parent_email: 'patricia.johnson@email.com',
        child_name: 'Michael Johnson',
        child_dob: '2016-12-05',
        address_street1: '567 River Road',
        address_city: 'San Antonio',
        address_state: 'TX',
        address_zip: '78201',
        region: 'South Texas',
        status: 'pending_review', // Pending
        priority: 'high'
      },
      {
        id: 'a0000001-0000-0000-0000-000000000005',
        application_number: 'TEFA-2026-005',
        parent_name: 'David Brown',
        parent_email: 'david.brown@email.com',
        child_name: 'James Brown',
        child_dob: '2019-01-18',
        address_street1: '1234 Pine Avenue',
        address_city: 'Fort Worth',
        address_state: 'TX',
        address_zip: '76102',
        region: 'North Texas',
        status: 'denied', // DENIED - income issues
        priority: 'medium'
      },
      // Additional applications for realistic dashboard
      {
        id: 'a0000001-0000-0000-0000-000000000006',
        application_number: 'TEFA-2026-006',
        parent_name: 'Maria Santos',
        parent_email: 'maria.santos@email.com',
        child_name: 'Carlos Santos',
        child_dob: '2017-07-12',
        address_street1: '890 Elm Street',
        address_city: 'El Paso',
        address_state: 'TX',
        address_zip: '79901',
        region: 'West Texas',
        status: 'approved',
        priority: 'high'
      },
      {
        id: 'a0000001-0000-0000-0000-000000000007',
        application_number: 'TEFA-2026-007',
        parent_name: 'James Wilson',
        parent_email: 'james.wilson@email.com',
        child_name: 'Emma Wilson',
        child_dob: '2018-11-20',
        address_street1: '456 Oak Street',
        address_city: 'Lubbock',
        address_state: 'TX',
        address_zip: '79401',
        region: 'West Texas',
        status: 'needs_more_info',
        priority: 'medium'
      },
      {
        id: 'a0000001-0000-0000-0000-000000000008',
        application_number: 'TEFA-2026-008',
        parent_name: 'Linda Garcia',
        parent_email: 'linda.garcia@email.com',
        child_name: 'Diego Garcia',
        child_dob: '2016-04-05',
        address_street1: '321 Cedar Lane',
        address_city: 'Corpus Christi',
        address_state: 'TX',
        address_zip: '78401',
        region: 'Gulf Coast',
        status: 'approved',
        priority: 'low'
      },
      {
        id: 'a0000001-0000-0000-0000-000000000009',
        application_number: 'TEFA-2026-009',
        parent_name: 'Kevin Lee',
        parent_email: 'kevin.lee@email.com',
        child_name: 'Sophie Lee',
        child_dob: '2019-02-28',
        address_street1: '654 Birch Road',
        address_city: 'Plano',
        address_state: 'TX',
        address_zip: '75023',
        region: 'North Texas',
        status: 'under_review',
        priority: 'high'
      },
      {
        id: 'a0000001-0000-0000-0000-000000000010',
        application_number: 'TEFA-2026-010',
        parent_name: 'Susan White',
        parent_email: 'susan.white@email.com',
        child_name: 'Nathan White',
        child_dob: '2017-09-15',
        address_street1: '789 Maple Drive',
        address_city: 'Arlington',
        address_state: 'TX',
        address_zip: '76010',
        region: 'North Texas',
        status: 'approved',
        priority: 'medium'
      }
    ];

    // Upsert applications
    for (const app of applicationsToCreate) {
      const { error: appError } = await supabase
        .from('applications')
        .upsert(app, { onConflict: 'id' });
      
      if (appError) {
        console.error('Error upserting application:', appError);
      } else {
        console.log(`Created/updated application: ${app.application_number}`);
      }
    }

    // Also set document status to 'accepted' for approved applications
    const approvedAppIds = applicationsToCreate
      .filter(a => a.status === 'approved')
      .map(a => a.id);

    const results = [];

    for (const appData of texasTestDocuments) {
      console.log(`Processing application: ${appData.applicationId}`);
      const isApprovedApp = approvedAppIds.includes(appData.applicationId);

      for (const doc of appData.documents) {
        console.log(`Creating document: ${doc.fileName}`);

        const filePath = `synthetic/${doc.fileName}`;
        // Set document status based on parent application status
        const docStatus = isApprovedApp ? 'accepted' : 'pending_review';

        const { data: docData, error: docError } = await supabase
          .from('documents')
          .insert({
            file_name: doc.fileName,
            file_path: filePath,
            mime_type: 'image/jpeg',
            application_id: appData.applicationId,
            doc_type: doc.docType,
            doc_type_confidence: doc.confidence,
            overall_confidence: doc.confidence,
            review_priority: doc.priority,
            quality_flags: [],
            validation_results: doc.validationResults,
            extracted_fields: doc.extractedFields,
            status: docStatus,
            processing_status: 'completed',
            intake_channel: 'tefa_portal',
            classification_processed_at: new Date().toISOString(),
            extraction_processed_at: new Date().toISOString(),
            processing_completed_at: new Date().toISOString(),
            reviewed_at: isApprovedApp ? new Date().toISOString() : null,
            source_notes: 'Texas Education Freedom Accounts (TEFA) - Synthetic test document'
          })
          .select('id, file_name')
          .single();

        if (docError) {
          console.error('Error creating document:', docError);
          results.push({ fileName: doc.fileName, success: false, error: docError.message });
        } else {
          console.log(`Created document: ${docData?.file_name}`);
          results.push({ 
            fileName: doc.fileName, 
            success: true, 
            id: docData?.id, 
            applicationId: appData.applicationId,
            docType: doc.docType,
            status: docStatus
          });
        }
      }
    }

    const successCount = results.filter(r => r.success).length;
    const docsByApp = texasTestDocuments.map(a => ({
      applicationId: a.applicationId,
      documentCount: a.documents.length
    }));

    const approvalSummary = {
      approved: applicationsToCreate.filter(a => a.status === 'approved').length,
      denied: applicationsToCreate.filter(a => a.status === 'denied').length,
      pending: applicationsToCreate.filter(a => a.status === 'pending_review').length,
      under_review: applicationsToCreate.filter(a => a.status === 'under_review').length,
      needs_info: applicationsToCreate.filter(a => a.status === 'needs_more_info').length
    };

    return new Response(
      JSON.stringify({
        success: true,
        message: `Seeded ${successCount} TEFA documents across ${applicationsToCreate.length} Texas applications`,
        summary: {
          totalDocuments: successCount,
          totalApplications: applicationsToCreate.length,
          applicationStatuses: approvalSummary,
          applications: docsByApp,
          documentTypes: ['birth_certificate', 'us_passport', 'drivers_license', 'utility_bill', 'voter_registration', 'lease_mortgage', 'w2', 'iep_504']
        },
        results,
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
