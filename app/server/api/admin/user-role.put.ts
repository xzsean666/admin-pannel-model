import { UserService } from '@services/userService';


export default defineEventHandler(async (event) => {
    requireAdminSecret(event);
    const userService = new UserService();

    const body = await readBody(event);
    const { username, isAdmin } = body;

    if (!username) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Username is required',
        });
    }

    try {
        await userService.updateUserAdmin(username, !!isAdmin);
        return {
            success: true,
        };
    } catch (error: any) {
        throw createError({
            statusCode: 500,
            statusMessage: error.message || 'Failed to update user role',
        });
    }
});
