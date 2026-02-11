console.log('Script started');
import { binanceSnapshotService } from './app/services/binanceSnapshotService';
import { config } from './app/helpers/config';

async function test() {
    console.log('Testing Binance Snapshot Service...');
    console.log('Database URL:', config.database.url);

    try {
        const result = await binanceSnapshotService.snapshotAllAccounts();
        console.log('Snapshot Result:', JSON.stringify(result, null, 2));
        if (result.failed.length > 0) {
            console.log('Failed Accounts Details:');
            result.failed.forEach(f => console.log(`- ${f.user_id}: ${f.reason}`));
        }
    } catch (error: any) {
        console.error('Test Failed:', error.message);
        console.error(error.stack);
    }
}

test();
