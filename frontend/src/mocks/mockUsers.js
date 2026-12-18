import { USER_ROLES } from '../utils/constants';

export const MOCK_USERS = [
  {
    id: 1,
    name: 'Aarav Mehta',
    email: 'reporter@aquasentinel.org',
    role: USER_ROLES.REPORTER,
    verified: true,
  },
  {
    id: 2,
    name: 'Priya Nair',
    email: 'coordinator@aquasentinel.org',
    role: USER_ROLES.COORDINATOR,
    verified: true,
  },
  {
    id: 3,
    name: 'Vikram Rao',
    email: 'tech1@aquasentinel.org',
    role: USER_ROLES.TECHNICIAN,
    verified: true,
    specialty: 'Pipeline & Valve Repair',
  },
  {
    id: 4,
    name: 'Sana Khan',
    email: 'tech2@aquasentinel.org',
    role: USER_ROLES.TECHNICIAN,
    verified: true,
    specialty: 'Public Standpost & Tank Maintenance',
  },
  {
    id: 5,
    name: 'Rohan Das',
    email: 'tech3@aquasentinel.org',
    role: USER_ROLES.TECHNICIAN,
    verified: true,
    specialty: 'Emergency Leak Response',
  },
];
