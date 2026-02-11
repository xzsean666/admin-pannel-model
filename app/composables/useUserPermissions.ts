import { computed } from 'vue';

export interface UserPrivileges {
    backtest: string[];
    futureAccounts: string[];
    spotAccounts: string[];
    networks: string[];
}

export const useUserPermissions = () => {
    const accessToken = useCookie('accessToken');

    const decodedToken = computed(() => {
        if (!accessToken.value) return null;
        try {
            const parts = accessToken.value.split('.');
            if (parts.length < 2) return null;
            const base64Url = parts[1];
            if (!base64Url) return null;
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(
                atob(base64)
                    .split('')
                    .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                    .join('')
            );
            return JSON.parse(jsonPayload);
        } catch (e) {
            console.error('Failed to decode JWT token', e);
            return null;
        }
    });

    const isAdmin = computed(() => decodedToken.value?.isAdmin || false);
    const privileges = computed<UserPrivileges>(() => {
        const p = decodedToken.value?.privileges || {};
        return {
            backtest: p.backtest || [],
            futureAccounts: p.futureAccounts || [],
            spotAccounts: p.spotAccounts || [],
            networks: p.networks || [],
        };
    });
    const username = computed(() => decodedToken.value?.username || '');

    const hasStrategiesAccess = () => {
        return isAdmin.value || (privileges.value.networks && privileges.value.networks.length > 0);
    };

    const hasAccountsAccess = () => {
        return isAdmin.value ||
            (privileges.value.futureAccounts && privileges.value.futureAccounts.length > 0) ||
            (privileges.value.spotAccounts && privileges.value.spotAccounts.length > 0);
    };

    const hasAccessControlAccess = () => {
        return isAdmin.value;
    };

    const hasBacktestAccess = () => {
        return isAdmin.value || (privileges.value.backtest && privileges.value.backtest.length > 0);
    };

    const hasPositionsAccess = () => {
        return isAdmin.value ||
            (privileges.value.futureAccounts && privileges.value.futureAccounts.length > 0) ||
            (privileges.value.spotAccounts && privileges.value.spotAccounts.length > 0);
    };

    const hasRiskStatusAccess = () => {
        return isAdmin.value ||
            (privileges.value.futureAccounts && privileges.value.futureAccounts.length > 0) ||
            (privileges.value.networks && privileges.value.networks.length > 0);
    };

    const hasQuantScriptsAccess = () => {
        // Only admin can access quant scripts
        return isAdmin.value;
    };

    return {
        isAdmin,
        privileges,
        username,
        hasStrategiesAccess,
        hasAccountsAccess,
        hasAccessControlAccess,
        hasBacktestAccess,
        hasPositionsAccess,
        hasRiskStatusAccess,
        hasQuantScriptsAccess,
    };
};
