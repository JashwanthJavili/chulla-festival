export const FESTIVAL_NAME = 'Govinda Yatra';
export const EVENT_NAME = 'Chulla Festival';

export const REGISTRATIONS_PAGE_SIZE = 10;

export const FIELD_LIMITS = {
  devoteeName: 80,
  prasadamItem: 80,
  ingredient: 40,
  ingredientCount: 20,
} as const;

export const ROUTES = {
  register: '/',
  success: '/registration/success',
  adminLogin: '/admin/login',
  dashboard: '/admin',
  registrations: '/admin/registrations',
  attendance: '/admin/attendance',
  slots: '/admin/slots',
  settings: '/admin/settings',
} as const;
