import { useUserPermissions } from '~/composables/useUserPermissions';

export default defineNuxtRouteMiddleware((to, from) => {
    const accessToken = useCookie('accessToken');

    // Define public routes that don't require authentication
    const publicRoutes = [
        '/auth/login',
        '/auth/register',
        // Add other public routes here if needed
    ];

    // Check if the current route is public
    const isPublicRoute = publicRoutes.some(route => to.path.startsWith(route));

    // If the user is not authenticated and trying to access a protected route
    if (!accessToken.value && !isPublicRoute) {
        return navigateTo('/auth/login');
    }

    // Optional: Redirect to dashboard if authenticated and trying to access login/register
    if (accessToken.value && isPublicRoute) {
        return navigateTo('/BinanceAccounts');
    }

    // Permission-based route protection
    if (accessToken.value && !isPublicRoute) {
        const {
            isAdmin,
            hasAccountsAccess,
            hasQuantScriptsAccess,
            hasStrategiesAccess,
            hasRiskStatusAccess,
            hasAccessControlAccess,
            hasBacktestAccess,
        } = useUserPermissions();

        // Admin has access to everything
        if (isAdmin.value) return;

        // Route-to-permission mapping
        const routePermissions: Record<string, () => boolean> = {
            '/BinanceAccounts': hasAccountsAccess,
            '/QuantTradeScripts': hasQuantScriptsAccess,
            '/FuturesStrategies': hasStrategiesAccess,
            '/RiskStatus': hasRiskStatusAccess,
            '/admin': hasAccessControlAccess,
            '/backtest-report': hasBacktestAccess,
        };

        for (const [route, checkFn] of Object.entries(routePermissions)) {
            if (to.path.startsWith(route) && !checkFn()) {
                return navigateTo('/no-access');
            }
        }
    }
});
