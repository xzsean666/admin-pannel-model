export type MetricTone = 'good' | 'warn' | 'bad';

export const safeNumber = (value: unknown): number | null => {
    const num = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(num) ? num : null;
};

export const formatNumber = (value: unknown, maximumFractionDigits = 2) => {
    const num = safeNumber(value);
    if (num === null) return '-';
    return num.toLocaleString('en-US', { maximumFractionDigits });
};

export const formatCurrency = (value: unknown, maximumFractionDigits = 2) => {
    const num = safeNumber(value);
    if (num === null) return '-';
    return `$${num.toLocaleString('en-US', { maximumFractionDigits })}`;
};

export const formatPercent = (value: unknown, maximumFractionDigits = 2) => {
    const num = safeNumber(value) ?? 0;
    return `${(num * 100).toFixed(maximumFractionDigits)}%`;
};

export const formatDuration = (ms?: number | null) => {
    if (!ms || !Number.isFinite(ms)) return '-';
    const seconds = ms / 1000;
    if (seconds < 60) return `${seconds.toFixed(0)}s`;
    const minutes = seconds / 60;
    if (minutes < 60) return `${minutes.toFixed(1)}m`;
    const hours = minutes / 60;
    if (hours < 48) return `${hours.toFixed(1)}h`;
    const days = hours / 24;
    return `${days.toFixed(1)}d`;
};

export const formatTimestamp = (value?: number | null) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString();
};

export const latestValue = <T extends Record<string, any>, K extends keyof T>(
    list: T[] | undefined,
    key: K
) => {
    if (!list?.length) return null;
    const last = list[list.length - 1];
    return safeNumber(last[key]);
};

export const classifyLowerIsBetter = (
    value: unknown,
    warnThreshold: number,
    dangerThreshold: number
): MetricTone | undefined => {
    const num = safeNumber(value);
    if (num === null) return undefined;
    if (num < warnThreshold) return 'good';
    if (num < dangerThreshold) return 'warn';
    return 'bad';
};

export const classifyHigherIsBetter = (
    value: unknown,
    goodThreshold: number,
    warnThreshold: number
): MetricTone | undefined => {
    const num = safeNumber(value);
    if (num === null) return undefined;
    if (num >= goodThreshold) return 'good';
    if (num >= warnThreshold) return 'warn';
    return 'bad';
};

export const classifyMagnitude = (
    value: unknown,
    warnThreshold: number,
    dangerThreshold: number
): MetricTone | undefined => {
    const num = safeNumber(value);
    if (num === null) return undefined;
    const abs = Math.abs(num);
    if (abs < warnThreshold) return 'good';
    if (abs < dangerThreshold) return 'warn';
    return 'bad';
};

export const classifyDurationMs = (
    value: unknown,
    warnMs: number,
    dangerMs: number
): MetricTone | undefined => {
    const num = safeNumber(value);
    if (num === null) return undefined;
    if (num < warnMs) return 'good';
    if (num < dangerMs) return 'warn';
    return 'bad';
};

export const classifySkewness = (value: unknown): MetricTone | undefined => {
    const num = safeNumber(value);
    if (num === null) return undefined;
    if (num < -0.5) return 'bad';
    if (num < 0.2) return 'warn';
    return 'good';
};

export const classifyKurtosis = (value: unknown): MetricTone | undefined => {
    const num = safeNumber(value);
    if (num === null) return undefined;
    if (num <= 3.5) return 'good';
    if (num <= 6) return 'warn';
    return 'bad';
};

export const DAY_MS = 24 * 60 * 60 * 1000;
