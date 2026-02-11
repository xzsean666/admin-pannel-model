import { UserService } from '@services/userService';

export default defineEventHandler(async (event) => {
    requireAdminSecret(event);
    const userService = new UserService();

    const query = getQuery(event);
    const username = query.username as string;

    if (!username) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Username is required',
        });
    }

    try {
        const privileges = await userService.getUserPrivileges(username);
        return {
            success: true,
            data: privileges,
        };
    } catch (error: any) {
        throw createError({
            statusCode: 500,
            statusMessage: error.message || 'Failed to get user privileges',
        });
    }
});
