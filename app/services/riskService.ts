import { binanceSnapshotService } from './binanceSnapshotService';
import { RiskMetricsHelper } from '../helpers/riskMetricsHelper';
import { MetricsHelper } from '../helpers/metricsHelper';
import { tradeLiveService } from './tradeLiveService';

export class RiskService {
    private static instance: RiskService;

    public static getInstance(): RiskService {
        if (!RiskService.instance) {
            RiskService.instance = new RiskService();
        }
        return RiskService.instance;
    }

    /**
     * Get Binance account risk statistics
     */
    public async getBinanceAccountStats(userId: string) {
        const snapshots = await binanceSnapshotService.getAllSnapshotsSummaryForUser(userId);

        if (!snapshots || snapshots.length === 0) {
            return {
                margin_safety: {},
                risk_exposure: {},
                drawdown: {},
                volatility: {},
                tail_risk: {},
                data_points: 0,
            };
        }

        // Prepare data for RiskMetricsHelper
        const equityPoints = snapshots.map((s: any) => ({
            timestamp: s.timestamp,
            equity: parseFloat(s.total_margin_balance || '0'),
        })).filter(p => !isNaN(p.equity) && p.equity > 0);

        const riskMetrics = RiskMetricsHelper.calculateRiskMetrics(equityPoints);

        // Calculate Latest Margin Safety
        const latest = snapshots[snapshots.length - 1];
        const margin_safety = {
            latest: {
                margin_utilization: this.safeRatio(latest.total_initial_margin, latest.total_margin_balance),
                maint_ratio: this.safeRatio(latest.total_maint_margin, latest.total_margin_balance),
                position_im_ratio: this.safeRatio(latest.total_position_initial_margin, latest.total_margin_balance),
                order_im_ratio: this.safeRatio(latest.total_open_order_initial_margin, latest.total_margin_balance),
                upl_ratio: this.safeRatio(latest.total_unrealized_profit, latest.total_margin_balance),
            }
        };

        // Risk Exposure
        const risk_exposure = {
            total_initial_margin_curve: snapshots.map((s: any) => ({ timestamp: s.timestamp, im: s.total_initial_margin })),
            total_maint_margin_curve: snapshots.map((s: any) => ({ timestamp: s.timestamp, mm: s.total_maint_margin })),
            unrealized_pnl_curve: snapshots.map((s: any) => ({ timestamp: s.timestamp, upl: s.total_unrealized_profit })),
            return_on_margin_curve: snapshots.map((s: any) => ({
                timestamp: s.timestamp,
                return_on_margin: this.safeRatio(s.total_unrealized_profit, s.total_initial_margin)
            })),
        };

        return {
            margin_safety,
            risk_exposure,
            drawdown: riskMetrics.drawdown,
            volatility: riskMetrics.volatility,
            tail_risk: riskMetrics.tail_risk,
            data_points: snapshots.length,
        };
    }

    /**
     * Get all quant strategy statistics
     */
    public async getAllQuantStats() {
        return await tradeLiveService.getAllQuantStats();
    }

    private safeRatio(num: any, den: any): number | null {
        const n = parseFloat(String(num || '0'));
        const d = parseFloat(String(den || '0'));
        if (d === 0 || isNaN(n) || isNaN(d)) return null;
        return n / d;
    }
}

export const riskService = RiskService.getInstance();
