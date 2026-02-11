import { quantScriptService } from '@services/quantScriptService';

export default defineEventHandler(async (event) => {
    try {
        const networks = quantScriptService.getNetworks();
        return {
            success: true,
            data: networks,
        };
    } catch (error: any) {
        throw createError({
            statusCode: 500,
            statusMessage: error.message || 'Failed to fetch networks',
        });
    }
});
