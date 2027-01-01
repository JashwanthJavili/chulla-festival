export const FESTIVAL_NAME = 'Govinda Yatra’s';
export const EVENT_NAME = 'Chulla Festival';

export const REGISTRATIONS_PAGE_SIZE = 10;

export const FIELD_LIMITS = {
  devoteeName: 80,
  prasadamItem: 80,
  ingredient: 40,
  ingredientCount: 20,
} as const;

/** Address of the admin pages. */
const ADMIN = '/admin-govinda-seva';

export const ROUTES = {
  register: '/',
  success: '/registration/success',
  adminLogin: `${ADMIN}/login`,
  dashboard: ADMIN,
  registrations: `${ADMIN}/registrations`,
  attendance: `${ADMIN}/attendance`,
} as const;
