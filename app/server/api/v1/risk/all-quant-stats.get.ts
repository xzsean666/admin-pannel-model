import { riskService } from '~/services/riskService';

export default defineEventHandler(async (event) => {
    const user = (event.context as any).user;

    if (!user) {
        throw createError({
            statusCode: 401,
            statusMessage: 'Unauthorized',
        });
    }

    // Only admin or users with network/futureAccounts access can view all quant stats
    if (!user.isAdmin) {
        const networks: string[] = user.privileges?.networks || [];
        const futureAccounts: string[] = user.privileges?.futureAccounts || [];
        if (networks.length === 0 && futureAccounts.length === 0) {
            throw createError({
                statusCode: 403,
                statusMessage: 'Forbidden: No access to quant stats',
            });
        }
    }

    try {
        return await riskService.getAllQuantStats();
    } catch (error: any) {
        console.error('Error fetching all quant stats:', error);
        throw createError({
            statusCode: 500,
            statusMessage: error.message || 'Internal Server Error',
        });
    }
});
