
export default defineEventHandler(async (event) => {
    requireAdminSecret(event);

    try {
        const futureSet = new Set<string>();
        const spotSet = new Set<string>();

        for (const key of Object.keys(process.env)) {
            if (!key.includes('BINANCE')) continue;
            const parts = key.split('__');
            if (parts.length < 3) continue;

            const userId = parts[0];
            const typeInfo = parts.slice(1, -1).join('__').toUpperCase();
            if (!userId || !typeInfo) continue;

            if (typeInfo.includes('FUTURE')) {
                futureSet.add(userId);
            }
            if (typeInfo.includes('SPOT')) {
                spotSet.add(userId);
            }
        }

        return {
            success: true,
            data: {
                future: Array.from(futureSet),
                spot: Array.from(spotSet),
            },
        };
    } catch (error: any) {
        throw createError({
            statusCode: 500,
            statusMessage: error.message || 'Failed to get binance user IDs',
        });
    }
});
