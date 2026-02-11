import { BinanceAPIHelper } from '../helpers/web3/binance/BinanceAPIHelper';
import { loadBinanceAccounts } from '../helpers/binanceConfig';
import type { AccountMap } from '../helpers/binanceConfig';

export class BinanceService {
    private static instance: BinanceService;
    private helpers: Record<string, BinanceAPIHelper> = {};
    private accounts: AccountMap = {};

    private constructor() {
        this.init();
    }

    public static getInstance(): BinanceService {
        if (!BinanceService.instance) {
            BinanceService.instance = new BinanceService();
        }
        return BinanceService.instance;
    }

    private init() {
        this.accounts = loadBinanceAccounts();
        for (const userId in this.accounts) {
            const config = this.accounts[userId];
            if (config) {
                this.helpers[userId] = new BinanceAPIHelper({
                    apiKey: config.API_KEY,
                    apiSecret: config.SECRET,
                    isTestnet: config.is_testnet,
                });
            }
        }
    }

    async getAllFuturesAccounts() {
        if (Object.keys(this.helpers).length === 0) {
            this.init();
        }

        const results = [];
        const failedAccounts = [];

        for (const userId in this.helpers) {
            const config = this.accounts[userId];

            if (!config || config.account_type !== 'FUTURE') {
                continue;
            }

            try {
                const helper = this.helpers[userId];
                if (!helper) continue;
                const accountInfo = await helper.getFuturesAccountInfo();
                const positions = await helper.getFormattedFuturesPositions();

                results.push({
                    user_id: userId,
                    account_name: userId,
                    account_type: 'FUTURE',
                    is_testnet: config.is_testnet,
                    ...accountInfo,
                    positions: positions,
                });
            } catch (error: any) {
                console.error(`Failed to fetch futures data for ${userId}:`, error.message);
                failedAccounts.push({
                    user_id: userId,
                    error: error.message,
                });
            }
        }

        return {
            accounts: results,
            total_count: results.length,
            failed_accounts: failedAccounts,
        };
    }

    async getAccountOrders(userId: string, symbol?: string) {
        const helper = this.helpers[userId];
        if (!helper) throw new Error(`Account ${userId} not found`);

        const config = this.accounts[userId];
        if (!config) throw new Error(`Config for ${userId} not found`);

        if (config.account_type === 'FUTURE') {
            return helper.getAllFuturesTradingHistory({ limit: 100 });
        } else {
            return helper.getAllSpotTradingHistory(symbol ? [symbol] : [], { limit: 100 });
        }
    }


}

export const binanceService = BinanceService.getInstance();
