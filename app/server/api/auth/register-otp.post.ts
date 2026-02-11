import { UserService } from '@services/userService';


export default defineEventHandler(async (event) => {
    const userService = new UserService();
    const body = await readBody(event);
    const { username, inviteCode } = body;

    if (!username || !inviteCode) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Username and inviteCode are required',
        });
    }

    try {
        const result = await userService.generateOTP(username, inviteCode);
        return {
            success: true,
            data: result,
        };
    } catch (error: any) {
        throw createError({
            statusCode: 400,
            statusMessage: error.message || 'Registration failed',
        });
    }
});
