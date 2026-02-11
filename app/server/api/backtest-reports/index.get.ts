
import { backtestHubService } from '../../../services/backtestHubService';

export default defineEventHandler(async (event) => {
    const user = (event.context as any).user;

    if (!user) {
        throw createError({
            statusCode: 401,
            statusMessage: 'Unauthorized',
        });
    }

    // Check backtest access permission
    if (!user.isAdmin) {
        const allowedBacktest: string[] = user.privileges?.backtest || [];
        if (allowedBacktest.length === 0) {
            return {
                code: 200,
                message: 'success',
                data: { items: [], total: 0, page: 1, pageSize: 10 },
            };
        }
    }

    const query = getQuery(event);
    const page = parseInt(query.page as string) || 1;
    const pageSize = parseInt(query.pageSize as string) || 10;
    const search = query.search as string | undefined;
    const sortBy = query.sortBy as string | undefined;
    const sortOrder = (query.sortOrder as string)?.toUpperCase() as 'ASC' | 'DESC' | undefined;

    try {
        const result = await backtestHubService.getReports({
            page,
            pageSize,
            search,
            sortBy,
            sortOrder,
        });

        return {
            code: 200,
            message: 'success',
            data: result,
        };
    } catch (error) {
        console.error('Failed to get backtest reports:', error);
        throw createError({
            statusCode: 500,
            statusMessage: 'Failed to get backtest reports',
        });
    }
});
