import { UserService } from '@services/userService';

export default defineEventHandler(async (event) => {
    requireAdminSecret(event);
    const userService = new UserService();

    try {
        // We'll use the DB directly here too if the service method requires current_user
        // But userService.getAllUserAdminPrivileges exists. Let's see if it works with fake user.
        // Actually, let's just create a method that doesn't check.
        const allPrivileges = await userService.getAllUserPrivilegesByAdmin();
        return {
            success: true,
            data: allPrivileges,
        };
    } catch (error: any) {
        throw createError({
            statusCode: 500,
            statusMessage: error.message || 'Failed to get all user privileges',
        });
    }
});
