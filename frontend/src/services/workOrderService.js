import api from './api';
import { API_MODE, ENDPOINTS } from '../config/apiConfig';
import { mockStore } from '../mocks/mockStore';

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read evidence image file.'));
    reader.readAsDataURL(file);
  });
}

export async function getMyWorkOrders(technicianId) {
  if (API_MODE === 'mock') {
    return mockStore.issues
      .filter((issue) => {
        if (!issue.workOrder) return false;
        return technicianId ? issue.workOrder.technicianId === Number(technicianId) : true;
      })
      .map((issue) => ({
        ...issue.workOrder,
        issue: {
          id: issue.id,
          category: issue.category,
          description: issue.description,
          address: issue.address,
          area: issue.area,
          latitude: issue.latitude,
          longitude: issue.longitude,
          priority: issue.priority,
          status: issue.status,
          observedAt: issue.observedAt,
          media: issue.media,
          events: issue.events,
          resolution: issue.resolution,
          reporterName: issue.reporterName,
        },
      }));
  }

  const response = await api.get(ENDPOINTS.WORK_ORDERS.MY);
  return response.data;
}

export async function getWorkOrderById(workOrderId, technicianId) {
  if (API_MODE === 'mock') {
    const orders = await getMyWorkOrders(technicianId);
    const match = orders.find((wo) => String(wo.id) === String(workOrderId));
    if (!match) {
      throw new Error(`Work order #${workOrderId} was not found or is not assigned to you.`);
    }
    return match;
  }

  const orders = await getMyWorkOrders();
  const list = Array.isArray(orders) ? orders : orders?.content || [];
  const match = list.find((wo) => String(wo.id) === String(workOrderId));
  if (!match) {
    throw new Error(`Work order #${workOrderId} was not found.`);
  }
  return match;
}

export async function updateWorkOrderStatus(workOrderId, { status, note, actorId, actorName }) {
  if (API_MODE === 'mock') {
    const issue = mockStore.issues.find(
      (i) => i.workOrder && String(i.workOrder.id) === String(workOrderId)
    );
    if (!issue) throw new Error(`Work order #${workOrderId} not found.`);

    const nowIso = new Date().toISOString();
    const oldStatus = issue.status;

    issue.workOrder.status = status;
    issue.status = status;
    issue.updatedAt = nowIso;
    issue.events.push({
      id: mockStore.nextEventId++,
      actorId: actorId || issue.workOrder.technicianId,
      actorName: `${actorName || issue.workOrder.technicianName} (Technician)`,
      oldStatus,
      newStatus: status,
      note: note || `Work order updated to ${status}.`,
      createdAt: nowIso,
    });

    return { workOrder: issue.workOrder, issue };
  }

  const response = await api.patch(ENDPOINTS.WORK_ORDERS.STATUS(workOrderId), {
    status,
    note,
  });
  return response.data;
}

export async function submitWorkOrderResolution(
  workOrderId,
  { repairNotes, resolvedAt, actorId, actorName },
  evidenceFile,
  onUploadProgress
) {
  if (API_MODE === 'mock') {
    const issue = mockStore.issues.find(
      (i) => i.workOrder && String(i.workOrder.id) === String(workOrderId)
    );
    if (!issue) throw new Error(`Work order #${workOrderId} not found.`);

    let evidenceUrl = '';
    if (evidenceFile) {
      if (onUploadProgress) onUploadProgress(50);
      evidenceUrl = await readFileAsDataUrl(evidenceFile);
      if (onUploadProgress) onUploadProgress(100);
    }

    const nowIso = new Date().toISOString();
    const oldStatus = issue.status;

    issue.resolution = {
      id: mockStore.nextResolutionId++,
      workOrderId: issue.workOrder.id,
      repairNotes,
      resolvedAt: resolvedAt || nowIso,
      evidenceUrl,
    };
    issue.workOrder.status = 'RESOLVED';
    issue.status = 'RESOLVED';
    issue.updatedAt = nowIso;
    issue.events.push({
      id: mockStore.nextEventId++,
      actorId: actorId || issue.workOrder.technicianId,
      actorName: `${actorName || issue.workOrder.technicianName} (Technician)`,
      oldStatus,
      newStatus: 'RESOLVED',
      note: `Resolution submitted: ${repairNotes}`,
      createdAt: nowIso,
    });

    return { workOrder: issue.workOrder, resolution: issue.resolution, issue };
  }

  const formData = new FormData();
  formData.append(
    'resolution',
    new Blob([JSON.stringify({ repairNotes, resolvedAt })], { type: 'application/json' })
  );
  if (evidenceFile) {
    formData.append('file', evidenceFile);
  }

  const response = await api.post(ENDPOINTS.WORK_ORDERS.RESOLUTION(workOrderId), formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (progressEvent) => {
      if (onUploadProgress && progressEvent.total) {
        onUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
      }
    },
  });
  return response.data;
}
