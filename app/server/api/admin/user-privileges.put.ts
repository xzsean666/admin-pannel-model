import { UserService } from '@services/userService';

export default defineEventHandler(async (event) => {
    requireAdminSecret(event);
    const userService = new UserService();

    const body = await readBody(event);
    const { username, privileges } = body;

    if (!username) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Username is required',
        });
    }

    try {
        // Here we shortcut the checkCurentUserIsAdmin by using requireAdminSecret already
        // But userService.updateUserAdminPrivileges expects a user object for internal check.
        // We can just call userAdminDB directly if we want, or mock a current_user.
        // Let's use the DB directly to avoid needing a fake 'current_user' object.
        const userAdminDB = userService.user_admin; // wait, this is user_admin table

        // Actually UserService has userAdminDB as private. 
        // Let's modify UserService to make it public or add a method that doesn't check current_user if we are already admin verified.

        await userService.updateUserPrivilegesByAdmin(username, privileges);

        return {
            success: true,
        };
    } catch (error: any) {
        throw createError({
            statusCode: 500,
            statusMessage: error.message || 'Failed to update user privileges',
        });
    }
});
