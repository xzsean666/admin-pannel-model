import { binanceService } from '@services/binanceService';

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
            statusMessage: 'User ID is required',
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
        const result = await binanceService.getAccountOrders(userId);
        return result;
    } catch (error: any) {
        throw createError({
            statusCode: 500,
            statusMessage: error.message || 'Failed to fetch account orders',
        });
    }
});
