import { config } from '@helpers/config';

export function requireAdminSecret(event: any) {
    const secret = getRequestHeader(event, 'x-admin-secret');
    if (!secret || secret !== config.auth.ADMIN_AUTH_CODE) {
        throw createError({
            statusCode: 403,
            statusMessage: 'Forbidden: Invalid admin secret',
        });
    }
}
