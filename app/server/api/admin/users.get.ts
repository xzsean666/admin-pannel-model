import { UserService } from '@services/userService';


export default defineEventHandler(async (event) => {
    requireAdminSecret(event);
    const userService = new UserService();

    try {
        const users = await userService.listAllUsers();

        // Enrich with admin status
        const result = await Promise.all(users.map(async (username) => {
            const isAdmin = await userService.isAdmin(username);
            return {
                username,
                isAdmin
            };
        }));

        return {
            success: true,
            data: result,
        };
    } catch (error: any) {
        throw createError({
            statusCode: 500,
            statusMessage: error.message || 'Failed to list users',
        });
    }
});
