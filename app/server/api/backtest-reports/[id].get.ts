
import { backtestHubService } from '../../../services/backtestHubService';

export default defineEventHandler(async (event) => {
    const user = (event.context as any).user;

    if (!user) {
        throw createError({
            statusCode: 401,
            statusMessage: 'Unauthorized',
        });
    }

    if (!user.isAdmin) {
        const allowedBacktest: string[] = user.privileges?.backtest || [];
        if (allowedBacktest.length === 0) {
            throw createError({
                statusCode: 403,
                statusMessage: 'Forbidden: No backtest access',
            });
        }
    }

    const id = getRouterParam(event, 'id');

    if (!id) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Missing report ID',
        });
    }

    try {
        const report = await backtestHubService.getReport(id);

        if (!report) {
            throw createError({
                statusCode: 404,
                statusMessage: 'Report not found',
            });
        }

        return {
            code: 200,
            message: 'success',
            data: report,
        };
    } catch (error: any) {
        if (error.statusCode) throw error;
        console.error(`Failed to get backtest report ${id}:`, error);
        throw createError({
            statusCode: 500,
            statusMessage: 'Failed to get backtest report',
        });
    }
});
