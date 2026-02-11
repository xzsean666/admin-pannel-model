import { config } from '../../../../helpers/config';

export default defineEventHandler(async (event) => {
    const user = (event.context as any).user;

    if (!user) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' });
    }

    if (!user.isAdmin) {
        const allowedBacktest: string[] = user.privileges?.backtest || [];
        if (allowedBacktest.length === 0) {
            throw createError({ statusCode: 403, statusMessage: 'Forbidden: No backtest access' });
        }
    }

    const id = getRouterParam(event, 'id');

    if (!id) {
        throw createError({ statusCode: 400, statusMessage: 'Missing backtest ID' });
    }

    const baseUrl = config.BACKTEST_HUB?.API_URL;
    if (!baseUrl) {
        throw createError({ statusCode: 500, statusMessage: 'BACKTEST_HUB_API is not configured' });
    }

    const url = `${baseUrl.replace(/\/+$/, '')}/runs/backtest/${encodeURIComponent(id)}/download_code`;

    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
            const detail = await response.text().catch(() => 'Unknown error');
            throw createError({
                statusCode: response.status,
                statusMessage: `Failed to download code: ${detail}`,
            });
        }

        setResponseHeaders(event, {
            'Content-Type': 'application/zip',
            'Content-Disposition': `attachment; filename="${id}_code.zip"`,
        });

        if (response.body) {
            return sendStream(event, response.body as any);
        }

        const body = await response.arrayBuffer();
        return new Uint8Array(body);
    } catch (error: any) {
        if (error.statusCode) throw error;
        console.error(`[BacktestHub] download_code error id=${id}:`, error);
        throw createError({ statusCode: 500, statusMessage: 'Failed to download code' });
    }
});
