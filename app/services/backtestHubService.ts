import { PGDBService, db_tables } from '../helpers/dbUtils/dbService';
import { config } from '../helpers/config';

interface BacktestIdsResponse {
    count: number;
    backtest_ids: string[];
}

interface BatchReportItem {
    backtest_id: string;
    backtest_api_base?: string;
    report_available?: boolean;
    report?: Record<string, any>;
    requested_by?: string;
}

interface BatchReportsResponse {
    count: number;
    results: Record<string, BatchReportItem>;
    not_found: string[];
    errors: Record<string, string>;
}

export class BacktestHubService {
    private static instance: BacktestHubService;
    private pgDbService: PGDBService;
    private baseUrl: string;

    private constructor() {
        if (!config.database.url) {
            throw new Error('DATABASE_URL is not configured');
        }
        if (!config.BACKTEST_HUB.API_URL) {
            throw new Error('BACKTEST_HUB_API is not configured');
        }
        this.baseUrl = config.BACKTEST_HUB.API_URL.replace(/\/+$/, '');
        this.pgDbService = PGDBService.getInstance(config.database.url, config.database.prefix);
    }

    public static getInstance(): BacktestHubService {
        if (!BacktestHubService.instance) {
            BacktestHubService.instance = new BacktestHubService();
        }
        return BacktestHubService.instance;
    }

    private getReportsKV() {
        return this.pgDbService.getDBInstance(db_tables.backtest_reports);
    }

    /**
     * 获取最近 N 天的回测 IDs
     */
    private async fetchRecentBacktestIds(days: number = 3): Promise<string[]> {
        const now = new Date();
        const after = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
        const submittedAfter = after.toISOString();

        const url = `${this.baseUrl}/runs/backtest/ids?submitted_after=${encodeURIComponent(submittedAfter)}`;
        console.log(`[BacktestHub] Fetching backtest IDs since ${submittedAfter}`);

        const resp = await fetch(url, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
        });

        if (!resp.ok) {
            throw new Error(`Failed to fetch backtest IDs: ${resp.status} ${resp.statusText}`);
        }

        const data = (await resp.json()) as BacktestIdsResponse;
        console.log(`[BacktestHub] Got ${data.count} backtest IDs`);
        return data.backtest_ids || [];
    }

    /**
     * 过滤掉已经收集过的 backtest IDs
     */
    private async filterCollectedIds(ids: string[]): Promise<string[]> {
        if (ids.length === 0) return [];

        const kv = this.getReportsKV();
        const uncollected: string[] = [];

        for (const id of ids) {
            const existing = await kv.get(id);
            if (!existing) {
                uncollected.push(id);
            }
        }

        console.log(`[BacktestHub] Filtered: ${ids.length} total, ${uncollected.length} new, ${ids.length - uncollected.length} already collected`);
        return uncollected;
    }

    /**
     * 批量获取回测报告
     */
    private async fetchBatchReports(backtestIds: string[]): Promise<BatchReportsResponse> {
        const url = `${this.baseUrl}/runs/backtest/reports`;
        console.log(`[BacktestHub] Fetching batch reports for ${backtestIds.length} IDs`);

        const resp = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ backtest_ids: backtestIds }),
        });

        if (!resp.ok) {
            throw new Error(`Failed to fetch batch reports: ${resp.status} ${resp.statusText}`);
        }

        return (await resp.json()) as BatchReportsResponse;
    }

    /**
     * 保存可用的报告到数据库
     */
    private async saveAvailableReports(response: BatchReportsResponse): Promise<number> {
        const kv = this.getReportsKV();
        let savedCount = 0;

        for (const [backtestId, item] of Object.entries(response.results)) {
            // 跳过 report_available 明确为 false 的
            if (item.report_available === false) {
                continue;
            }

            // results 中的项目默认视为可用, 或者 report_available 为 true
            if (item.report || item.report_available === true) {
                await kv.put(backtestId, {
                    backtest_id: backtestId,
                    backtest_api_base: item.backtest_api_base,
                    report_available: true,
                    report: item.report,
                    requested_by: item.requested_by,
                    collected_at: new Date().toISOString(),
                });
                savedCount++;
            }
        }

        return savedCount;
    }

    /**
     * 获取单个回测报告
     */
    public async getReport(id: string): Promise<any | null> {
        const kv = this.getReportsKV();
        return await kv.get(id);
    }

    /**
     * 获取回测报告列表，支持分页、搜索和排序
     */
    public async getReports(options: {
        page: number;
        pageSize: number;
        search?: string;
        sortBy?: string;
        sortOrder?: 'ASC' | 'DESC';
    }): Promise<{
        total: number;
        items: any[];
    }> {
        const { page, pageSize, search, sortBy = 'created_at', sortOrder = 'DESC' } = options;
        const kv = this.getReportsKV();

        // @ts-ignore - Accessing protected db property
        const repo = kv.db;
        const tableName = repo.metadata.tableName;

        const queryBuilder = repo.createQueryBuilder(tableName);

        // 选择需要的字段
        queryBuilder.select([
            `${tableName}.key as "key"`,
            `${tableName}.value as "value"`,
            `${tableName}.created_at as "created_at"`,
        ]);

        // 搜索逻辑
        if (search) {
            queryBuilder.where(
                `(${tableName}.key ILIKE :search OR ${tableName}.value::text ILIKE :search)`,
                { search: `%${search}%` }
            );
        }

        // 排序逻辑
        let orderColumn = `${tableName}.created_at`;

        // Define simple mappings
        const sortMapping: Record<string, string> = {
            'key': `${tableName}.key`,
            'created_at': `${tableName}.created_at`,
            'orders': `(${tableName}.value->'report'->'metadata'->>'Total orders')::int`,
            'iterations': `(${tableName}.value->'report'->'metadata'->>'Iterations')::int`,
        };

        // Advanced mappings for PnL and Win Rate (Prioritize Futures, fallback to Spot)
        // Note: This is an approximation. Ideally we'd sum them up, but that's complex in SQL.
        const pnlExpression = `COALESCE(
            (${tableName}.value->'report'->'venues'->'BINANCE_FUTURES'->'PnL Statistics (USDT)'->>'PnL (total)')::numeric,
            (${tableName}.value->'report'->'venues'->'BINANCE_SPOT'->'PnL Statistics (USDT)'->>'PnL (total)')::numeric,
            0
        )`;

        const winRateExpression = `COALESCE(
            (${tableName}.value->'report'->'venues'->'BINANCE_FUTURES'->'PnL Statistics (USDT)'->>'Win Rate')::numeric,
            (${tableName}.value->'report'->'venues'->'BINANCE_SPOT'->'PnL Statistics (USDT)'->>'Win Rate')::numeric,
            0
        )`;

        if (sortBy === 'pnl') {
            orderColumn = pnlExpression;
        } else if (sortBy === 'win_rate') {
            orderColumn = winRateExpression;
        } else if (sortBy && sortMapping[sortBy]) {
            orderColumn = sortMapping[sortBy];
        }

        queryBuilder.orderBy(orderColumn, sortOrder);

        // 获取总数
        const total = await queryBuilder.getCount();

        // 分页
        queryBuilder.offset((page - 1) * pageSize).limit(pageSize);

        const results = await queryBuilder.getRawMany();

        // 处理结果
        const items = results.map((record) => {
            // @ts-ignore - Accessing private deserializeValue method if possible, or just parse if needed.
            // But PGKVDatabase handles serialization. Since we used getRawMany, we might need to handle it.
            // value is jsonb, so pg driver should parse it automatically.
            return {
                key: record.key,
                ...record.value, // 展开 value 中的内容
                created_at: record.created_at,
            };
        });

        return {
            total,
            items,
        };
    }

    /**
     * 执行一次完整的收集流程
     */
    public async collectReports(): Promise<{
        total_ids: number;
        new_ids: number;
        saved: number;
        errors: number;
    }> {
        // 1. 获取最近 N 天的回测 IDs
        const lookbackDays = config.BACKTEST_HUB.LOOKBACK_DAYS;
        const allIds = await this.fetchRecentBacktestIds(lookbackDays);

        if (allIds.length === 0) {
            console.log(`[BacktestHub] No backtest IDs found in the last ${lookbackDays} days`);
            return { total_ids: 0, new_ids: 0, saved: 0, errors: 0 };
        }

        // 2. 过滤已收集的 IDs
        const newIds = await this.filterCollectedIds(allIds);

        if (newIds.length === 0) {
            console.log('[BacktestHub] All backtest IDs already collected');
            return { total_ids: allIds.length, new_ids: 0, saved: 0, errors: 0 };
        }

        // 3. 批量获取报告
        const batchResponse = await this.fetchBatchReports(newIds);

        // 4. 保存可用的报告
        const savedCount = await this.saveAvailableReports(batchResponse);

        const errorCount = Object.keys(batchResponse.errors || {}).length;
        console.log(
            `[BacktestHub] Collection complete: ${allIds.length} total, ${newIds.length} new, ${savedCount} saved, ${errorCount} errors/pending`
        );

        return {
            total_ids: allIds.length,
            new_ids: newIds.length,
            saved: savedCount,
            errors: errorCount,
        };
    }
}

export const backtestHubService = BacktestHubService.getInstance();
