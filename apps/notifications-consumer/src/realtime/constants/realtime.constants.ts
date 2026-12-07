export const NOTIFICATION_NEW_EVENT = 'notification:new';
export const REDIS_HOST_DEFAULT = 'localhost';
export const REDIS_PORT_DEFAULT = 6379;

export const getProfileRoom = (profileId: string): string => `profile:${profileId}`;
