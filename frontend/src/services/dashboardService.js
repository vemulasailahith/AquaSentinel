import api from './api';
import { API_MODE, ENDPOINTS } from '../config/apiConfig';
import { MOCK_ANALYTICS } from '../mocks/mockAnalytics';
import { mockStore } from '../mocks/mockStore';
import { ISSUE_CATEGORIES } from '../utils/constants';

export async function getServicePerformance() {
  if (API_MODE === 'mock') {
    const issues = mockStore.issues;
    const canonical = issues.filter((i) => i.status !== 'DUPLICATE');
    const resolved = canonical.filter((i) => i.status === 'RESOLVED');
    const open = canonical.filter((i) => i.status === 'OPEN');
    const highPriority = canonical.filter(
      (i) => i.priority === 'HIGH' || i.priority === 'CRITICAL'
    );
    const assigned = canonical.filter((i) => i.workOrder !== null);

    const byCategory = ISSUE_CATEGORIES.map((cat) => ({
      category: cat,
      count: issues.filter((i) => i.category === cat).length,
    }));

    const statusCounts = {};
    issues.forEach((i) => {
      statusCounts[i.status] = (statusCounts[i.status] || 0) + 1;
    });
    const byStatus = Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count,
    }));

    const closureRatePercent = canonical.length
      ? Math.round((resolved.length / canonical.length) * 100)
      : 0;

    return {
      ...MOCK_ANALYTICS,
      summary: {
        ...MOCK_ANALYTICS.summary,
        totalComplaints: issues.length,
        canonicalComplaints: canonical.length,
        duplicateComplaints: issues.length - canonical.length,
        openComplaints: open.length,
        highPriorityComplaints: highPriority.length,
        assignedWorkOrders: assigned.length,
        resolvedComplaints: resolved.length,
        closureRatePercent,
      },
      byCategory,
      byStatus,
    };
  }

  const response = await api.get(ENDPOINTS.REPORTS.SERVICE_PERFORMANCE);
  return response.data;
}
