import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Document types for classification
const DOC_TYPES = [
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
];

// Quality flags
const QUALITY_FLAGS = {
  LOW_IMAGE_QUALITY: 'LOW_IMAGE_QUALITY',
  BLURRY_TEXT: 'BLURRY_TEXT',
  MISSING_PAGES_SUSPECTED: 'MISSING_PAGES_SUSPECTED',
  CROPPED_TEXT: 'CROPPED_TEXT',
  HANDWRITING_DETECTED: 'HANDWRITING_DETECTED',
};

interface ProcessingResult {
  success: boolean;
  error?: string;
  ocr_text?: string;
  doc_type?: string;
  doc_type_confidence?: number;
  classification_rationale?: string;
  extracted_fields?: Record<string, any>;
  overall_confidence?: number;
  quality_flags?: string[];
  review_priority?: string;
  validation_results?: any[];
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { documentId, imageBase64, mimeType, applicationData } = await req.json();
    
    console.log(`Processing document: ${documentId}`);
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    // Create Supabase client with service role for updates
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Update document status to processing
    await supabase
      .from('documents')
      .update({ 
        processing_status: 'processing',
        processing_started_at: new Date().toISOString()
      })
      .eq('id', documentId);

    // Build the AI prompt for document analysis
    const systemPrompt = `You are an expert document analyst for a Texas Education Savings Account (ESA) compliance audit system. 
Your task is to analyze documents submitted for ESA applications and extract structured information.

You must analyze the document image and provide:
1. OCR text extraction (full text from the document)
2. Document classification (identify what type of document this is)
3. Field extraction (extract key fields into structured format)
4. Quality assessment (identify any quality issues)

Document Types to classify into:
- utility_bill: Utility bills (electric, water, gas, etc.)
- lease_mortgage: Lease agreements or mortgage statements
- drivers_license: Driver's license
- state_id: State-issued identification card
- voter_registration: Voter registration card
- government_letter: Letters from US government agencies
- affidavit: Notarized affidavit of residency
- irs_transcript: IRS transcript documents
- w2: W-2 tax forms
- pay_stub: Pay stubs/earnings statements
- iep_504: IEP or 504 plans
- birth_certificate: Birth certificates
- naturalization_cert: Certificate of naturalization/citizenship
- consular_report: Consular Report of Birth Abroad
- us_passport: US Passport
- permanent_resident_card: Legal Permanent Resident Card (Green Card)
- immigration_order: EOIR order/immigration court order
- dhs_documentation: DHS documentation affirming lawful admission
- other: Document that doesn't fit other categories

Quality flags to identify:
- LOW_IMAGE_QUALITY: Poor resolution or lighting
- BLURRY_TEXT: Text is not sharp/readable
- MISSING_PAGES_SUSPECTED: Document appears incomplete
- CROPPED_TEXT: Important text appears cut off
- HANDWRITING_DETECTED: Contains significant handwriting

For each extracted field, provide a confidence score (0-100) based on how clearly you can read and verify the information.`;

    const userPrompt = `Analyze this document image and provide a JSON response with the following structure:

{
  "ocr_text": "Full extracted text from the document",
  "doc_type": "one of the document types listed",
  "doc_type_confidence": 85,
  "classification_rationale": "Brief explanation of why this document was classified this way",
  "extracted_fields": {
    "person_name": { "value": "Name on document", "confidence": 95, "source_snippet": "text used" },
    "address_raw": { "value": "Full address as shown", "confidence": 90, "source_snippet": "text used" },
    "document_id": { "value": "ID number if present (mask sensitive digits)", "confidence": 80, "source_snippet": "text used" },
    "issue_date": { "value": "YYYY-MM-DD format", "confidence": 85, "source_snippet": "text used" },
    "statement_date": { "value": "YYYY-MM-DD format", "confidence": 90, "source_snippet": "text used" },
    "expiration_date": { "value": "YYYY-MM-DD format", "confidence": 85, "source_snippet": "text used" },
    "issuing_authority": { "value": "Organization name", "confidence": 90, "source_snippet": "text used" },
    "notary_present": { "value": true/false, "confidence": 95, "source_snippet": "relevant text" },
    "notary_date": { "value": "YYYY-MM-DD format if present", "confidence": 80, "source_snippet": "text used" },
    "child_name": { "value": "Child name if document references a child", "confidence": 90, "source_snippet": "text used" },
    "parent_name": { "value": "Parent name if different from person_name", "confidence": 90, "source_snippet": "text used" }
  },
  "quality_flags": ["array of quality flags if any issues detected"],
  "overall_confidence": 87
}

Only include fields that are actually present in the document. For dates, use YYYY-MM-DD format when possible.
For document_id, mask all but last 4 characters (e.g., "****4521").
Be conservative with confidence scores - only give high scores when text is clearly readable.`;

    // Call Lovable AI Gateway with vision capability
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: [
              { type: 'text', text: userPrompt },
              {
                type: 'image_url',
                image_url: {
                  url: `data:${mimeType};base64,${imageBase64}`
                }
              }
            ]
          }
        ],
        max_tokens: 4096,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI Gateway error:', aiResponse.status, errorText);
      
      if (aiResponse.status === 429) {
        throw new Error('Rate limit exceeded. Please try again later.');
      }
      if (aiResponse.status === 402) {
        throw new Error('API credits exhausted. Please add credits to continue.');
      }
      throw new Error(`AI analysis failed: ${errorText}`);
    }

    const aiData = await aiResponse.json();
    const content = aiData.choices?.[0]?.message?.content;
    
    if (!content) {
      throw new Error('No content returned from AI');
    }

    console.log('AI Response received:', content.substring(0, 200));

    // Parse the JSON response from AI
    let analysisResult: any;
    try {
      // Extract JSON from the response (handle markdown code blocks)
      const jsonMatch = content.match(/```json\n?([\s\S]*?)\n?```/) || content.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : content;
      analysisResult = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      throw new Error('Failed to parse document analysis results');
    }

    // Calculate review priority based on confidence and flags
    let reviewPriority = 'low';
    if (analysisResult.overall_confidence < 70 || (analysisResult.quality_flags?.length || 0) > 0) {
      reviewPriority = 'high';
    } else if (analysisResult.overall_confidence < 85) {
      reviewPriority = 'medium';
    }

    // Run validation rules if application data is provided
    const validationResults: any[] = [];
    if (applicationData && analysisResult.extracted_fields) {
      const fields = analysisResult.extracted_fields;
      
      // Name match validation
      if (fields.person_name?.value && applicationData.parent_name) {
        const nameMatch = fuzzyNameMatch(fields.person_name.value, applicationData.parent_name);
        validationResults.push({
          rule_id: 'name_match',
          rule_name: 'Name Match Verification',
          pass_fail: nameMatch.pass ? 'pass' : 'warn',
          severity: nameMatch.pass ? 'INFO' : 'WARN',
          explanation: nameMatch.explanation,
          evidence: { extracted: fields.person_name.value, application: applicationData.parent_name }
        });
      }

      // Address match validation  
      if (fields.address_raw?.value && applicationData.address) {
        const addressMatch = fuzzyAddressMatch(fields.address_raw.value, applicationData.address);
        validationResults.push({
          rule_id: 'address_match',
          rule_name: 'Address Match Verification',
          pass_fail: addressMatch.pass ? 'pass' : 'fail',
          severity: addressMatch.pass ? 'INFO' : 'FAIL',
          explanation: addressMatch.explanation,
          evidence: { extracted: fields.address_raw.value, application: applicationData.address }
        });
      }

      // Document date freshness (for utility bills, statements)
      if (fields.statement_date?.value && ['utility_bill', 'lease_mortgage'].includes(analysisResult.doc_type)) {
        const dateCheck = checkDateFreshness(fields.statement_date.value, 60); // 60 days
        validationResults.push({
          rule_id: 'date_freshness',
          rule_name: 'Document Date Freshness',
          pass_fail: dateCheck.pass ? 'pass' : 'warn',
          severity: dateCheck.pass ? 'INFO' : 'WARN',
          explanation: dateCheck.explanation,
          evidence: { statement_date: fields.statement_date.value, threshold_days: 60 }
        });
      }

      // Expiration date check (for IDs)
      if (fields.expiration_date?.value && ['drivers_license', 'state_id', 'us_passport', 'permanent_resident_card'].includes(analysisResult.doc_type)) {
        const expirationCheck = checkExpiration(fields.expiration_date.value);
        validationResults.push({
          rule_id: 'expiration_check',
          rule_name: 'Document Expiration Check',
          pass_fail: expirationCheck.pass ? 'pass' : 'fail',
          severity: expirationCheck.pass ? 'INFO' : 'FAIL',
          explanation: expirationCheck.explanation,
          evidence: { expiration_date: fields.expiration_date.value }
        });
      }

      // Notary check (for affidavits)
      if (analysisResult.doc_type === 'affidavit') {
        const notaryPresent = fields.notary_present?.value === true;
        validationResults.push({
          rule_id: 'notary_required',
          rule_name: 'Notarization Requirement',
          pass_fail: notaryPresent ? 'pass' : 'fail',
          severity: notaryPresent ? 'INFO' : 'FAIL',
          explanation: notaryPresent 
            ? 'Notarization indicator detected on affidavit'
            : 'Affidavit requires notarization but none was detected',
          evidence: { notary_present: notaryPresent }
        });
      }

      // Update priority based on validation failures
      if (validationResults.some(r => r.severity === 'FAIL')) {
        reviewPriority = 'high';
      } else if (validationResults.some(r => r.severity === 'WARN') && reviewPriority === 'low') {
        reviewPriority = 'medium';
      }
    }

    // Standardize address if present
    let addressStandardized = null;
    let addressValidationStatus = 'pending';
    if (analysisResult.extracted_fields?.address_raw?.value) {
      const standardized = standardizeAddress(analysisResult.extracted_fields.address_raw.value);
      addressStandardized = standardized.standardized;
      addressValidationStatus = standardized.status;
    }

    // Update document with analysis results
    const updateResult = await supabase
      .from('documents')
      .update({
        ocr_text: analysisResult.ocr_text,
        ocr_processed_at: new Date().toISOString(),
        doc_type: analysisResult.doc_type,
        doc_type_confidence: analysisResult.doc_type_confidence,
        classification_rationale: analysisResult.classification_rationale,
        classification_processed_at: new Date().toISOString(),
        extracted_fields: analysisResult.extracted_fields || {},
        extraction_processed_at: new Date().toISOString(),
        address_raw: analysisResult.extracted_fields?.address_raw?.value || null,
        address_standardized: addressStandardized,
        address_validation_status: addressValidationStatus,
        overall_confidence: analysisResult.overall_confidence,
        quality_flags: analysisResult.quality_flags || [],
        review_priority: reviewPriority,
        validation_results: validationResults,
        processing_status: 'completed',
        processing_completed_at: new Date().toISOString()
      })
      .eq('id', documentId);

    if (updateResult.error) {
      console.error('Failed to update document:', updateResult.error);
      throw new Error('Failed to save analysis results');
    }

    console.log(`Document ${documentId} processed successfully`);

    return new Response(JSON.stringify({
      success: true,
      documentId,
      doc_type: analysisResult.doc_type,
      doc_type_confidence: analysisResult.doc_type_confidence,
      overall_confidence: analysisResult.overall_confidence,
      review_priority: reviewPriority,
      validation_results: validationResults,
      extracted_fields_count: Object.keys(analysisResult.extracted_fields || {}).length
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Document processing error:', error);
    
    return new Response(JSON.stringify({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

// Helper functions for validation
function fuzzyNameMatch(extracted: string, application: string): { pass: boolean; explanation: string } {
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z]/g, ' ').trim().split(/\s+/).sort().join(' ');
  const extractedNorm = normalize(extracted);
  const applicationNorm = normalize(application);
  
  if (extractedNorm === applicationNorm) {
    return { pass: true, explanation: 'Name matches exactly' };
  }
  
  // Check for partial match (allows middle name differences)
  const extractedParts = extractedNorm.split(' ');
  const applicationParts = applicationNorm.split(' ');
  const matchingParts = extractedParts.filter(p => applicationParts.includes(p));
  
  if (matchingParts.length >= 2 || (matchingParts.length === 1 && extractedParts.length === 1)) {
    return { pass: true, explanation: `Name substantially matches (${matchingParts.join(', ')} found in both)` };
  }
  
  return { pass: false, explanation: `Name mismatch: "${extracted}" vs "${application}"` };
}

function fuzzyAddressMatch(extracted: string, application: string): { pass: boolean; explanation: string } {
  const normalize = (s: string) => s.toLowerCase()
    .replace(/\bstreet\b/g, 'st')
    .replace(/\bdrive\b/g, 'dr')
    .replace(/\bavenue\b/g, 'ave')
    .replace(/\bboulevard\b/g, 'blvd')
    .replace(/\broad\b/g, 'rd')
    .replace(/\bapartment\b/g, 'apt')
    .replace(/[^a-z0-9]/g, ' ')
    .trim()
    .split(/\s+/)
    .join(' ');
  
  const extractedNorm = normalize(extracted);
  const applicationNorm = normalize(application);
  
  if (extractedNorm.includes(applicationNorm) || applicationNorm.includes(extractedNorm)) {
    return { pass: true, explanation: 'Address matches' };
  }
  
  // Check for street number and name match
  const extractedParts = extractedNorm.split(' ');
  const applicationParts = applicationNorm.split(' ');
  const matchingParts = extractedParts.filter(p => applicationParts.includes(p) && p.length > 2);
  
  if (matchingParts.length >= 3) {
    return { pass: true, explanation: 'Address substantially matches' };
  }
  
  return { pass: false, explanation: `Address mismatch: extracted address differs from application address` };
}

function checkDateFreshness(dateStr: string, maxDays: number): { pass: boolean; explanation: string } {
  try {
    const docDate = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - docDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays <= maxDays) {
      return { pass: true, explanation: `Document dated ${diffDays} days ago (within ${maxDays}-day requirement)` };
    }
    return { pass: false, explanation: `Document is ${diffDays} days old (exceeds ${maxDays}-day requirement)` };
  } catch {
    return { pass: false, explanation: 'Could not parse document date' };
  }
}

function checkExpiration(dateStr: string): { pass: boolean; explanation: string } {
  try {
    const expDate = new Date(dateStr);
    const now = new Date();
    
    if (expDate > now) {
      const daysUntilExp = Math.floor((expDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return { pass: true, explanation: `Document valid for ${daysUntilExp} more days` };
    }
    const daysSinceExp = Math.floor((now.getTime() - expDate.getTime()) / (1000 * 60 * 60 * 24));
    return { pass: false, explanation: `Document expired ${daysSinceExp} days ago` };
  } catch {
    return { pass: false, explanation: 'Could not parse expiration date' };
  }
}

function standardizeAddress(address: string): { standardized: string; status: string } {
  try {
    // Basic address standardization
    let standardized = address.toUpperCase()
      .replace(/\bSTREET\b/g, 'ST')
      .replace(/\bDRIVE\b/g, 'DR')
      .replace(/\bAVENUE\b/g, 'AVE')
      .replace(/\bBOULEVARD\b/g, 'BLVD')
      .replace(/\bROAD\b/g, 'RD')
      .replace(/\bLANE\b/g, 'LN')
      .replace(/\bCOURT\b/g, 'CT')
      .replace(/\bCIRCLE\b/g, 'CIR')
      .replace(/\bAPARTMENT\b/g, 'APT')
      .replace(/\bSUITE\b/g, 'STE')
      .replace(/\bUNIT\b/g, 'UNIT')
      .replace(/[^\w\s,.-]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    
    // Try to identify if it looks like a valid address
    const hasNumber = /^\d+/.test(standardized);
    const hasState = /\b(TX|TEXAS)\b/i.test(standardized);
    const hasZip = /\b\d{5}(-\d{4})?\b/.test(standardized);
    
    if (hasNumber && (hasState || hasZip)) {
      return { standardized, status: 'valid' };
    } else if (hasNumber) {
      return { standardized, status: 'partial' };
    }
    return { standardized, status: 'invalid' };
  } catch {
    return { standardized: address, status: 'invalid' };
  }
}
