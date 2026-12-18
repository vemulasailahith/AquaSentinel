import { INITIAL_MOCK_ISSUES } from './mockIssues';
import { INITIAL_MOCK_NOTIFICATIONS } from './mockNotifications';
import { MOCK_USERS } from './mockUsers';

// Mutable in-memory store used strictly when VITE_API_MODE=mock
export const mockStore = {
  users: [...MOCK_USERS],
  issues: INITIAL_MOCK_ISSUES.map((issue) => ({
    ...issue,
    media: [...issue.media],
    events: [...issue.events],
  })),
  notifications: [...INITIAL_MOCK_NOTIFICATIONS],
  nextIssueId: 1007,
  nextWorkOrderId: 2005,
  nextEventId: 100,
  nextResolutionId: 3002,
};

export function getMockTechnicians() {
  return mockStore.users
    .filter((u) => u.role === 'TECHNICIAN')
    .map((tech) => {
      const assignedOrders = mockStore.issues
        .filter((i) => i.workOrder && i.workOrder.technicianId === tech.id)
        .map((i) => ({ ...i.workOrder, issueCategory: i.category, priority: i.priority }));
      const completedCount = assignedOrders.filter((w) => w.status === 'RESOLVED').length;
      const activeCount = assignedOrders.filter((w) => w.status !== 'RESOLVED').length;
      return {
        ...tech,
        assignedCount: assignedOrders.length,
        activeWorkload: activeCount,
        completedCount,
        workOrders: assignedOrders,
      };
    });
}
