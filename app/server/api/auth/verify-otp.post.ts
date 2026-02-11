import { UserService } from '@services/userService';


export default defineEventHandler(async (event) => {
    const userService = new UserService();
    const body = await readBody(event);
    const { username, token } = body;

    if (!username || !token) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Username and token are required',
        });
    }

    try {
        const result = await userService.registerOTP(username, token);
        return {
            success: true,
            data: result,
        };
    } catch (error: any) {
        throw createError({
            statusCode: 400,
            statusMessage: error.message || 'Verification failed',
        });
    }
});
