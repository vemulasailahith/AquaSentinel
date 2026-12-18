import api from './api';
import { API_MODE, ENDPOINTS } from '../config/apiConfig';
import { mockStore, getMockTechnicians } from '../mocks/mockStore';

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });
}

export async function getIssues(params = {}) {
  if (API_MODE === 'mock') {
    let items = [...mockStore.issues];

    if (params.reporterId) {
      items = items.filter((i) => i.reporterId === Number(params.reporterId));
    }
    if (params.status) {
      items = items.filter((i) => i.status === params.status);
    }
    if (params.category) {
      items = items.filter((i) => i.category === params.category);
    }
    if (params.priority) {
      items = items.filter((i) => i.priority === params.priority);
    }
    if (params.area) {
      const areaQ = params.area.toLowerCase();
      items = items.filter(
        (i) =>
          (i.area || '').toLowerCase().includes(areaQ) ||
          (i.address || '').toLowerCase().includes(areaQ)
      );
    }
    if (params.search) {
      const q = params.search.toLowerCase();
      items = items.filter(
        (i) =>
          String(i.id).includes(q) ||
          i.category.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          i.address.toLowerCase().includes(q) ||
          (i.reporterName || '').toLowerCase().includes(q)
      );
    }

    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    if (params.page !== undefined && params.size !== undefined) {
      const page = Number(params.page) || 0;
      const size = Number(params.size) || 10;
      const start = page * size;
      return {
        content: items.slice(start, start + size),
        totalElements: items.length,
        totalPages: Math.max(1, Math.ceil(items.length / size)),
        page,
        size,
      };
    }

    return {
      content: items,
      totalElements: items.length,
      totalPages: 1,
      page: 0,
      size: items.length || 10,
    };
  }

  const response = await api.get(ENDPOINTS.ISSUES.BASE, { params });
  const data = response.data;
  if (Array.isArray(data)) {
    return {
      content: data,
      totalElements: data.length,
      totalPages: 1,
      page: 0,
      size: data.length || 10,
    };
  }
  return data;
}

export async function getIssueById(id) {
  if (API_MODE === 'mock') {
    const issue = mockStore.issues.find((i) => String(i.id) === String(id));
    if (!issue) throw new Error(`Complaint #${id} was not found.`);
    const canonicalIssue = issue.duplicateOfIssueId
      ? mockStore.issues.find((c) => c.id === issue.duplicateOfIssueId) || null
      : null;
    const duplicateReports = mockStore.issues.filter((d) => d.duplicateOfIssueId === issue.id);
    return { ...issue, canonicalIssue, duplicateReports };
  }

  const response = await api.get(ENDPOINTS.ISSUES.BY_ID(id));
  return response.data;
}

export async function createIssue(issuePayload, imageFile, onUploadProgress) {
  if (API_MODE === 'mock') {
    const nowIso = new Date().toISOString();
    const id = mockStore.nextIssueId++;
    const media = [];

    if (imageFile) {
      if (onUploadProgress) onUploadProgress(50);
      const dataUrl = await readFileAsDataUrl(imageFile);
      media.push({
        id: Date.now(),
        fileUrl: dataUrl,
        mediaType: imageFile.type,
        uploadedAt: nowIso,
      });
      if (onUploadProgress) onUploadProgress(100);
    }

    const newIssue = {
      id,
      reporterId: issuePayload.reporterId || 1,
      reporterName: issuePayload.reporterName || 'Citizen Reporter',
      category: issuePayload.category,
      description: issuePayload.description,
      latitude: Number(issuePayload.latitude),
      longitude: Number(issuePayload.longitude),
      address: issuePayload.address,
      area: issuePayload.area || issuePayload.address.split(',')[0]?.trim() || 'City Zone',
      priority: issuePayload.estimatedSeverity || 'MEDIUM',
      status: 'OPEN',
      observedAt: issuePayload.observedAt,
      createdAt: nowIso,
      updatedAt: nowIso,
      duplicateOfIssueId: null,
      reopenCount: 0,
      media,
      workOrder: null,
      resolution: null,
      feedback: null,
      events: [
        {
          id: mockStore.nextEventId++,
          actorId: issuePayload.reporterId || 1,
          actorName: `${issuePayload.reporterName || 'Reporter'} (Reporter)`,
          oldStatus: null,
          newStatus: 'OPEN',
          note: 'Initial water-loss report submitted.',
          createdAt: nowIso,
        },
      ],
    };

    mockStore.issues.unshift(newIssue);
    return newIssue;
  }

  // Supports multipart/form-data when an image file is attached; falls back to JSON otherwise
  if (imageFile) {
    const formData = new FormData();
    formData.append(
      'issue',
      new Blob([JSON.stringify(issuePayload)], { type: 'application/json' })
    );
    formData.append('file', imageFile);

    const response = await api.post(ENDPOINTS.ISSUES.BASE, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        if (onUploadProgress && progressEvent.total) {
          onUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
        }
      },
    });
    return response.data;
  }

  const response = await api.post(ENDPOINTS.ISSUES.BASE, issuePayload);
  return response.data;
}

export async function triageIssue(id, triagePayload) {
  if (API_MODE === 'mock') {
    const idx = mockStore.issues.findIndex((i) => String(i.id) === String(id));
    if (idx === -1) throw new Error(`Complaint #${id} not found.`);

    const target = mockStore.issues[idx];
    const nowIso = new Date().toISOString();
    const oldStatus = target.status;

    if (triagePayload.duplicateOfIssueId) {
      if (Number(triagePayload.duplicateOfIssueId) === target.id) {
        throw new Error('An issue cannot be linked as a duplicate of itself.');
      }
      const canonical = mockStore.issues.find(
        (c) => String(c.id) === String(triagePayload.duplicateOfIssueId)
      );
      if (!canonical) {
        throw new Error(`Canonical complaint #${triagePayload.duplicateOfIssueId} not found.`);
      }
      if (canonical.duplicateOfIssueId) {
        throw new Error('Cannot link to another duplicate complaint; select the canonical issue.');
      }
      target.duplicateOfIssueId = canonical.id;
      target.status = 'DUPLICATE';
    }

    if (triagePayload.priority) {
      target.priority = triagePayload.priority;
    }

    target.updatedAt = nowIso;
    target.events.push({
      id: mockStore.nextEventId++,
      actorId: triagePayload.actorId || 2,
      actorName: `${triagePayload.actorName || 'Coordinator'} (Coordinator)`,
      oldStatus,
      newStatus: target.status,
      note:
        triagePayload.note ||
        (triagePayload.duplicateOfIssueId
          ? `Linked as duplicate of #${triagePayload.duplicateOfIssueId}.`
          : `Validated report and set priority to ${target.priority}.`),
      createdAt: nowIso,
    });

    return target;
  }

  const response = await api.patch(ENDPOINTS.ISSUES.TRIAGE(id), triagePayload);
  return response.data;
}

export async function assignTechnician(id, assignmentPayload) {
  if (API_MODE === 'mock') {
    const idx = mockStore.issues.findIndex((i) => String(i.id) === String(id));
    if (idx === -1) throw new Error(`Complaint #${id} not found.`);
    const target = mockStore.issues[idx];

    const technician = mockStore.users.find(
      (u) => String(u.id) === String(assignmentPayload.technicianId)
    );
    if (!technician) throw new Error('Selected technician was not found.');

    const nowIso = new Date().toISOString();
    const oldStatus = target.status;

    target.workOrder = {
      id: target.workOrder?.id || mockStore.nextWorkOrderId++,
      issueId: target.id,
      technicianId: technician.id,
      technicianName: technician.name,
      assignedBy: assignmentPayload.assignedBy || 2,
      assignedByName: assignmentPayload.assignedByName || 'Priya Nair',
      dueAt: assignmentPayload.dueAt,
      status: 'ASSIGNED',
    };
    target.status = 'ASSIGNED';
    target.updatedAt = nowIso;
    target.events.push({
      id: mockStore.nextEventId++,
      actorId: assignmentPayload.assignedBy || 2,
      actorName: `${assignmentPayload.assignedByName || 'Coordinator'} (Coordinator)`,
      oldStatus,
      newStatus: 'ASSIGNED',
      note:
        assignmentPayload.note ||
        `Assigned to ${technician.name} with target due date.`,
      createdAt: nowIso,
    });

    return target;
  }

  const response = await api.post(ENDPOINTS.ISSUES.ASSIGNMENTS(id), assignmentPayload);
  return response.data;
}

export async function reopenIssue(id, { reason, actorId, actorName }) {
  if (API_MODE === 'mock') {
    const target = mockStore.issues.find((i) => String(i.id) === String(id));
    if (!target) throw new Error(`Complaint #${id} not found.`);
    const nowIso = new Date().toISOString();
    const oldStatus = target.status;

    target.status = 'REOPENED';
    target.reopenCount = (target.reopenCount || 0) + 1;
    if (target.workOrder) {
      target.workOrder.status = 'ASSIGNED';
    }
    target.updatedAt = nowIso;
    target.events.push({
      id: mockStore.nextEventId++,
      actorId: actorId || 1,
      actorName: actorName || 'AquaSentinel User',
      oldStatus,
      newStatus: 'REOPENED',
      note: reason || 'Issue reopened for follow-up inspection.',
      createdAt: nowIso,
    });

    return target;
  }

  const response = await api.post(ENDPOINTS.ISSUES.REOPEN(id), { reason });
  return response.data;
}

// Placeholder integration for coordinator technician roster
export async function getTechnicians() {
  if (API_MODE === 'mock') {
    return getMockTechnicians();
  }

  const response = await api.get(ENDPOINTS.USERS.TECHNICIANS);
  return response.data;
}
