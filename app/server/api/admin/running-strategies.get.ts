import { redisService } from '@services/redisService';

export default defineEventHandler(async (event) => {
    requireAdminSecret(event);

    try {
        const pattern = 'trader-*:*:accounts:*';
        const keys = await redisService.getKeys(pattern);
        const strategyIds = new Set<string>();

        for (const key of keys) {
            const parts = key.split(':');
            if (parts.length >= 3 && parts[0]) {
                const strategyId = parts[0].replace('trader-', '');
                if (strategyId) {
                    strategyIds.add(strategyId);
                }
            }
        }

        return {
            success: true,
            data: Array.from(strategyIds),
        };
    } catch (error: any) {
        throw createError({
            statusCode: 500,
            statusMessage: error.message || 'Failed to get running strategies',
        });
    }
});
