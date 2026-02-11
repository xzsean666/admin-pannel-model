import { tradeLiveService } from '@services/tradeLiveService';
import { UserService } from '@services/userService';

export default defineEventHandler(async (event) => {
    const userService = new UserService();
    const authHeader = getHeader(event, 'Authorization');
    if (!authHeader) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' });
    }

    const token = authHeader.replace('Bearer ', '');
    const payload = await userService.verifyAccessToken(token);
    if (!payload) {
        throw createError({ statusCode: 401, statusMessage: 'Invalid token' });
    }

    try {
        const stats = await tradeLiveService.getAllQuantStats(payload);
        return {
            success: true,
            data: stats,
        };
    } catch (error: any) {
        throw createError({
            statusCode: 500,
            statusMessage: error.message || 'Failed to fetch quant stats',
        });
    }
});
