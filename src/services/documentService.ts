import { supabase } from '@/integrations/supabase/client';
import { updateApplicationStatus } from './applicationWorkflowService';

export interface DocumentUploadResult {
  success: boolean;
  documentId?: string;
  error?: string;
}

export interface ProcessingResult {
  success: boolean;
  doc_type?: string;
  doc_type_confidence?: number;
  overall_confidence?: number;
  review_priority?: string;
  validation_results?: any[];
  error?: string;
}

export interface AIAssistResult {
  success: boolean;
  summary?: string;
  document_type_rationale?: string;
  key_extracted_info?: string[];
  potential_issues?: string[];
  recommendation?: 'LIKELY_ACCEPTABLE' | 'LIKELY_REJECT' | 'NEEDS_REVIEW';
  recommendation_confidence?: number;
  recommendation_rationale?: string;
  draft_audit_note?: string;
  error?: string;
}

// Upload a document to storage and create a database record
export async function uploadDocument(
  file: File,
  applicationId?: string,
  intakeChannel: string = 'portal_upload',
  sourceNotes?: string
): Promise<DocumentUploadResult> {
  try {
    // Generate unique file path
    const timestamp = Date.now();
    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const filePath = `uploads/${timestamp}_${safeName}`;
    
    // Upload to storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('documents')
      .upload(filePath, file);
    
    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      throw new Error(`Failed to upload file: ${uploadError.message}`);
    }

    // Create document record
    const { data: docData, error: docError } = await supabase
      .from('documents')
      .insert({
        application_id: applicationId || null,
        file_name: file.name,
        file_path: filePath,
        file_size: file.size,
        mime_type: file.type,
        intake_channel: intakeChannel,
        source_notes: sourceNotes,
        processing_status: 'pending',
        status: 'pending_review'
      })
      .select()
      .single();

    if (docError) {
      console.error('Document record error:', docError);
      throw new Error(`Failed to create document record: ${docError.message}`);
    }

    return {
      success: true,
      documentId: docData.id
    };
  } catch (error) {
    console.error('Upload error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Upload failed'
    };
  }
}

// Trigger AI processing for a document
export async function processDocument(
  documentId: string,
  applicationData?: {
    parent_name: string;
    child_name: string;
    address: string;
  }
): Promise<ProcessingResult> {
  try {
    // Get document details
    const { data: doc, error: docError } = await supabase
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .single();

    if (docError || !doc) {
      throw new Error('Document not found');
    }

    // Get file from storage
    const { data: fileData, error: fileError } = await supabase.storage
      .from('documents')
      .download(doc.file_path);

    if (fileError || !fileData) {
      throw new Error('Failed to download file for processing');
    }

    // Convert to base64
    const arrayBuffer = await fileData.arrayBuffer();
    const base64 = btoa(
      new Uint8Array(arrayBuffer).reduce(
        (data, byte) => data + String.fromCharCode(byte),
        ''
      )
    );

    // Call processing function
    const { data, error } = await supabase.functions.invoke('process-document', {
      body: {
        documentId,
        imageBase64: base64,
        mimeType: doc.mime_type,
        applicationData
      }
    });

    if (error) {
      throw new Error(`Processing failed: ${error.message}`);
    }

    return data as ProcessingResult;
  } catch (error) {
    console.error('Processing error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Processing failed'
    };
  }
}

// Get AI reviewer assist for a document
export async function getAIReviewerAssist(
  documentData: {
    doc_type: string | null;
    doc_type_confidence: number | null;
    classification_rationale: string | null;
    extracted_fields: Record<string, any>;
    validation_results: any[];
    quality_flags: string[];
    overall_confidence: number | null;
    ocr_text: string | null;
  },
  applicationData: {
    parent_name: string;
    child_name: string;
    address: string;
    application_number: string;
  }
): Promise<AIAssistResult> {
  try {
    const { data, error } = await supabase.functions.invoke('ai-reviewer-assist', {
      body: {
        documentData,
        applicationData
      }
    });

    if (error) {
      throw new Error(`AI assist failed: ${error.message}`);
    }

    return data as AIAssistResult;
  } catch (error) {
    console.error('AI assist error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'AI assist failed',
      recommendation: 'NEEDS_REVIEW',
      summary: 'AI assistance unavailable. Please review manually.'
    };
  }
}

// Record a document decision
export async function recordDocumentDecision(
  documentId: string,
  decision: 'accept' | 'reject' | 'needs_info',
  reasonCodes: string[],
  reviewerNotes: string,
  aiAssistSnapshot?: any,
  validationResultsSnapshot?: any,
  extractedFieldsSnapshot?: any
): Promise<{ success: boolean; error?: string }> {
  try {
    // Insert decision record
    const { error: decisionError } = await supabase
      .from('document_decisions')
      .insert({
        document_id: documentId,
        decision,
        reason_codes: reasonCodes,
        reviewer_notes: reviewerNotes,
        ai_assist_snapshot: aiAssistSnapshot,
        validation_results_snapshot: validationResultsSnapshot,
        extracted_fields_snapshot: extractedFieldsSnapshot
      });

    if (decisionError) {
      throw new Error(`Failed to record decision: ${decisionError.message}`);
    }

    // Update document status
    const statusMap = {
      accept: 'accepted',
      reject: 'rejected',
      needs_info: 'needs_more_info'
    };

    const { error: updateError } = await supabase
      .from('documents')
      .update({
        status: statusMap[decision],
        reviewed_at: new Date().toISOString(),
        review_notes: reviewerNotes,
        reason_code: reasonCodes[0] || null
      })
      .eq('id', documentId);

    if (updateError) {
      throw new Error(`Failed to update document: ${updateError.message}`);
    }

    // Log to audit trail
    await supabase
      .from('audit_log')
      .insert({
        action: `document_${decision}`,
        entity_type: 'document',
        entity_id: documentId,
        details: {
          decision,
          reason_codes: reasonCodes,
          has_ai_assist: !!aiAssistSnapshot
        }
      });

    // Update application status based on all document/transaction decisions
    // First, get the document to find its application_id
    const { data: doc } = await supabase
      .from('documents')
      .select('application_id')
      .eq('id', documentId)
      .single();

    if (doc?.application_id) {
      await updateApplicationStatus(doc.application_id);
    }

    return { success: true };
  } catch (error) {
    console.error('Decision recording error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to record decision'
    };
  }
}

// Fetch documents with filtering and sorting by AI signals
export async function fetchDocuments(options: {
  status?: string;
  docType?: string;
  priority?: string;
  hasFlags?: boolean;
  limit?: number;
  offset?: number;
}) {
  let query = supabase
    .from('documents')
    .select('*', { count: 'exact' })
    .order('review_priority', { ascending: true }) // high first
    .order('overall_confidence', { ascending: true, nullsFirst: false }) // low confidence first
    .order('created_at', { ascending: false });

  if (options.status) {
    query = query.eq('status', options.status);
  }
  if (options.docType) {
    query = query.eq('doc_type', options.docType as any);
  }
  if (options.priority) {
    query = query.eq('review_priority', options.priority as any);
  }
  if (options.hasFlags) {
    query = query.not('quality_flags', 'eq', '{}');
  }
  if (options.limit) {
    query = query.limit(options.limit);
  }
  if (options.offset) {
    query = query.range(options.offset, options.offset + (options.limit || 10) - 1);
  }

  const { data, error, count } = await query;
  
  if (error) {
    console.error('Fetch documents error:', error);
    return { documents: [], count: 0, error: error.message };
  }

  return { documents: data || [], count: count || 0 };
}
