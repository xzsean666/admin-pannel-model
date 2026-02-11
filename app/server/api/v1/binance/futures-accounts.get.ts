import { binanceService } from '@services/binanceService';

export default defineEventHandler(async (event) => {
    const user = (event.context as any).user;

    if (!user) {
        throw createError({
            statusCode: 401,
            statusMessage: 'Unauthorized',
        });
    }

    try {
        const result = await binanceService.getAllFuturesAccounts();

        // Admin can see all accounts
        if (user.isAdmin) {
            return result;
        }

        const allowedAccounts: string[] = user.privileges?.futureAccounts || [];

        // If no privileges, return empty
        if (allowedAccounts.length === 0) {
            return {
                ...result,
                accounts: [],
                failed_accounts: [],
            };
        }

        // Filter accounts based on user privileges
        return {
            ...result,
            accounts: (result as any).accounts?.filter((acc: any) =>
                allowedAccounts.includes(acc.user_id)
            ) || [],
            failed_accounts: (result as any).failed_accounts?.filter((acc: any) =>
                allowedAccounts.includes(acc.user_id)
            ) || [],
        };
    } catch (error: any) {
        throw createError({
            statusCode: 500,
            statusMessage: error.message || 'Failed to fetch futures accounts',
        });
    }
});
