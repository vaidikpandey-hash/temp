import { supabase } from '@/integrations/supabase/client';

export type ApplicationAuditStatus = 
  | 'pending_review'   // Initial state, waiting for audit
  | 'under_review'     // Auditor is actively reviewing
  | 'approved'         // All documents/transactions passed audit
  | 'denied'           // One or more items failed audit
  | 'needs_more_info'; // Waiting for additional information

interface WorkflowResult {
  success: boolean;
  newStatus?: ApplicationAuditStatus;
  error?: string;
}

/**
 * Compute and update the application status based on document and transaction decisions.
 * 
 * Logic:
 * - If any document is rejected -> application is denied
 * - If any document needs_more_info -> application needs_more_info
 * - If any transaction is denied -> application is denied
 * - If any transaction needs_review -> application needs_more_info
 * - If all documents are accepted AND all transactions are approved -> application is approved
 * - If there are pending documents or transactions -> application is under_review
 */
export async function updateApplicationStatus(applicationId: string): Promise<WorkflowResult> {
  try {
    // Fetch all documents for this application
    const { data: documents, error: docError } = await supabase
      .from('documents')
      .select('id, status')
      .eq('application_id', applicationId);

    if (docError) {
      throw new Error(`Failed to fetch documents: ${docError.message}`);
    }

    // Fetch all transactions for this application
    const { data: transactions, error: txError } = await supabase
      .from('transactions')
      .select('id, status')
      .eq('application_id', applicationId);

    if (txError) {
      throw new Error(`Failed to fetch transactions: ${txError.message}`);
    }

    // Analyze document statuses
    const docStatuses = documents?.map(d => d.status) || [];
    const hasRejectedDoc = docStatuses.includes('rejected');
    const hasNeedsInfoDoc = docStatuses.includes('needs_more_info');
    const hasPendingDoc = docStatuses.includes('pending_review') || docStatuses.includes('pending_classification');
    const allDocsAccepted = documents?.length > 0 && docStatuses.every(s => s === 'accepted');

    // Analyze transaction statuses
    const txStatuses = transactions?.map(t => t.status) || [];
    const hasDeniedTx = txStatuses.includes('denied');
    const hasNeedsReviewTx = txStatuses.includes('under_review');
    const hasPendingTx = txStatuses.includes('pending');
    const allTxApproved = transactions?.length === 0 || txStatuses.every(s => s === 'approved');

    // Determine new status
    let newStatus: ApplicationAuditStatus;

    if (hasRejectedDoc || hasDeniedTx) {
      newStatus = 'denied';
    } else if (hasNeedsInfoDoc || hasNeedsReviewTx) {
      newStatus = 'needs_more_info';
    } else if (allDocsAccepted && allTxApproved && !hasPendingDoc && !hasPendingTx) {
      newStatus = 'approved';
    } else if (hasPendingDoc || hasPendingTx) {
      newStatus = 'under_review';
    } else {
      newStatus = 'under_review';
    }

    // Update application status
    const { error: updateError } = await supabase
      .from('applications')
      .update({
        status: newStatus,
        updated_at: new Date().toISOString()
      })
      .eq('id', applicationId);

    if (updateError) {
      throw new Error(`Failed to update application: ${updateError.message}`);
    }

    // Log to audit trail
    await supabase
      .from('audit_log')
      .insert({
        action: 'application_status_updated',
        entity_type: 'application',
        entity_id: applicationId,
        details: {
          new_status: newStatus,
          document_count: documents?.length || 0,
          transaction_count: transactions?.length || 0,
          doc_statuses: docStatuses,
          tx_statuses: txStatuses
        }
      });

    return { success: true, newStatus };
  } catch (error) {
    console.error('Workflow update error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update application status'
    };
  }
}

/**
 * Get aggregated dashboard metrics from real database data
 */
export async function getDashboardMetrics() {
  try {
    // Fetch application counts by status
    const { data: applications, error: appError } = await supabase
      .from('applications')
      .select('status');

    if (appError) throw appError;

    // Fetch document counts by status
    const { data: documents, error: docError } = await supabase
      .from('documents')
      .select('status, processing_status');

    if (docError) throw docError;

    // Fetch transaction counts by status
    const { data: transactions, error: txError } = await supabase
      .from('transactions')
      .select('status');

    if (txError) throw txError;

    // Fetch provider counts by status
    const { data: providers, error: provError } = await supabase
      .from('providers')
      .select('status');

    if (provError) throw provError;

    // Calculate metrics
    const appStatuses = applications?.map(a => a.status) || [];
    const docStatuses = documents?.map(d => d.status) || [];
    const txStatuses = transactions?.map(t => t.status) || [];
    const provStatuses = providers?.map(p => p.status) || [];

    const applicationsPendingReview = appStatuses.filter(s => s === 'pending_review' || s === 'submitted').length;
    const applicationsUnderReview = appStatuses.filter(s => s === 'under_review').length;
    const applicationsApproved = appStatuses.filter(s => s === 'approved').length;
    const applicationsDenied = appStatuses.filter(s => s === 'denied').length;
    const applicationsNeedsInfo = appStatuses.filter(s => s === 'needs_more_info').length;

    const documentsPendingReview = docStatuses.filter(s => s === 'pending_review').length;
    const documentsAccepted = docStatuses.filter(s => s === 'accepted').length;
    const documentsRejected = docStatuses.filter(s => s === 'rejected').length;

    const transactionsPending = txStatuses.filter(s => s === 'pending').length;
    const transactionsApproved = txStatuses.filter(s => s === 'approved').length;
    const transactionsDenied = txStatuses.filter(s => s === 'denied').length;
    const transactionsUnderReview = txStatuses.filter(s => s === 'under_review').length;

    const providersPendingReview = provStatuses.filter(s => s === 'pending_review').length;

    // Calculate rates
    const totalDecidedApps = applicationsApproved + applicationsDenied;
    const denialRate = totalDecidedApps > 0 
      ? Math.round((applicationsDenied / totalDecidedApps) * 100 * 10) / 10
      : 0;

    return {
      // Primary metrics
      applicationsPendingReview,
      applicationsUnderReview,
      applicationsApproved,
      applicationsDenied,
      applicationsNeedsInfo,
      
      documentsPendingReview,
      documentsAccepted,
      documentsRejected,
      
      transactionsPending,
      transactionsApproved,
      transactionsDenied,
      transactionsUnderReview,
      
      providersPendingReview,
      
      // Calculated metrics
      denialRate,
      totalApplications: applications?.length || 0,
      totalDocuments: documents?.length || 0,
      totalTransactions: transactions?.length || 0,
    };
  } catch (error) {
    console.error('Failed to fetch dashboard metrics:', error);
    return null;
  }
}
