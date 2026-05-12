import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AIAssistRequest {
  documentData: {
    doc_type: string;
    doc_type_confidence: number;
    classification_rationale: string;
    extracted_fields: Record<string, any>;
    validation_results: any[];
    quality_flags: string[];
    overall_confidence: number;
    ocr_text: string;
  };
  applicationData: {
    parent_name: string;
    child_name: string;
    address: string;
    application_number: string;
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { documentData, applicationData } = await req.json() as AIAssistRequest;
    
    console.log('Generating AI reviewer assist for document');
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    // Build comprehensive context for AI
    const context = {
      document: documentData,
      application: applicationData,
      validationSummary: summarizeValidations(documentData.validation_results || []),
      qualitySummary: documentData.quality_flags?.length > 0 
        ? `Quality issues detected: ${documentData.quality_flags.join(', ')}`
        : 'No quality issues detected'
    };

    const systemPrompt = `You are an expert compliance reviewer for the Texas Education Savings Account (ESA) program under SB2. 
Your role is to assist human reviewers by summarizing document analysis results and providing recommendations.

You must be:
- Clear and concise in your summaries
- Explicit about any issues or concerns
- Conservative in your recommendations (when in doubt, recommend human review)
- Professional and audit-appropriate in tone

IMPORTANT: Your recommendations are advisory only. Human reviewers make all final decisions.
Never auto-approve documents - always require human confirmation.`;

    const userPrompt = `Analyze this document review context and generate a reviewer assist summary:

Document Type: ${documentData.doc_type || 'Unclassified'}
Classification Confidence: ${documentData.doc_type_confidence || 0}%
Overall Confidence: ${documentData.overall_confidence || 0}%

Extracted Fields:
${JSON.stringify(documentData.extracted_fields || {}, null, 2)}

Validation Results:
${JSON.stringify(documentData.validation_results || [], null, 2)}

Quality Flags: ${documentData.quality_flags?.join(', ') || 'None'}

Application Data:
- Parent Name: ${applicationData.parent_name}
- Child Name: ${applicationData.child_name}
- Address: ${applicationData.address}
- Application Number: ${applicationData.application_number}

Generate a JSON response with:
{
  "summary": "A 2-3 sentence summary of what this document is and whose it appears to be",
  "document_type_rationale": "Brief explanation of why this classification was determined",
  "key_extracted_info": ["List of key information extracted", "in readable format"],
  "potential_issues": ["List of potential issues or concerns", "if any"],
  "recommendation": "LIKELY_ACCEPTABLE" | "LIKELY_REJECT" | "NEEDS_REVIEW",
  "recommendation_confidence": 85,
  "recommendation_rationale": "Clear explanation of the recommendation",
  "draft_audit_note": "A professional audit note that the reviewer can use as a starting point. Include: document type, key fields extracted (mask sensitive data), validation outcomes, and recommended decision with rationale."
}`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);
      
      if (response.status === 429) {
        throw new Error('Rate limit exceeded. Please try again later.');
      }
      if (response.status === 402) {
        throw new Error('API credits exhausted. Please add credits to continue.');
      }
      throw new Error(`AI analysis failed: ${errorText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    if (!content) {
      throw new Error('No content returned from AI');
    }

    // Parse JSON from response
    let assistResult: any;
    try {
      const jsonMatch = content.match(/```json\n?([\s\S]*?)\n?```/) || content.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : content;
      assistResult = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      // Fallback to basic response
      assistResult = {
        summary: 'Unable to generate summary. Please review document manually.',
        potential_issues: ['AI analysis could not be completed'],
        recommendation: 'NEEDS_REVIEW',
        recommendation_confidence: 50,
        recommendation_rationale: 'Manual review required due to analysis error.',
        draft_audit_note: 'Document requires manual review. AI analysis encountered an error.'
      };
    }

    console.log('AI Assist generated successfully');

    return new Response(JSON.stringify({
      success: true,
      ...assistResult
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('AI Assist error:', error);
    
    return new Response(JSON.stringify({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
      // Provide fallback content
      summary: 'AI assistance unavailable. Please review document manually.',
      potential_issues: [],
      recommendation: 'NEEDS_REVIEW',
      recommendation_confidence: 0,
      recommendation_rationale: 'AI assistance encountered an error.',
      draft_audit_note: ''
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

function summarizeValidations(validations: any[]): string {
  if (!validations || validations.length === 0) {
    return 'No validations run';
  }
  
  const passes = validations.filter(v => v.pass_fail === 'pass').length;
  const warns = validations.filter(v => v.pass_fail === 'warn').length;
  const fails = validations.filter(v => v.pass_fail === 'fail').length;
  
  return `${passes} passed, ${warns} warnings, ${fails} failed out of ${validations.length} checks`;
}
