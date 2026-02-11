export interface Trade {
    entry_price: number;
    exit_price: number;
    quantity: number;
    pnl: number;
    side: 'BUY' | 'SELL';
    entry_time?: number;
    exit_time?: number;
}

export interface AccountSnapshot {
    timestamp: number;
    balance: number;
}

export interface CalculatedMetrics {
    total_pnl: number;
    return_pct: number;
    sharpe?: number;
    max_drawdown_pct: number;
    win_rate: number;
    profit_factor: number;
    total_trades: number;
    avg_trade_pnl: number;
}

export class MetricsHelper {
    /**
     * Calculate account metrics from equity history
     */
    public static calculateAccountMetrics(snapshots: AccountSnapshot[], initialBalance: number = 0): any {
        if (!snapshots || snapshots.length === 0) return {};

        const balances = snapshots.map(s => s.balance);
        const latestBalance = balances[balances.length - 1];
        const firstBalance = balances[0];

        if (latestBalance === undefined || firstBalance === undefined) return {};

        const startBalance = initialBalance || firstBalance;

        const totalPnl = latestBalance - startBalance;
        const returnPct = startBalance !== 0 ? (totalPnl / startBalance) * 100 : 0;

        // Drawdown calculation
        let maxEquity = -Infinity;
        let maxDD = 0;

        for (const balance of balances) {
            if (balance > maxEquity) maxEquity = balance;
            const dd = maxEquity !== 0 ? (maxEquity - balance) / maxEquity : 0;
            if (dd > maxDD) maxDD = dd;
        }

        // Advanced Metrics: Sharpe, Sortino, Calmar
        let sharpe = 0;
        let sortino = 0;
        let volatility = 0;

        if (balances.length > 2) {
            const returns: number[] = [];
            const downsideReturns: number[] = [];

            for (let i = 1; i < balances.length; i++) {
                const prev = balances[i - 1];
                const curr = balances[i];
                if (prev !== undefined && curr !== undefined && prev > 0 && curr > 0) {
                    const ret = (curr - prev) / prev;
                    returns.push(ret);
                    if (ret < 0) downsideReturns.push(ret);
                }
            }

            if (returns.length > 0) {
                const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
                const variance = returns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / returns.length;
                volatility = Math.sqrt(variance);

                // Assuming 1-minute data points for annualization (placeholder factor)
                // Crypto: 365 days * 24h * 60m = 525,600 minutes
                const annualFactor = Math.sqrt(525600);

                if (volatility !== 0) {
                    sharpe = (mean / volatility) * annualFactor;
                }

                if (downsideReturns.length > 0) {
                    const downsideVar = downsideReturns.reduce((a, b) => a + Math.pow(b, 2), 0) / returns.length;
                    const downsideDev = Math.sqrt(downsideVar);
                    if (downsideDev !== 0) {
                        sortino = (mean / downsideDev) * annualFactor;
                    }
                }
            }
        }

        const calmar = maxDD !== 0 ? (returnPct / (maxDD * 100)) : 0;

        return {
            start_balance: startBalance,
            end_balance: latestBalance,
            total_pnl: totalPnl,
            total_return_pct: returnPct,
            annualized_return_pct: returnPct, // Simplified for now
            max_drawdown_pct: maxDD * 100,
            volatility: volatility,
            sharpe: sharpe,
            sortino: sortino,
            calmar: calmar
        };
    }

    /**
     * Calculate trade metrics
     */
    public static calculateTradeMetrics(trades: Trade[]): any {
        if (trades.length === 0) return {
            total_trades: 0,
            winning_trades: 0,
            losing_trades: 0,
            win_rate: 0,
            gross_profit: 0,
            gross_loss: 0,
            profit_factor: 0,
            avg_trade_pnl: 0,
            largest_win: 0,
            largest_loss: 0,
            avg_win: 0,
            avg_loss: 0
        };

        let wins = 0;
        let losses = 0;
        let grossProfit = 0;
        let grossLoss = 0;
        let totalPnl = 0;
        let largestWin = 0;
        let largestLoss = 0;

        for (const trade of trades) {
            const pnl = trade.pnl;
            totalPnl += pnl;

            if (pnl > 0) {
                wins++;
                grossProfit += pnl;
                if (pnl > largestWin) largestWin = pnl;
            } else if (pnl < 0) {
                losses++;
                grossLoss += Math.abs(pnl);
                if (pnl < largestLoss) largestLoss = pnl;
            }
        }

        const profitFactor = grossLoss !== 0 ? grossProfit / grossLoss : (grossProfit > 0 ? Infinity : 0);
        const winRate = (wins / trades.length);

        return {
            total_trades: trades.length,
            winning_trades: wins,
            losing_trades: losses,
            win_rate: winRate,
            gross_profit: grossProfit,
            gross_loss: grossLoss,
            profit_factor: profitFactor,
            avg_trade_pnl: totalPnl / trades.length,
            largest_win: largestWin,
            largest_loss: largestLoss,
            avg_win: wins > 0 ? grossProfit / wins : 0,
            avg_loss: losses > 0 ? grossLoss / losses : 0
        };
    }
}
