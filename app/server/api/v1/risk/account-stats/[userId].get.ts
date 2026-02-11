import { riskService } from '~/services/riskService';

export default defineEventHandler(async (event) => {
    const user = (event.context as any).user;

    if (!user) {
        throw createError({
            statusCode: 401,
            statusMessage: 'Unauthorized',
        });
    }

    const userId = getRouterParam(event, 'userId');
    if (!userId) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Missing userId',
        });
    }

    // Check if user has access to this account
    if (!user.isAdmin) {
        const allowedAccounts: string[] = user.privileges?.futureAccounts || [];
        if (!allowedAccounts.includes(userId)) {
            throw createError({
                statusCode: 403,
                statusMessage: 'Forbidden: No access to this account',
            });
        }
    }

    try {
        return await riskService.getBinanceAccountStats(userId);
    } catch (error: any) {
        console.error(`Error fetching account stats for ${userId}:`, error);
        throw createError({
            statusCode: 500,
            statusMessage: error.message || 'Internal Server Error',
        });
    }
});
