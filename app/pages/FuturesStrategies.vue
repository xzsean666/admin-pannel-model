<template>
  <div class="futures-strategies-page p-4 lg:p-6">
    <!-- Header Section -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
      <div>
        <h1 class="text-3xl font-bold text-white flex items-center gap-3">
          <Zap class="w-8 h-8 text-yellow-400" />
          Futures Strategies
        </h1>
        <p class="text-muted mt-1">Real-time overview of your quantitative trading strategies.</p>
      </div>

      <div class="flex items-center gap-4">
        <div class="flex items-center gap-2 bg-dark rounded-lg px-4 py-2 border border-gray shadow-sm">
          <span class="text-sm text-muted font-medium">Network:</span>
          <Select 
            v-model="selectedNetworkId" 
            :options="networks" 
            optionLabel="name" 
            optionValue="id" 
            class="w-48 border-none bg-transparent"
            @change="fetchData"
          />
        </div>
        
        <Button 
          icon="pi pi-refresh" 
          label="Refresh" 
          severity="secondary"
          class="shadow-sm"
          :loading="isLoading || isRefreshing"
          @click="fetchData"
        />
      </div>
    </div>

    <!-- Summary Stats Section -->
    <div v-if="isLoading && !isRefreshing" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <Skeleton v-for="i in 4" :key="i" height="120px" class="bg-dark border-gray" />
    </div>
    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <Card class="metric-card bg-dark border-gray shadow-lg">
        <template #content>
          <div class="flex flex-col">
            <span class="text-sm font-medium text-muted uppercase tracking-wider">Total Strategies</span>
            <span class="text-3xl font-bold mt-2">{{ summary.total }}</span>
          </div>
        </template>
      </Card>
      <Card class="metric-card bg-dark border-gray shadow-lg border-l-4 border-l-emerald-500">
        <template #content>
          <div class="flex flex-col">
            <span class="text-sm font-medium text-muted uppercase tracking-wider">Profitable</span>
            <div class="flex items-baseline gap-2 mt-2">
              <span class="text-3xl font-bold text-emerald-400">{{ summary.profitable }}</span>
              <span class="text-sm text-emerald-500/80 font-medium">Avg: {{ formatCurrency(summary.avgNet) }}</span>
            </div>
          </div>
        </template>
      </Card>
      <Card class="metric-card bg-dark border-gray shadow-lg border-l-4 border-l-red-500">
        <template #content>
          <div class="flex flex-col">
            <span class="text-sm font-medium text-muted uppercase tracking-wider">Losing</span>
            <span class="text-3xl font-bold text-red-400 mt-2">{{ summary.losing }}</span>
          </div>
        </template>
      </Card>
      <Card class="metric-card bg-dark border-gray shadow-lg border-l-4 border-l-sky-500">
        <template #content>
          <div class="flex flex-col">
            <span class="text-sm font-medium text-muted uppercase tracking-wider">Total Equity</span>
            <span class="text-3xl font-bold text-sky-400 mt-2">{{ formatCurrency(summary.totalEquity) }}</span>
          </div>
        </template>
      </Card>
    </div>

    <!-- Strategies List Section -->
    <div class="space-y-6">
      <div v-if="isLoading && !isRefreshing" class="space-y-4">
        <Skeleton v-for="i in 3" :key="i" height="280px" class="bg-dark border-gray" />
      </div>
      <div v-else-if="sortedStrategies.length === 0" class="text-center py-20 bg-dark rounded-xl border border-gray border-dashed">
        <div class="flex flex-col items-center gap-4">
          <Info class="w-12 h-12 text-muted opacity-20" />
          <p class="text-lg text-muted">No strategies found for this network.</p>
        </div>
      </div>
      <div v-else v-for="strategy in sortedStrategies" :key="strategy.strategy_key" class="strategy-card-wrapper">
        <Card class="strategy-card bg-dark border-gray shadow-xl hover:border-gray-500 transition-all">
          <template #title>
            <div class="flex flex-col lg:flex-row justify-between lg:items-center gap-4">
              <div class="flex flex-col gap-1">
                <div class="flex items-center gap-3">
                  <span class="text-xl font-bold text-white">{{ strategy.strategy_id || 'unnamed_strategy' }}</span>
                  <Tag 
                    :value="strategy.netPnl > 0 ? 'PROFIT' : strategy.netPnl < 0 ? 'LOSS' : 'NEUTRAL'" 
                    :severity="strategy.netPnl > 0 ? 'success' : strategy.netPnl < 0 ? 'danger' : 'secondary'"
                    class="font-bold text-[10px]"
                  />
                  <div v-if="strategy.activeRun" class="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                    <span class="relative flex h-2 w-2">
                      <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <span class="text-[10px] font-bold text-emerald-400 uppercase tracking-tighter">Running</span>
                  </div>
                </div>
                <span class="text-xs font-mono text-muted opacity-60">{{ strategy.strategy_key }}</span>
              </div>
              
              <div class="flex items-center gap-3">
                <Button 
                  :icon="isOpen(strategy.strategy_key) ? 'pi pi-chevron-up' : 'pi pi-chevron-down'" 
                  :label="isOpen(strategy.strategy_key) ? 'Hide Details' : 'View Details'" 
                  text 
                  size="small"
                  @click="toggleDetails(strategy.strategy_key)"
                />
              </div>
            </div>
          </template>
          <template #content>
            <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-6 mt-2">
              <div class="flex flex-col gap-1">
                <span class="text-[10px] uppercase font-bold text-muted tracking-wider">User Context</span>
                <span class="text-sm font-semibold truncate text-white">
                  {{ strategy.user_id || '-' }}
                </span>
              </div>
              <div class="flex flex-col gap-1">
                <span class="text-[10px] uppercase font-bold text-muted tracking-wider">Net PnL</span>
                <span :class="['text-sm font-semibold truncate', strategy.netPnl > 0 ? 'text-emerald-400' : strategy.netPnl < 0 ? 'text-red-400' : 'text-white']">
                  {{ formatCurrency(strategy.netPnl) }}
                </span>
              </div>
              <div class="flex flex-col gap-1">
                <span class="text-[10px] uppercase font-bold text-muted tracking-wider">Current Balance</span>
                <span class="text-sm font-semibold truncate text-white">
                  {{ formatCurrency(strategy.report?.account_metrics?.end_balance) }}
                </span>
              </div>
              <div class="flex flex-col gap-1">
                <span class="text-[10px] uppercase font-bold text-muted tracking-wider">Total Trades</span>
                <span class="text-sm font-semibold truncate text-white">
                  {{ strategy.report?.total_trades || '-' }}
                </span>
              </div>
              <div class="flex flex-col gap-1">
                <span class="text-[10px] uppercase font-bold text-muted tracking-wider">Win Rate</span>
                <span class="text-sm font-semibold truncate text-white">
                  {{ formatPercent((strategy.report?.trade_metrics?.win_rate ?? 0) * 100) }}
                </span>
              </div>
              <div class="flex flex-col gap-1">
                <span class="text-[10px] uppercase font-bold text-muted tracking-wider">Sharpe</span>
                <span class="text-sm font-semibold truncate text-white">
                  {{ formatNumber(strategy.report?.account_metrics?.sharpe) }}
                </span>
              </div>
              <div class="flex flex-col gap-1">
                <span class="text-[10px] uppercase font-bold text-muted tracking-wider">Max Drawdown</span>
                <span class="text-sm font-semibold truncate text-red-400">
                  {{ formatPercent((strategy.report?.account_metrics?.max_drawdown_pct ?? 0) * 100) }}
                </span>
              </div>
            </div>

            <div v-if="isOpen(strategy.strategy_key)">
              <div class="mt-8 pt-8 border-t border-gray space-y-8">
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div class="space-y-4">
                    <h3 class="text-xs font-bold text-muted uppercase tracking-widest flex items-center gap-2">
                      <BarChart3 class="w-4 h-4" /> Account Metrics
                    </h3>
                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      <div v-for="(v, k) in strategy.report?.account_metrics" :key="k" class="p-3 bg-black/40 rounded-lg border border-gray/50">
                        <div class="text-[9px] uppercase font-bold text-muted/60 mb-1 truncate" :title="String(k)">{{ k }}</div>
                        <div class="text-xs font-mono text-white/90 truncate" :title="String(typeof v === 'number' ? v.toFixed(4) : v)">
                          {{ typeof v === 'number' ? v.toFixed(4) : v }}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="space-y-4">
                    <h3 class="text-xs font-bold text-muted uppercase tracking-widest flex items-center gap-2">
                      <CreditCard class="w-4 h-4" /> Trade Metrics
                    </h3>
                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      <div v-for="(v, k) in strategy.report?.trade_metrics" :key="k" class="p-3 bg-black/40 rounded-lg border border-gray/50">
                        <div class="text-[9px] uppercase font-bold text-muted/60 mb-1 truncate" :title="String(k)">{{ k }}</div>
                        <div class="text-xs font-mono text-white/90 truncate" :title="String(typeof v === 'number' ? v.toFixed(4) : v)">
                          {{ typeof v === 'number' ? v.toFixed(4) : v }}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </Card>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { Zap, BarChart3, CreditCard, Info } from 'lucide-vue-next';
import { useUserPermissions } from '~/composables/useUserPermissions';

const { isAdmin, privileges } = useUserPermissions();

// Types
interface AllQuantStatsReport {
  strategy_key: string;
  period: { start: string; end: string };
  total_trades: number;
  account_metrics: Record<string, any>;
  trade_metrics: Record<string, any>;
}

interface AllQuantStatsItem {
  strategy_id: string;
  user_id: string;
  strategy_key: string;
  report: AllQuantStatsReport;
}

interface Run {
  run_id: string;
  script: string;
  [key: string]: any;
}

// State
const networks = ref<{ id: string; name: string }[]>([]);
const selectedNetworkId = ref('');
const strategies = ref<AllQuantStatsItem[]>([]);
const activeRuns = ref<Run[]>([]);
const isLoading = ref(true);
const isRefreshing = ref(false);
const openDetails = ref<Record<string, boolean>>({});

// Computed
const summary = computed(() => {
  let profitable = 0;
  let losing = 0;
  let totalEquity = 0;
  let totalNet = 0;

  strategies.value.forEach(item => {
    const net = item.report?.account_metrics?.total_pnl ?? 0;
    const equity = item.report?.account_metrics?.end_balance ?? 0;
    
    if (net > 0) profitable++;
    else if (net < 0) losing++;
    
    totalEquity += equity;
    totalNet += net;
  });

  return {
    total: strategies.value.length,
    profitable,
    losing,
    totalEquity,
    avgNet: strategies.value.length > 0 ? totalNet / strategies.value.length : 0
  };
});

const sortedStrategies = computed(() => {
  return [...strategies.value]
    .map(s => ({
      ...s,
      netPnl: s.report?.account_metrics?.total_pnl ?? 0,
      activeRun: getStrategyRun(s.strategy_id)
    }))
    .sort((a, b) => b.netPnl - a.netPnl);
});

// Methods
const fetchData = async () => {
  if (strategies.value.length === 0) isLoading.value = true;
  else isRefreshing.value = true;

  const token = useCookie('accessToken').value;
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const statsRes = await $fetch<any>('/api/v1/trade-live/stats', { headers });
    
    strategies.value = statsRes.data || [];
    // Derive active runs from stats data since they are already coming from Redis
    activeRuns.value = (statsRes.data || []).map((s: any) => ({
      run_id: s.strategy_key,
      script: s.strategy_id,
      user_id: s.user_id,
      status: 'RUNNING'
    }));
  } catch (err) {
    console.error('Failed to fetch strategy data', err);
  } finally {
    isLoading.value = false;
    isRefreshing.value = false;
  }
};

const fetchNetworks = async () => {
  try {
    const res = await $fetch<any>('/api/v1/quant-scripts/networks');
    let allNetworks: { id: string; name: string }[] = res.data || [];
    // Non-admin users can only see networks they have permission for
    if (!isAdmin.value) {
      const allowedNetworks = privileges.value.networks;
      allNetworks = allNetworks.filter(n => allowedNetworks.includes(n.id));
    }
    networks.value = allNetworks;
    if (networks.value.length > 0) {
      selectedNetworkId.value = networks.value[0].id;
    }
  } catch (err) {
    console.error('Failed to fetch networks', err);
  }
};

const getStrategyRun = (strategyId: string) => {
  if (!strategyId) return null;
  return activeRuns.value.find(run => {
    const scriptName = run.script || '';
    const nameNoExt = scriptName.replace(/\.py$/, '');
    return nameNoExt === strategyId;
  });
};

const toggleDetails = (key: string) => {
  openDetails.value[key] = !openDetails.value[key];
};

const isOpen = (key: string) => !!openDetails.value[key];

// Helpers
const formatCurrency = (val: any) => {
  if (val === undefined || val === null) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(val);
};

const formatNumber = (val: any) => {
  if (val === undefined || val === null) return '-';
  return Number(val).toFixed(2);
};

const formatPercent = (val: any) => {
  if (val === undefined || val === null) return '-';
  return Number(val).toFixed(2) + '%';
};

// Lifecycle
let pollTimer: any = null;
onMounted(async () => {
  await fetchNetworks();
  await fetchData();
  pollTimer = setInterval(fetchData, 5000);
});

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer);
});
</script>

<style scoped>
.futures-strategies-page {
  background-color: #0d1117;
  color: #c9d1d9;
  min-height: 100vh;
}

.metric-card {
  transition: transform 0.2s, box-shadow 0.2s;
}

.metric-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
}

.text-muted { color: #8b949e; }
.bg-dark { background-color: #161b22; }
.bg-dark-secondary { background-color: #0d1117; }
.border-gray { border-color: #30363d; }

:deep(.p-card) {
  background-color: #161b22;
  border: 1px solid #30363d;
  color: #c9d1d9;
}

:deep(.p-select) {
  background-color: transparent;
  color: #f0f6fc;
  font-weight: 600;
}

:deep(.p-select-panel) {
  background-color: #161b22;
  border: 1px solid #30363d;
}

:deep(.p-select-option) {
  color: #c9d1d9;
}

:deep(.p-select-option.p-highlight) {
  background-color: #1f6feb;
  color: white;
}

/* Scrollbar Styling */
.custom-scrollbar::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #30363d;
  border-radius: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #484f58;
}
</style>
