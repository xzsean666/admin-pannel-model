export interface EquityPoint {
    timestamp: number;
    equity: number;
}

export interface ReturnPoint {
    timestamp: number;
    return: number;
}

export interface RiskMetricsResult {
    drawdown: {
        max_drawdown: number;
        max_drawdown_duration_ms: number;
        drawdown_frequency: number;
        rolling_drawdown: { timestamp: number; drawdown: number }[];
        current_drawdown?: { timestamp: number; drawdown: number };
    };
    volatility: {
        realized_vol_5m: { timestamp: number; vol: number }[];
        daily_vol: { timestamp: number; vol: number }[];
        vol_explosion: number | null;
    };
    tail_risk: {
        tail_event_frequency: number | null;
        tail_skew: number | null;
        var_95: number | null;
        var_99: number | null;
        cvar_95: number | null;
        large_loss_probability: number | null;
    };
}

export class RiskMetricsHelper {
    public static calculateRiskMetrics(points: EquityPoint[]): RiskMetricsResult {
        const drawdown = this.calculateDrawdown(points);
        const returns = this.calculateReturns(points);
        const volatility = this.calculateVolatility(returns);
        const tail_risk = this.calculateTailRisk(returns);

        return {
            drawdown,
            volatility,
            tail_risk,
        };
    }

    private static calculateDrawdown(points: EquityPoint[]) {
        let maxEquity = -Infinity;
        let maxDD = 0;
        let maxDurationMs = 0;
        let peakTs = 0;
        let drawdownFrequency = 0;
        const threshold = -0.05;
        let inDrawdown = false;
        let eventMinDD = 0;
        const rollingDrawdown: { timestamp: number; drawdown: number }[] = [];

        for (const point of points) {
            const equity = point.equity;
            const ts = point.timestamp;

            if (equity >= maxEquity) {
                if (inDrawdown && eventMinDD <= threshold) {
                    drawdownFrequency++;
                }
                maxEquity = equity;
                peakTs = ts;
                inDrawdown = false;
                eventMinDD = 0;
                rollingDrawdown.push({ timestamp: ts, drawdown: 0 });
            } else {
                const dd = (equity - maxEquity) / maxEquity;
                eventMinDD = Math.min(eventMinDD, dd);
                inDrawdown = true;
                maxDD = Math.min(maxDD, dd);
                maxDurationMs = Math.max(maxDurationMs, ts - peakTs);
                rollingDrawdown.push({ timestamp: ts, drawdown: dd });
            }
        }

        if (inDrawdown && eventMinDD <= threshold) {
            drawdownFrequency++;
        }

        return {
            max_drawdown: Math.abs(maxDD),
            max_drawdown_duration_ms: maxDurationMs,
            drawdown_frequency: drawdownFrequency,
            rolling_drawdown: rollingDrawdown,
            current_drawdown: rollingDrawdown.length > 0 ? rollingDrawdown[rollingDrawdown.length - 1] : undefined,
        };
    }

    private static calculateReturns(points: EquityPoint[]): ReturnPoint[] {
        const returns: ReturnPoint[] = [];
        for (let i = 1; i < points.length; i++) {
            const p1 = points[i - 1];
            const p2 = points[i];
            if (p1 && p2 && p1.equity > 0) {
                returns.push({
                    timestamp: p2.timestamp,
                    return: (p2.equity - p1.equity) / p1.equity,
                });
            }
        }
        return returns;
    }

    private static calculateVolatility(returns: ReturnPoint[]) {
        // Simplified: Group returns by 5m and 1d and calculate std
        // Since we don't have polars, we'll do basic grouping

        const groupBy = (ms: number) => {
            const groups: Record<number, number[]> = {};
            for (const r of returns) {
                const bucket = Math.floor(r.timestamp / ms) * ms;
                if (!groups[bucket]) groups[bucket] = [];
                groups[bucket].push(r.return);
            }
            return Object.entries(groups).map(([ts, vals]) => ({
                timestamp: parseInt(ts),
                vol: this.std(vals),
            })).sort((a, b) => a.timestamp - b.timestamp);
        };

        const realized_vol_5m = groupBy(5 * 60 * 1000);
        const daily_vol = groupBy(24 * 60 * 60 * 1000);

        const last5m = realized_vol_5m.length > 0 ? realized_vol_5m[realized_vol_5m.length - 1].vol : null;
        const lastDaily = daily_vol.length > 0 ? daily_vol[daily_vol.length - 1].vol : null;
        const vol_explosion = (last5m !== null && lastDaily !== null && lastDaily !== 0) ? last5m / lastDaily : null;

        return {
            realized_vol_5m,
            daily_vol,
            vol_explosion,
        };
    }

    private static calculateTailRisk(returns: ReturnPoint[]) {
        if (returns.length === 0) {
            return {
                tail_event_frequency: null,
                tail_skew: null,
                var_95: null,
                var_99: null,
                cvar_95: null,
                large_loss_probability: null,
            };
        }

        const vals = returns.map(r => r.return).sort((a, b) => a - b);
        const var_95 = this.quantile(vals, 0.05);
        const var_99 = this.quantile(vals, 0.01);

        const tail_returns = vals.filter(v => v <= var_95);
        const cvar_95 = tail_returns.length > 0 ? this.mean(tail_returns) : null;

        const large_losses = vals.filter(v => v <= -0.05);

        return {
            tail_event_frequency: vals.filter(v => v <= var_95).length / vals.length,
            tail_skew: this.skew(vals),
            var_95,
            var_99,
            cvar_95,
            large_loss_probability: large_losses.length / vals.length,
        };
    }

    private static mean(vals: number[]): number {
        return vals.reduce((a, b) => a + b, 0) / vals.length;
    }

    private static std(vals: number[]): number {
        if (vals.length < 2) return 0;
        const m = this.mean(vals);
        return Math.sqrt(vals.reduce((a, b) => a + Math.pow(b - m, 2), 0) / (vals.length - 1));
    }

    private static quantile(vals: number[], q: number): number {
        const n = vals.length;
        if (n === 0) return 0;
        const pos = (n - 1) * q;
        const base = Math.floor(pos);
        const rest = pos - base;
        const v1 = vals[base];
        const v2 = vals[base + 1];
        if (v2 !== undefined && v1 !== undefined) {
            return v1 + rest * (v2 - v1);
        } else {
            return v1 ?? 0;
        }
    }

    private static skew(vals: number[]): number {
        if (vals.length < 3) return 0;
        const m = this.mean(vals);
        const s = this.std(vals);
        if (s === 0) return 0;
        const n = vals.length;
        const sum3 = vals.reduce((a, b) => a + Math.pow(b - m, 3), 0);
        return (n / ((n - 1) * (n - 2))) * (sum3 / Math.pow(s, 3));
    }
}
