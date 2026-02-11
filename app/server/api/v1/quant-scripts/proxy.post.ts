import { quantScriptService } from '@services/quantScriptService';

export default defineEventHandler(async (event) => {
    const user = (event.context as any).user;

    if (!user) {
        throw createError({
            statusCode: 401,
            statusMessage: 'Unauthorized',
        });
    }

    // Only admin can use the proxy
    if (!user.isAdmin) {
        throw createError({
            statusCode: 403,
            statusMessage: 'Forbidden: Admin access required',
        });
    }

    const body = await readBody(event);
    const { networkId, method, endpoint, data, params } = body;

    if (!networkId || !method || !endpoint) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Missing required fields: networkId, method, endpoint',
        });
    }

    const username = user.username;

    try {
        const result = await quantScriptService.proxyRequest(networkId, username, {
            method,
            endpoint,
            data,
            params,
        });
        return {
            success: true,
            data: result,
        };
    } catch (error: any) {
        throw createError({
            statusCode: 500,
            statusMessage: error.message || 'Proxy request failed',
        });
    }
});
