export const USER_ROLES = {
  REPORTER: 'REPORTER',
  COORDINATOR: 'COORDINATOR',
  TECHNICIAN: 'TECHNICIAN',
};

export const ROLE_LABELS = {
  REPORTER: 'Citizen Reporter',
  COORDINATOR: 'Service Coordinator',
  TECHNICIAN: 'Field Technician',
};

export const ROLE_HOME_ROUTES = {
  REPORTER: '/reporter/dashboard',
  COORDINATOR: '/coordinator/dashboard',
  TECHNICIAN: '/technician/dashboard',
};

export const ISSUE_CATEGORIES = [
  'Leaking Public Tap',
  'Damaged Pipe',
  'Overflowing Tank',
  'Other Water Wastage',
];

export const PRIORITY_LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export const ISSUE_STATUSES = {
  OPEN: 'OPEN',
  ASSIGNED: 'ASSIGNED',
  ACCEPTED: 'ACCEPTED',
  INSPECTING: 'INSPECTING',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
  DUPLICATE: 'DUPLICATE',
  REOPENED: 'REOPENED',
};

// Ordered primary repair workflow shown in trackers
export const WORKFLOW_STEPS = [
  'OPEN',
  'ASSIGNED',
  'ACCEPTED',
  'INSPECTING',
  'IN_PROGRESS',
  'RESOLVED',
];

// Exact statuses technicians are allowed to submit
export const TECHNICIAN_PROGRESS_STATUSES = [
  'ACCEPTED',
  'INSPECTING',
  'IN_PROGRESS',
  'RESOLVED',
];

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const DEFAULT_MAP_CENTER = {
  lat: 12.9716,
  lng: 77.5946,
};
