export interface BinanceAccountConfig {
    USER_ID: string;
    API_KEY: string;
    SECRET: string;
    account_type: 'FUTURE' | 'SPOT';
    is_testnet: boolean;
}

export type AccountMap = Record<string, BinanceAccountConfig>;

import dotenv from 'dotenv';

export function loadBinanceAccounts(): AccountMap {
    try {
        dotenv.config();
    } catch (e) {
        // Dotenv might fail in some environments, ignore
    }

    const accounts: AccountMap = {};
    const env = process.env;
    const keys = Object.keys(env);

    const binanceKeys = keys.filter(k => k.includes('BINANCE'));

    // First pass
    for (const key of binanceKeys) {
        const parts = key.split('__');
        if (parts.length >= 3) {
            const userId = parts[0];
            const typeInfo = parts.slice(1, -1).join('__').toUpperCase();

            if (!userId || !typeInfo) continue;

            const isFuture = typeInfo.includes('FUTURE');
            const isSpot = typeInfo.includes('SPOT');

            if (!accounts[userId]) {
                accounts[userId] = {
                    USER_ID: userId,
                    API_KEY: '',
                    SECRET: '',
                    account_type: isFuture ? 'FUTURE' : (isSpot ? 'SPOT' : 'FUTURE'),
                    is_testnet: userId.toUpperCase().endsWith('_TEST'),
                };
            } else if (isFuture) {
                accounts[userId].account_type = 'FUTURE';
            }
        }
    }

    // Second pass
    for (const key of binanceKeys) {
        const parts = key.split('__');
        if (parts.length >= 3) {
            const userId = parts[0];
            const typeInfo = parts.slice(1, -1).join('__').toUpperCase();
            const keyType = parts[parts.length - 1];

            if (!userId || !typeInfo || !keyType || !accounts[userId]) continue;

            const acc = accounts[userId]!; // Use non-null assertion since we checked accounts[userId]
            const value = env[key] || '';
            const isFuture = typeInfo.includes('FUTURE');
            const isSpot = typeInfo.includes('SPOT');

            if ((acc.account_type === 'FUTURE' && isFuture) || (acc.account_type === 'SPOT' && isSpot)) {
                if (keyType === 'API_KEY') acc.API_KEY = value;
                else if (keyType.includes('SECRET')) acc.SECRET = value;
            } else if (!acc.API_KEY && keyType === 'API_KEY') {
                acc.API_KEY = value;
            } else if (!acc.SECRET && keyType.includes('SECRET')) {
                acc.SECRET = value;
            }
        }
    }

    return accounts;
}
