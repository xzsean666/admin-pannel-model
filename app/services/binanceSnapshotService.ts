import { binanceService } from './binanceService';
import { PGDBService } from '../helpers/dbUtils/dbService';
import { config } from '../helpers/config';

export class BinanceSnapshotService {
    private static instance: BinanceSnapshotService;
    private pgDbService: PGDBService;

    private constructor() {
        if (!config.database.url) {
            throw new Error('DATABASE_URL is not configured');
        }
        this.pgDbService = PGDBService.getInstance(config.database.url, config.database.prefix);
    }

    public static getInstance(): BinanceSnapshotService {
        if (!BinanceSnapshotService.instance) {
            BinanceSnapshotService.instance = new BinanceSnapshotService();
        }
        return BinanceSnapshotService.instance;
    }

    private getBinanceSnapshotKV(userId: string) {
        // PostgreSQL normalizes unquoted identifiers to lowercase
        const tableName = `${userId}_binance_snapshot`.toLowerCase();
        return this.pgDbService.getDBInstance(tableName);
    }

    private toNum(value: any): number {
        const n = parseFloat(String(value || '0'));
        return isNaN(n) ? 0 : n;
    }

    private cleanSummary(account: any) {
        return {
            account_type: account.accountType,
            can_trade: account.canTrade || false,
            can_deposit: account.canDeposit || false,
            can_withdraw: account.canWithdraw || false,
            total_wallet_balance: this.toNum(account.totalWalletBalance),
            available_balance: this.toNum(account.availableBalance),
            total_margin_balance: this.toNum(account.totalMarginBalance),
            total_unrealized_profit: this.toNum(account.totalUnrealizedProfit),
            total_initial_margin: this.toNum(account.totalInitialMargin),
            total_maint_margin: this.toNum(account.totalMaintMargin),
            total_position_initial_margin: this.toNum(account.totalPositionInitialMargin),
            total_open_order_initial_margin: this.toNum(account.totalOpenOrderInitialMargin),
            total_cross_wallet_balance: this.toNum(account.totalCrossWalletBalance),
            total_cross_un_pnl: this.toNum(account.totalCrossUnPnl),
            max_withdraw_amount: this.toNum(account.maxWithdrawAmount),
            fee_tier: account.feeTier,
            update_time: account.updateTime || 0,
        };
    }

    private cleanAssets(assets: any[], includeZero: boolean) {
        const cleaned = [];
        for (const asset of assets) {
            const walletBalance = this.toNum(asset.walletBalance);
            const unrealizedProfit = this.toNum(asset.unrealizedProfit);

            if (!includeZero && walletBalance === 0 && unrealizedProfit === 0) {
                continue;
            }

            cleaned.push({
                asset: asset.asset,
                wallet_balance: walletBalance,
                unrealized_profit: unrealizedProfit,
                margin_balance: this.toNum(asset.marginBalance),
                maint_margin: this.toNum(asset.maintMargin),
                max_withdraw_amount: this.toNum(asset.maxWithdrawAmount),
                available_balance: this.toNum(asset.availableBalance),
                cross_wallet_balance: this.toNum(asset.crossWalletBalance),
                cross_un_pnl: this.toNum(asset.crossUnPnl),
                margin_available: asset.marginAvailable,
                update_time: asset.updateTime || 0,
            });
        }
        return cleaned;
    }

    private cleanPositions(positions: any[], includeZero: boolean) {
        const cleaned = [];
        for (const position of positions) {
            const positionAmt = this.toNum(position.positionAmt);
            const notional = this.toNum(position.notional);

            if (!includeZero && positionAmt === 0 && notional === 0) {
                continue;
            }

            cleaned.push({
                symbol: position.symbol,
                position_side: position.positionSide || 'BOTH',
                position_amt: positionAmt,
                entry_price: this.toNum(position.entryPrice),
                mark_price: this.toNum(position.markPrice),
                break_even_price: this.toNum(position.breakEvenPrice),
                unrealized_profit: this.toNum(position.unrealizedProfit),
                leverage: this.toNum(position.leverage),
                margin_type: position.marginType,
                isolated: position.isolated || false,
                isolated_margin: this.toNum(position.isolatedMargin || position.isolatedWallet),
                initial_margin: this.toNum(position.initialMargin),
                maint_margin: this.toNum(position.maintMargin),
                position_initial_margin: this.toNum(position.positionInitialMargin),
                open_order_initial_margin: this.toNum(position.openOrderInitialMargin),
                notional: notional,
                update_time: position.updateTime || 0,
            });
        }
        return cleaned;
    }

    public async snapshotAllAccounts(includeZero: boolean = false) {
        const snapshotTime = Date.now();
        console.log(`[BinanceSnapshot] Starting snapshot at ${new Date(snapshotTime).toISOString()}`);

        const overview = await binanceService.getAllFuturesAccounts();
        console.log(`[BinanceSnapshot] Fetched ${overview.total_count} accounts from BinanceService`);

        const failed_accounts: { user_id: string, reason: string }[] = [];
        let saved_count = 0;

        // Process accounts in parallel
        const promises = overview.accounts.map(async (account) => {
            const userId = account.user_id;
            console.log(`[BinanceSnapshot] Processing account for user: ${userId}`);

            if (!userId) {
                failed_accounts.push({ user_id: 'unknown', reason: 'Missing user_id' });
                return;
            }

            try {

                const summary = this.cleanSummary(account);
                // @ts-ignore
                summary.timestamp = snapshotTime;

                const cleanSnapshot = {
                    summary: summary,
                    assets: this.cleanAssets(account.assets || [], includeZero),
                    positions: this.cleanPositions(account.positions || [], includeZero),
                };

                const kv = this.getBinanceSnapshotKV(userId);
                await kv.put(String(snapshotTime), cleanSnapshot);
                saved_count++;
            } catch (error: any) {
                console.error(`[BinanceSnapshot] Failed to save snapshot for ${userId}:`, error);
                failed_accounts.push({ user_id: userId, reason: error.message || String(error) });
            }
        });

        await Promise.all(promises);

        return {
            snapshot_time: snapshotTime,
            saved_count,
            failed: failed_accounts,
            total_accounts: overview.accounts.length,
        };
    }

    public async getAllSnapshotsSummaryForUser(userId: string) {
        const kv = this.getBinanceSnapshotKV(userId);
        const allItems = await kv.getAll();
        const summaries = [];

        for (const timestamp in allItems) {
            const item = allItems[timestamp];
            if (item && item.summary) {
                const summary = { ...item.summary };
                // Remove unwanted fields to keep it light
                delete summary.fee_tier;
                delete summary.can_deposit;
                delete summary.can_withdraw;
                delete summary.can_trade;
                delete summary.update_time;
                delete summary.account_type;

                summaries.push(summary);
            }
        }

        // Sort by timestamp
        return summaries.sort((a: any, b: any) => (a.timestamp || 0) - (b.timestamp || 0));
    }
}

export const binanceSnapshotService = BinanceSnapshotService.getInstance();
