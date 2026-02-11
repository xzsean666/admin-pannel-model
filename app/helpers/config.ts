import { config as dotenvConfig } from 'dotenv';
dotenvConfig();

export interface AlertRuleConfig {
    minLevel: number;
    maxLevel?: number;
    repeatCount: number;
    repeatIntervalSeconds: number;
}

const defaultAlertRules: AlertRuleConfig[] = [
    {
        minLevel: 60,
        maxLevel: 80,
        repeatCount: 1,
        repeatIntervalSeconds: 60,
    },
    {
        minLevel: 80,
        repeatCount: 10,
        repeatIntervalSeconds: 6,
    },
];

export interface QuantNetworkConfig {
    id: string;
    name: string;
    apiUrl: string;
    apiPrefix: string;
    redisUrl: string;
}

const extractQuantNetworks = (): QuantNetworkConfig[] => {
    const networks: Record<string, Partial<QuantNetworkConfig>> = {};

    Object.keys(process.env).forEach((key) => {
        if (key.startsWith('NET_WORK__')) {
            const parts = key.split('__');
            if (parts.length === 3) {
                const networkId = parts[1];
                const type = parts[2];

                if (networkId && type) {
                    if (!networks[networkId]) {
                        networks[networkId] = {
                            id: networkId.toLowerCase().replace(/_/g, '-'),
                            name: networkId
                                .split('_')
                                .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                                .join(' '),
                            apiPrefix: '/v1',
                        };
                    }

                    if (type === 'API') {
                        networks[networkId].apiUrl = process.env[key];
                    } else if (type === 'REDIS_URL') {
                        networks[networkId].redisUrl = process.env[key];
                    }
                }
            }
        }
    });

    const result = Object.values(networks).filter((n) => n.apiUrl && n.redisUrl) as QuantNetworkConfig[];

    // If no networks found in env, provide a fallback
    if (result.length === 0) {
        return [
            {
                id: 'local',
                name: 'Local Network',
                apiUrl: process.env.QUANT_SCRIPT_API_URL || 'http://localhost:10011',
                apiPrefix: '/v1',
                redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
            },
        ];
    }

    return result;
};

const commonConfig = {
    database: {
        prefix: process.env.DATABASE_PREFIX || '',
        url: process.env.DATABASE_URL,
    },
    auth: {
        ADMIN_AUTH_CODE: process.env.ADMIN_AUTH_CODE,
        JWT_SECRET: process.env.JWT_SECRET || 'default_secret_key_change_me',
        JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || 60 * 60 * 24, // 24 hours
    },
    server: {
        port: process.env.PORT || 3000,
    },
    ALERT_CONFIG: {
        SLACK_WEBHOOK_URL: process.env.SLACK_WEBHOOK_URL,
        DING_WEBHOOK_URL: process.env.DING_WEBHOOK_URL,
        DING_WEBHOOK_SECRET: process.env.DING_WEBHOOK_SECRET,
        FEISHU_WEBHOOK_URL: process.env.FEISHU_WEBHOOK_URL,
        FEISHU_WEBHOOK_SECRET: process.env.FEISHU_WEBHOOK_SECRET,
        HOST_NAME: process.env.HOST_NAME,
        rules: defaultAlertRules,
    },
    QUANT_SCRIPT_API_URL: process.env.QUANT_SCRIPT_API_URL,
    TRADE_LIVE_MONITOR_API_URL: process.env.TRADE_LIVE_MONITOR_API_URL,
    BACKTEST_HUB: {
        API_URL: process.env.BACKTEST_HUB_API,
        SYNC_INTERVAL_SECONDS: Number(process.env.BACKTEST_HUB_SYNC_INTERVAL_SECONDS) || 60,
        LOOKBACK_DAYS: Number(process.env.BACKTEST_HUB_LOOKBACK_DAYS) || 7,
    },
    REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',
    QUANT_NETWORKS: extractQuantNetworks(),
};

const devConfig = {
    ...commonConfig,
    // Add dev-specific overrides here if needed
};

const prodConfig = {
    ...commonConfig,
    // Add prod-specific overrides here if needed
};

const env = (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'dev') ? 'development' : 'production';
export const config = env === 'production' ? prodConfig : devConfig;

// Validate required configs
const requiredConfigChecks = [
    { value: config.database.url, key: 'DATABASE_URL' },
    { value: config.auth.JWT_SECRET, key: 'JWT_SECRET' },
    { value: config.auth.ADMIN_AUTH_CODE, key: 'ADMIN_AUTH_CODE' },
];

const missingKeys = requiredConfigChecks.filter((item) => !item.value).map((item) => item.key);

if (missingKeys.length > 0) {
    const errorMessage = `[Config Error] The following environment variables are missing or empty: ${missingKeys.join(
        ', '
    )}. The application cannot start without them.`;
    console.error(errorMessage);
    throw new Error(errorMessage);
}
