import { binanceSnapshotService } from '../../services/binanceSnapshotService';

export default defineNitroPlugin((nitroApp) => {
    // 5 minutes interval (300 seconds)
    const INTERVAL_MS = 300 * 1000;

    console.log('[BinanceSnapshotPlugin] Initializing snapshot task (5 min interval)');

    const runSnapshot = async () => {
        try {
            const result = await binanceSnapshotService.snapshotAllAccounts();
            console.log(`[BinanceSnapshot] Scheduled snapshot completed. Saved: ${result.saved_count}, Failed: ${result.failed.length}`);
        } catch (error) {
            console.error('[BinanceSnapshot] Scheduled snapshot failed:', error);
        }
    };

    // Run once on startup
    runSnapshot();

    // Start interval
    const timer = setInterval(runSnapshot, INTERVAL_MS);

    // Cleanup on close if Nitro supports it (Nitro plugins don't have a standard cleanup hook in all environments, but we can store it)
    nitroApp.hooks.hook('close', () => {
        clearInterval(timer);
        console.log('[BinanceSnapshotPlugin] Stopped snapshot task');
    });
});
