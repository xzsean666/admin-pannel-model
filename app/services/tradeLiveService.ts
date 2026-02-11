import { redisService } from './redisService';
import { MetricsHelper, type Trade, type AccountSnapshot } from '../helpers/metricsHelper';
import { RiskMetricsHelper } from '../helpers/riskMetricsHelper';

export interface PerformanceReport {
    strategy_key: string;
    total_trades: number;
    account_metrics: any;
    trade_metrics: any;
    risk_metrics?: any;
    period: { start: string; end: string };
}

export interface AllQuantStatsItem {
    strategy_id: string;
    user_id: string;
    strategy_key: string;
    report: PerformanceReport;
}

export class TradeLiveService {
    /**
     * Get all running strategies and their performance reports from Redis
     */
    public async getAllQuantStats(token_payload?: any): Promise<AllQuantStatsItem[]> {
        // 1. Get all running strategies by scanning Redis keys
        const pattern = 'trader-*:*:accounts:*';
        const keys = await redisService.getKeys(pattern);
        const strategiesMap: Record<string, any> = {};

        for (const key of keys) {
            const parts = key.split(':');
            if (parts.length >= 3) {
                const strategyKey = `${parts[0]}:${parts[1]}`;
                const strategyId = parts[0].replace('trader-', '');
                const userId = parts[1];

                if (strategyId && !strategiesMap[strategyKey]) {
                    strategiesMap[strategyKey] = {
                        strategy_id: strategyId,
                        user_id: userId,
                        strategy_key: strategyKey,
                    };
                }
            }
        }

        const runningStrategies = Object.values(strategiesMap);
        const results: AllQuantStatsItem[] = [];

        // 2. Fetch performance report for each strategy
        for (const strategy of runningStrategies) {
            try {
                const report = await this.getPerformanceReport(strategy.strategy_key);
                results.push({
                    strategy_id: strategy.strategy_id,
                    user_id: strategy.user_id,
                    strategy_key: strategy.strategy_key,
                    report
                });
            } catch (error) {
                console.error(`Failed to get report for ${strategy.strategy_key}:`, error);
            }
        }

        return results;
    }

    /**
     * Calculate performance report for a single strategy
     */
    private async getPerformanceReport(strategyKey: string): Promise<PerformanceReport> {
        const fullKey = redisService.normalizeStrategyKey(strategyKey);

        // 1. Fetch Account History
        const accountKeys = await redisService.getKeys(`${fullKey}:accounts:*`);
        const snapshots: AccountSnapshot[] = [];

        for (const ak of accountKeys) {
            const items = await redisService.getData(ak, false);
            if (Array.isArray(items)) {
                for (const msg of items) {
                    if (msg?.type === 'AccountState') {
                        const usdtBalance = msg.balances?.find((b: any) => b.currency === 'USDT')?.total || 0;
                        const ts = Number(msg.ts_event || msg.ts_init || 0) / 1000000; // ns to ms
                        if (usdtBalance > 0 && ts > 0) {
                            snapshots.push({ timestamp: ts, balance: Number(usdtBalance) });
                        }
                    }
                }
            }
        }
        snapshots.sort((a, b) => a.timestamp - b.timestamp);

        // 2. Fetch Trades (Fills)
        const positionKeys = await redisService.getKeys(`${fullKey}:positions:*`);
        const rawTrades: Trade[] = [];

        for (const pk of positionKeys) {
            const items = await redisService.getData(pk, false);
            if (Array.isArray(items)) {
                for (const msg of items) {
                    if (msg?.type === 'OrderFilled') {
                        rawTrades.push({
                            entry_price: Number(msg.last_px || 0),
                            exit_price: Number(msg.last_px || 0),
                            quantity: Number(msg.last_qty || 0),
                            pnl: Number(msg.realized_pnl || 0),
                            side: msg.order_side,
                            exit_time: Number(msg.ts_event || 0) / 1000000
                        });
                    }
                }
            }
        }

        // 3. Calculate Metrics
        const account_metrics = MetricsHelper.calculateAccountMetrics(snapshots);
        const trade_metrics = MetricsHelper.calculateTradeMetrics(rawTrades);

        // 4. Advanced Risk Metrics
        let risk_metrics = null;
        if (snapshots.length > 0) {
            risk_metrics = RiskMetricsHelper.calculateRiskMetrics(snapshots.map(s => ({
                timestamp: s.timestamp,
                equity: s.balance
            })));
        }

        return {
            strategy_key: strategyKey,
            total_trades: rawTrades.length,
            account_metrics,
            trade_metrics,
            risk_metrics,
            period: {
                start: (snapshots && snapshots.length > 0 && snapshots[0]) ? new Date(snapshots[0].timestamp).toISOString() : '',
                end: (snapshots && snapshots.length > 0 && snapshots[snapshots.length - 1]) ? new Date(snapshots[snapshots.length - 1].timestamp).toISOString() : ''
            }
        };
    }
}

export const tradeLiveService = new TradeLiveService();
