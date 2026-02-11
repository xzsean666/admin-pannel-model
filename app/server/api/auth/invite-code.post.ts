import { UserService } from '@services/userService';


export default defineEventHandler(async (event) => {
    requireAdminSecret(event);
    const userService = new UserService();
    const body = await readBody(event);
    const { username } = body;

    if (!username) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Username is required',
        });
    }

    try {
        const inviteCode = await userService.createInviteCode(username);
        return {
            success: true,
            data: {
                inviteCode,
            },
        };
    } catch (error: any) {
        console.error('Invite Code Error:', error);
        throw createError({
            statusCode: 500,
            statusMessage: 'Failed to create invite code',
            message: error.message || 'Unknown error',
        });
    }
});
