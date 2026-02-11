import { backtestHubService } from '../../services/backtestHubService';
import { config } from '../../helpers/config';

export default defineNitroPlugin((nitroApp) => {
    const INTERVAL_MS = config.BACKTEST_HUB.SYNC_INTERVAL_SECONDS * 1000;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;

    console.log(`[BacktestReportPlugin] Initializing backtest report collection task (${config.BACKTEST_HUB.SYNC_INTERVAL_SECONDS}s interval, ${config.BACKTEST_HUB.LOOKBACK_DAYS}d lookback)`);

    const runCollection = async () => {
        if (stopped) return;

        try {
            const result = await backtestHubService.collectReports();
            console.log(
                `[BacktestReport] Collection completed: total=${result.total_ids}, new=${result.new_ids}, saved=${result.saved}, errors=${result.errors}`
            );
        } catch (error) {
            console.error('[BacktestReport] Collection failed:', error);
        }

        // 等待上一次任务执行完毕后再调度下一次
        if (!stopped) {
            timer = setTimeout(runCollection, INTERVAL_MS);
        }
    };

    // Run once on startup
    runCollection();

    // Cleanup on close
    nitroApp.hooks.hook('close', () => {
        stopped = true;
        if (timer) {
            clearTimeout(timer);
            timer = null;
        }
        console.log('[BacktestReportPlugin] Stopped backtest report collection task');
    });
});
