import api from './api';
import { API_MODE, ENDPOINTS } from '../config/apiConfig';
import { mockStore } from '../mocks/mockStore';

export async function submitIssueFeedback(issueId, { rating, comment, reporterId }) {
  if (API_MODE === 'mock') {
    const issue = mockStore.issues.find((i) => String(i.id) === String(issueId));
    if (!issue) throw new Error(`Complaint #${issueId} not found.`);
    if (issue.status !== 'RESOLVED') {
      throw new Error('Feedback can only be submitted after an issue is resolved.');
    }

    const feedback = {
      id: Date.now(),
      issueId: issue.id,
      reporterId: reporterId || issue.reporterId,
      rating: Number(rating),
      comment: comment?.trim() || '',
      createdAt: new Date().toISOString(),
    };
    issue.feedback = feedback;
    return feedback;
  }

  const response = await api.post(ENDPOINTS.ISSUES.FEEDBACK(issueId), {
    rating: Number(rating),
    comment,
  });
  return response.data;
}
