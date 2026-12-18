import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES } from './constants';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email) {
  return EMAIL_REGEX.test(String(email || '').trim());
}

export function validatePassword(password) {
  if (!password || password.length < 6) {
    return 'Password must be at least 6 characters long.';
  }
  return '';
}

export function validateCoordinates(lat, lng) {
  const numLat = Number(lat);
  const numLng = Number(lng);
  if (
    lat === '' ||
    lat === null ||
    lat === undefined ||
    lng === '' ||
    lng === null ||
    lng === undefined ||
    Number.isNaN(numLat) ||
    Number.isNaN(numLng)
  ) {
    return 'Please select or enter valid latitude and longitude coordinates.';
  }
  if (numLat < -90 || numLat > 90) {
    return 'Latitude must be between -90 and 90.';
  }
  if (numLng < -180 || numLng > 180) {
    return 'Longitude must be between -180 and 180.';
  }
  return '';
}

export function validateImageFile(file) {
  if (!file) return '';
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Only JPG, JPEG, and PNG images are allowed.';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'Image size must be 5 MB or smaller.';
  }
  return '';
}

export function validateIssueReportForm(form) {
  const errors = {};
  if (!form.category) errors.category = 'Please choose an issue category.';
  if (!form.description || form.description.trim().length < 10) {
    errors.description = 'Please enter a clear description (at least 10 characters).';
  }
  if (!form.address || !form.address.trim()) {
    errors.address = 'Please enter the street address or landmark.';
  }
  const coordErr = validateCoordinates(form.latitude, form.longitude);
  if (coordErr) errors.coordinates = coordErr;
  if (!form.observedAt) errors.observedAt = 'Please provide when the leak was observed.';
  return errors;
}

export function validateResolutionForm({ repairNotes, resolvedAt, evidenceFile }) {
  const errors = {};
  if (!repairNotes || repairNotes.trim().length < 8) {
    errors.repairNotes = 'Repair notes are required (at least 8 characters).';
  }
  if (!resolvedAt) {
    errors.resolvedAt = 'Completion timestamp is required.';
  }
  if (!evidenceFile) {
    errors.evidenceFile = 'After-repair photograph evidence is required before submitting.';
  } else {
    const fileErr = validateImageFile(evidenceFile);
    if (fileErr) errors.evidenceFile = fileErr;
  }
  return errors;
}
