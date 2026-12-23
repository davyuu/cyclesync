export const SHARE_PERMISSION_LEVELS = ['BASIC', 'CALENDAR', 'DETAILED'] as const;
export type SharePermissionLevel = (typeof SHARE_PERMISSION_LEVELS)[number];
