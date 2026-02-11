import { quantScriptService } from '@services/quantScriptService';
import { randomUUID } from 'crypto';

export default defineEventHandler(async (event) => {
    const user = (event.context as any).user;

    if (!user) {
        throw createError({
            statusCode: 401,
            statusMessage: 'Unauthorized',
        });
    }

    // Only admin can run strategies
    if (!user.isAdmin) {
        throw createError({
            statusCode: 403,
            statusMessage: 'Forbidden: Admin access required',
        });
    }

    const formData = await readMultipartFormData(event);
    if (!formData) {
        throw createError({
            statusCode: 400,
            statusMessage: 'No multipart data provided',
        });
    }

    let networkId = '';
    let runerFile: any = null;
    let strategiesFile: any = null;

    for (const part of formData) {
        if (part.name === 'networkId') {
            networkId = part.data.toString();
        } else if (part.name === 'runer') {
            runerFile = part;
        } else if (part.name === 'strategies') {
            strategiesFile = part;
        }
    }

    if (!networkId || !runerFile || !strategiesFile) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Missing networkId, runer or strategies file',
        });
    }

    const username = user.username;

    try {
        const result = await quantScriptService.proxyMultipart(
            networkId,
            username,
            '/scripts/run_strategy',
            [
                {
                    name: 'runer',
                    data: runerFile.data,
                    filename: runerFile.filename,
                    type: runerFile.type
                },
                {
                    name: 'strategies',
                    data: strategiesFile.data,
                    filename: strategiesFile.filename,
                    type: strategiesFile.type
                }
            ]
        );
        return {
            success: true,
            data: result,
        };
    } catch (error: any) {
        throw createError({
            statusCode: 500,
            statusMessage: error.message || 'Proxy run_strategy failed',
        });
    }
});
