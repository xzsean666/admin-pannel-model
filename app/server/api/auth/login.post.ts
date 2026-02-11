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
        const accessToken = await userService.login(username, token);
        return {
            success: true,
            data: {
                accessToken,
            },
        };
    } catch (error: any) {
        throw createError({
            statusCode: 401,
            statusMessage: error.message || 'Login failed',
        });
    }
});
