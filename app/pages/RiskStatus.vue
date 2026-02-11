<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { RefreshCw, LayoutDashboard, Target } from 'lucide-vue-next';
import { 
  formatPercent, 
  formatCurrency, 
  formatDuration, 
  formatTimestamp, 
  classifyLowerIsBetter, 
  classifyHigherIsBetter, 
  classifyMagnitude, 
  classifyDurationMs,
  DAY_MS 
} from '~/helpers/riskMetrics';
import RiskMetricCard from '~/components/RiskMetricCard.vue';

// Tabs
const activeTab = ref('accounts');

// Data fetching
const accounts = ref<any[]>([]);
const allQuantStats = ref<any[]>([]);
const isLoadingAccounts = ref(false);
const isLoadingStats = ref(false);

const fetchAccounts = async () => {
  isLoadingAccounts.value = true;
  try {
    const res = await $fetch('/api/v1/binance/futures-accounts');
    // @ts-ignore
    const accList = res.accounts || [];
    
    const accountsWithStats = await Promise.all(accList.map(async (acc: any) => {
      try {
        const stats = await $fetch(`/api/v1/risk/account-stats/${acc.user_id}`);
        return { ...acc, stats };
      } catch (e) {
        console.error(`Failed to fetch stats for ${acc.user_id}`, e);
        return { ...acc, stats: null };
      }
    }));
    
    accounts.value = accountsWithStats;
  } catch (error) {
    console.error('Failed to fetch accounts', error);
  } finally {
    isLoadingAccounts.value = false;
  }
};

const fetchAllStats = async () => {
  isLoadingStats.value = true;
  try {
    const res = await $fetch('/api/v1/risk/all-quant-stats');
    // @ts-ignore
    allQuantStats.value = res || [];
  } catch (error) {
    console.error('Failed to fetch quant stats', error);
  } finally {
    isLoadingStats.value = false;
  }
};

onMounted(() => {
  fetchAccounts();
  fetchAllStats();
});

const refresh = () => {
  if (activeTab.value === 'accounts') fetchAccounts();
  else fetchAllStats();
};
</script>

<template>
  <div class="risk-status-page">
    <div class="page-header">
      <div class="header-text">
        <h1 class="page-title">Risk Status</h1>
        <p class="page-subtitle">Monitor risk exposure and performance metrics across accounts and strategies.</p>
      </div>
      <button 
        @click="refresh"
        class="refresh-button"
        :disabled="isLoadingAccounts || isLoadingStats"
      >
        <RefreshCw :class="['refresh-icon', (isLoadingAccounts || isLoadingStats) ? 'anim-spin' : '']" />
        <span>Refresh</span>
      </button>
    </div>

    <!-- Tabs -->
    <div class="tabs-nav">
      <button 
        @click="activeTab = 'accounts'"
        :class="['tab-link', activeTab === 'accounts' ? 'tab-active' : '']"
      >
        <div class="tab-content">
          <LayoutDashboard class="tab-icon" />
          <span>Accounts</span>
        </div>
      </button>
      <button 
        @click="activeTab = 'strategies'"
        :class="['tab-link', activeTab === 'strategies' ? 'tab-active' : '']"
      >
        <div class="tab-content">
          <Target class="tab-icon" />
          <span>Strategies</span>
        </div>
      </button>
    </div>

    <!-- Content -->
    <div v-if="activeTab === 'accounts'" class="content-area">
      <div v-if="isLoadingAccounts && accounts.length === 0" class="loading-state">
        <RefreshCw class="loading-spinner" />
      </div>
      
      <div v-else-if="accounts.length === 0" class="empty-state">
        No accounts found.
      </div>

      <div v-else v-for="account in accounts" :key="account.user_id" class="account-section">
        <div class="section-header">
          <div class="account-info">
            <h3 class="account-id">{{ account.user_id }}</h3>
            <p v-if="account.stats" class="account-meta">
              Futures • Updated at {{ formatTimestamp(account.update_time) }}
            </p>
          </div>
          <span class="account-badge">
            {{ account.stats?.data_points || 0 }} pts
          </span>
        </div>

        <div v-if="account.stats" class="metrics-grid">
          <RiskMetricCard 
            title="Margin Safety"
            tooltip="Indicators measuring the safety of your margin and account health."
            :items="[
              { label: 'Margin Utilization', value: formatPercent(account.stats.margin_safety.latest.margin_utilization), tone: classifyLowerIsBetter(account.stats.margin_safety.latest.margin_utilization, 0.55, 0.75) },
              { label: 'Maint. Ratio', value: formatPercent(account.stats.margin_safety.latest.maint_ratio), tone: classifyLowerIsBetter(account.stats.margin_safety.latest.maint_ratio, 0.45, 0.65) },
              { label: 'Pos IM Ratio', value: formatPercent(account.stats.margin_safety.latest.position_im_ratio), tone: classifyLowerIsBetter(account.stats.margin_safety.latest.position_im_ratio, 0.4, 0.65) },
              { label: 'Order IM Ratio', value: formatPercent(account.stats.margin_safety.latest.order_im_ratio), tone: classifyLowerIsBetter(account.stats.margin_safety.latest.order_im_ratio, 0.2, 0.4) },
              { label: 'UPL Ratio', value: formatPercent(account.stats.margin_safety.latest.upl_ratio), tone: classifyHigherIsBetter(account.stats.margin_safety.latest.upl_ratio, 0.03, -0.02) }
            ]"
          />
          
          <RiskMetricCard 
            title="Risk Exposure"
            tooltip="Detailed view of your initial and maintenance margin occupies and unrealized PnL."
            :items="[
              { label: 'Unrealized PnL', value: formatCurrency(account.stats.risk_exposure.unrealized_pnl_curve[account.stats.risk_exposure.unrealized_pnl_curve.length - 1]?.upl), tone: classifyHigherIsBetter(account.stats.risk_exposure.unrealized_pnl_curve[account.stats.risk_exposure.unrealized_pnl_curve.length - 1]?.upl, 0, -1000) },
              { label: 'Return on Margin', value: formatPercent(account.stats.risk_exposure.return_on_margin_curve[account.stats.risk_exposure.return_on_margin_curve.length - 1]?.return_on_margin), tone: classifyHigherIsBetter(account.stats.risk_exposure.return_on_margin_curve[account.stats.risk_exposure.return_on_margin_curve.length - 1]?.return_on_margin, 0.1, -0.05) }
            ]"
          />

          <RiskMetricCard 
            title="Drawdown"
            tooltip="Drawdown depth and frequency metrics."
            :items="[
              { label: 'Max Drawdown', value: formatPercent(account.stats.drawdown.max_drawdown), tone: classifyLowerIsBetter(account.stats.drawdown.max_drawdown, 0.1, 0.2) },
              { label: 'Current Drawdown', value: formatPercent(account.stats.drawdown.current_drawdown?.drawdown), tone: classifyLowerIsBetter(account.stats.drawdown.current_drawdown?.drawdown, 0.08, 0.18) },
              { label: 'Duration', value: formatDuration(account.stats.drawdown.max_drawdown_duration_ms), tone: classifyDurationMs(account.stats.drawdown.max_drawdown_duration_ms, DAY_MS, DAY_MS * 3) },
              { label: 'Frequency', value: account.stats.drawdown.drawdown_frequency, tone: classifyLowerIsBetter(account.stats.drawdown.drawdown_frequency, 2, 5) }
            ]"
          />

          <RiskMetricCard 
            title="Volatility"
            tooltip="Volatility monitoring across different timeframes."
            :items="[
              { label: 'Realized Vol 5m', value: formatPercent(account.stats.volatility.realized_vol_5m[account.stats.volatility.realized_vol_5m.length - 1]?.vol), tone: classifyLowerIsBetter(account.stats.volatility.realized_vol_5m[account.stats.volatility.realized_vol_5m.length - 1]?.vol, 0.02, 0.05) },
              { label: 'Daily Vol', value: formatPercent(account.stats.volatility.daily_vol[account.stats.volatility.daily_vol.length - 1]?.vol), tone: classifyLowerIsBetter(account.stats.volatility.daily_vol[account.stats.volatility.daily_vol.length - 1]?.vol, 0.05, 0.12) },
              { label: 'Vol Explosion', value: (account.stats.volatility.vol_explosion || 0).toFixed(2), tone: classifyLowerIsBetter(account.stats.volatility.vol_explosion, 1.5, 2.5) }
            ]"
          />

          <RiskMetricCard 
            title="Tail Risk"
            tooltip="Extreme risk indicators including Value at Risk and Expected Shortfall."
            :items="[
              { label: 'VaR 95%', value: formatPercent(account.stats.tail_risk.var_95), tone: classifyMagnitude(account.stats.tail_risk.var_95, 0.05, 0.1) },
              { label: 'VaR 99%', value: formatPercent(account.stats.tail_risk.var_99), tone: classifyMagnitude(account.stats.tail_risk.var_99, 0.08, 0.15) },
              { label: 'CVaR 95%', value: formatPercent(account.stats.tail_risk.cvar_95), tone: classifyMagnitude(account.stats.tail_risk.cvar_95, 0.1, 0.2) },
              { label: 'Tail Freq', value: formatPercent(account.stats.tail_risk.tail_event_frequency), tone: classifyLowerIsBetter(account.stats.tail_risk.tail_event_frequency, 0.01, 0.03) },
              { label: 'Large Loss Prob', value: formatPercent(account.stats.tail_risk.large_loss_probability), tone: classifyLowerIsBetter(account.stats.tail_risk.large_loss_probability, 0.02, 0.05) }
            ]"
          />
        </div>
      </div>
    </div>

    <!-- Strategies Content -->
    <div v-if="activeTab === 'strategies'" class="content-area">
      <div v-if="isLoadingStats && allQuantStats.length === 0" class="loading-state">
        <RefreshCw class="loading-spinner" />
      </div>
      
      <div v-else-if="allQuantStats.length === 0" class="empty-state">
        No strategies found.
      </div>

      <div v-else v-for="item in allQuantStats" :key="item.strategy_key" class="strategy-card">
        <div class="strategy-header">
          <div class="strategy-info">
            <h3 class="strategy-id">{{ item.strategy_id }}</h3>
            <p class="strategy-meta">Key: {{ item.strategy_key }} • User: {{ item.user_id }}</p>
          </div>
          <div class="strategy-badges">
            <span class="strategy-badge">{{ item.report.total_trades }} trades</span>
          </div>
        </div>
        
        <div class="strategy-body">
          <RiskMetricCard 
            title="Performance"
            :items="[
              { label: 'Total PnL', value: formatCurrency(item.report.account_metrics.total_pnl), tone: classifyHigherIsBetter(item.report.account_metrics.total_pnl, 0, -1) },
              { label: 'Return', value: formatPercent(item.report.account_metrics.total_return_pct / 100), tone: classifyHigherIsBetter(item.report.account_metrics.total_return_pct, 0, -5) },
              { label: 'Ann. Return', value: formatPercent(item.report.account_metrics.annualized_return_pct / 100), tone: classifyHigherIsBetter(item.report.account_metrics.annualized_return_pct, 10, 2) },
              { label: 'Avg Trade PnL', value: formatCurrency(item.report.trade_metrics.avg_trade_pnl), tone: classifyHigherIsBetter(item.report.trade_metrics.avg_trade_pnl, 0, -0.1) }
            ]"
          />

          <RiskMetricCard 
            title="Risk Adj. Returns"
            :items="[
              { label: 'Sharpe', value: (item.report.account_metrics.sharpe || 0).toFixed(3), tone: classifyHigherIsBetter(item.report.account_metrics.sharpe, 1.5, 0.8) },
              { label: 'Sortino', value: (item.report.account_metrics.sortino || 0).toFixed(3), tone: classifyHigherIsBetter(item.report.account_metrics.sortino, 1.8, 1) },
              { label: 'Calmar', value: (item.report.account_metrics.calmar || 0).toFixed(3), tone: classifyHigherIsBetter(item.report.account_metrics.calmar, 1.5, 0.8) }
            ]"
          />

          <RiskMetricCard 
            title="Risk Monitoring"
            :items="[
              { label: 'Max DD', value: formatPercent(item.report.account_metrics.max_drawdown_pct / 100), tone: classifyLowerIsBetter(item.report.account_metrics.max_drawdown_pct, 10, 20) },
              { label: 'Vol Explosion', value: (item.report.risk_metrics?.volatility?.vol_explosion || 0).toFixed(2), tone: classifyLowerIsBetter(item.report.risk_metrics?.volatility?.vol_explosion, 1.5, 2.5) }
            ]"
          />

          <RiskMetricCard 
            title="Tail Risk"
            v-if="item.report.risk_metrics?.tail_risk"
            :items="[
              { label: 'VaR 95%', value: formatPercent(item.report.risk_metrics.tail_risk.var_95), tone: classifyMagnitude(item.report.risk_metrics.tail_risk.var_95, 0.05, 0.1) },
              { label: 'CVaR 95%', value: formatPercent(item.report.risk_metrics.tail_risk.cvar_95), tone: classifyMagnitude(item.report.risk_metrics.tail_risk.cvar_95, 0.1, 0.2) },
              { label: 'Tail Freq', value: formatPercent(item.report.risk_metrics.tail_risk.tail_event_frequency), tone: classifyLowerIsBetter(item.report.risk_metrics.tail_risk.tail_event_frequency, 0.01, 0.03) }
            ]"
          />

          <RiskMetricCard 
            title="Trade Distribution"
            :items="[
              { label: 'Win Rate', value: formatPercent(item.report.trade_metrics.win_rate), tone: classifyHigherIsBetter(item.report.trade_metrics.win_rate, 0.55, 0.45) },
              { label: 'Profit Factor', value: (item.report.trade_metrics.profit_factor || 0).toFixed(2), tone: classifyHigherIsBetter(item.report.trade_metrics.profit_factor, 1.5, 1) },
              { label: 'Avg Win', value: formatCurrency(item.report.trade_metrics.avg_win), tone: 'good' },
              { label: 'Avg Loss', value: formatCurrency(item.report.trade_metrics.avg_loss), tone: 'bad' }
            ]"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.risk-status-page {
  padding: 1.5rem;
  background-color: #0B0D0F;
  min-height: 100vh;
  color: white;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
}

.page-title {
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0;
}

.page-subtitle {
  font-size: 0.875rem;
  color: #9CA3AF;
  margin: 0.25rem 0 0 0;
}

.refresh-button {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 0.75rem;
  border-radius: 6px;
  background-color: #243047;
  border: 1px solid #2A3036;
  color: white;
  font-size: 0.875rem;
  cursor: pointer;
  transition: background-color 0.2s;
}

.refresh-button:hover:not(:disabled) {
  background-color: #2F3B56;
}

.refresh-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.refresh-icon {
  width: 1rem;
  height: 1rem;
}

.anim-spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.tabs-nav {
  display: flex;
  gap: 1rem;
  border-bottom: 1px solid #2A3036;
  margin-bottom: 1.5rem;
}

.tab-link {
  padding-bottom: 0.5rem;
  padding-left: 1rem;
  padding-right: 1rem;
  background: none;
  border: none;
  color: #9CABBA;
  font-size: 0.875rem;
  cursor: pointer;
  position: relative;
  transition: color 0.2s;
}

.tab-link:hover {
  color: white;
}

.tab-active {
  color: #3b82f6;
  font-weight: 500;
}

.tab-active::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 2px;
  background-color: #3b82f6;
}

.tab-content {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.tab-icon {
  width: 1rem;
  height: 1rem;
}

.content-area {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 3rem 0;
}

.loading-spinner {
  width: 2rem;
  height: 2rem;
  animation: spin 1s linear infinite;
  color: #3b82f6;
}

.empty-state {
  text-align: center;
  padding: 3rem 0;
  color: #9CABBA;
}

.account-section {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.account-id {
  font-size: 1.125rem;
  font-weight: 600;
  margin: 0;
}

.account-meta {
  font-size: 0.75rem;
  color: #9CABBA;
  margin: 0;
}

.account-badge {
  background-color: #243047;
  padding: 0.125rem 0.5rem;
  border-radius: 4px;
  font-size: 0.75rem;
  border: 1px solid #2A3036;
}

.metrics-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
}

@media (min-width: 768px) {
  .metrics-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {
  .metrics-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.strategy-card {
  border-radius: 8px;
  border: 1px solid #252A32;
  background-color: #15181C;
  overflow: hidden;
}

.strategy-header {
  padding: 1rem;
  border-bottom: 1px solid #252A32;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.strategy-id {
  font-size: 1.125rem;
  font-weight: 700;
  margin: 0;
}

.strategy-meta {
  font-size: 0.75rem;
  color: #9CA3AF;
  margin: 0;
}

.strategy-badge {
  background-color: #243047;
  padding: 0.125rem 0.5rem;
  border-radius: 4px;
  font-size: 0.75rem;
  border: 1px solid #2A3036;
}

.strategy-body {
  padding: 1rem;
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
}

@media (min-width: 768px) {
  .strategy-body {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {
  .strategy-body {
    grid-template-columns: repeat(3, 1fr);
  }
}
</style>
