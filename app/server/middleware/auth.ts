import { JWTHelper } from '@helpers/encodeUtils/jwtHelper';
import { config } from '@helpers/config';

const jwtHelper = new JWTHelper(config.auth.JWT_SECRET);

// Routes that don't require JWT authentication
const publicApiPrefixes = [
    '/api/auth/',   // Login/register use their own auth
    '/api/admin/',  // Admin routes use x-admin-secret
];

export default defineEventHandler((event) => {
    const path = getRequestURL(event).pathname;

    // Only protect /api/ routes
    if (!path.startsWith('/api/')) {
        return;
    }

    // Skip public API routes
    if (publicApiPrefixes.some((prefix) => path.startsWith(prefix))) {
        return;
    }

    const token = getCookie(event, 'accessToken');
    if (!token) {
        throw createError({
            statusCode: 401,
            statusMessage: 'Unauthorized: No access token',
        });
    }

    try {
        const payload = jwtHelper.verifyToken(token);
        (event.context as any).user = payload;
    } catch {
        throw createError({
            statusCode: 401,
            statusMessage: 'Unauthorized: Invalid or expired token',
        });
    }
});
