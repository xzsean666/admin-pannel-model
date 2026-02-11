<template>
  <div class="binance-accounts-page">
    <div class="container">
      <div class="page-header">
        <div class="header-info">
          <h1 class="page-title">Binance Accounts</h1>
          <p class="subtitle">
            Futures account overview powered by <code class="code-text">getAllFuturesAccounts</code>.
          </p>
          <p v-if="totals.lastUpdated > 0" class="update-time">
            Last update: {{ formatTimestamp(totals.lastUpdated) }}
          </p>
        </div>
        <div class="header-actions">
          <button @click="refreshAll" class="btn btn-outline" :disabled="isLoading">
            <RefreshCw :class="['icon', { spin: isLoading }]" />
            Refresh
          </button>
        </div>
      </div>

      <!-- Global Error Alert -->
      <div v-if="error" class="alert error-alert">
        <div class="alert-title">无法加载实时数据，展示示例结果</div>
        <div class="alert-desc">{{ error }}</div>
      </div>

      <!-- Top Level Summary Cards -->
      <div class="summary-grid">
        <div class="card metric-card">
          <div class="metric-label">Total Wallet Balance</div>
          <div class="metric-value">{{ formatCurrency(totals.totalWalletBalance) }}</div>
          <div class="metric-sub">
            <span class="sub-label">Available</span>
            {{ formatCurrency(totals.totalAvailableBalance) }}
          </div>
        </div>
        <div class="card metric-card">
          <div class="metric-label">Total Margin Balance</div>
          <div class="metric-value">{{ formatCurrency(totals.totalMarginBalance) }}</div>
          <div class="metric-sub">
            <span class="sub-label">Initial margin</span>
            {{ formatCurrency(totals.totalInitialMargin) }}
          </div>
        </div>
        <div class="card metric-card">
          <div class="metric-label">Unrealized PnL</div>
          <div :class="['metric-value', getPnLClass(totals.totalUnrealizedProfit)]">
            {{ formatCurrency(totals.totalUnrealizedProfit) }}
          </div>
          <div class="metric-sub">
            Across {{ accounts.length }} accounts
          </div>
        </div>
        <div class="card metric-card">
          <div class="metric-label">Accounts</div>
          <div class="metric-value">{{ accounts.length }}</div>
          <div class="metric-sub">
            <span class="sub-label">Failed</span>
            {{ failedAccounts.length }}
          </div>
        </div>
      </div>

      <!-- Failed Accounts Alert -->
      <div v-if="failedAccounts.length > 0" class="card failed-card">
        <div class="card-header">
          <h2 class="card-title">Failed Accounts</h2>
        </div>
        <div class="failed-list">
          <div v-for="failed in failedAccounts" :key="failed.user_id" class="failed-item">
            <span class="failed-user">{{ failed.user_id }}</span>
            <div class="failed-info">
              <span class="failed-reason">{{ failed.error }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- No Data State -->
      <div v-if="!isLoading && accounts.length === 0" class="card empty-card">
        <div class="card-title">No account data</div>
        <p class="empty-desc">Connect a futures account or retry loading to see the overview.</p>
      </div>

      <!-- Individual Account Cards -->
      <div v-for="account in accounts" :key="account.user_id" class="card account-card">
        <div class="account-header">
          <div class="account-info">
            <div class="label-xs">Account</div>
            <h3 class="account-name">
              {{ account.user_id }}
              <span v-if="account.account_type" class="badge badge-secondary">{{ account.account_type }}</span>
            </h3>
            <div class="account-summary-text">
              Wallet {{ formatCurrency(account.totalWalletBalance || '0') }} • Unrealized PnL
              <span :class="getPnLClass(account.totalUnrealizedProfit || '0')">{{ formatCurrency(account.totalUnrealizedProfit || '0') }}</span>
            </div>
          </div>
          <div class="account-actions">
            <div class="status-badges">
              <span :class="['badge-status', account.canTrade ? 'active' : 'inactive']">Can Trade</span>
              <span :class="['badge-status', account.canDeposit ? 'active' : 'inactive']">Deposit</span>
              <span :class="['badge-status', account.canWithdraw ? 'active' : 'inactive']">Withdraw</span>
            </div>
            <button
              @click="toggleView(account.user_id, 'orders')"
              :class="['btn btn-sm', detailViews[account.user_id] === 'orders' ? 'btn-active' : 'btn-outline']"
            >
              Orders
            </button>
            <div class="dropdown">
              <button @click="toggleDropdown(account.user_id)" class="btn btn-outline btn-sm btn-dropdown">
                {{ getViewLabel(detailViews[account.user_id]) }}
                <ChevronDown class="icon-sm" />
              </button>
              <div v-if="activeDropdown === account.user_id" class="dropdown-menu">
                <div @click="setView(account.user_id, 'assets')" class="dropdown-item">Assets</div>
                <div @click="setView(account.user_id, 'positions')" class="dropdown-item">Positions</div>
                <div @click="setView(account.user_id, 'orders')" class="dropdown-item">Orders</div>
                <div @click="setView(account.user_id, 'all')" class="dropdown-item">Assets & Positions</div>
                <div @click="setView(account.user_id, 'none')" class="dropdown-item">Hide details</div>
              </div>
            </div>
          </div>
        </div>

        <div class="account-content">
          <!-- Summary Grid Inside Account Card -->
          <div class="summary-grid-compact">
            <div class="metric-box">
              <div class="box-label">Wallet Balance</div>
              <div class="box-value">{{ formatCurrency(account.totalWalletBalance) }}</div>
              <div class="box-sub">Max withdraw {{ formatCurrency(account.maxWithdrawAmount) }}</div>
            </div>
            <div class="metric-box">
              <div class="box-label">Margin Balance</div>
              <div class="box-value">{{ formatCurrency(account.totalMarginBalance || '0') }}</div>
              <div class="box-sub">Initial margin {{ formatCurrency(account.totalInitialMargin || '0') }}</div>
            </div>
            <div class="metric-box">
              <div class="box-label">Unrealized PnL</div>
              <div :class="['box-value', getPnLClass(account.totalUnrealizedProfit)]">
                {{ formatCurrency(account.totalUnrealizedProfit) }}
              </div>
              <div class="box-sub">Available {{ formatCurrency(account.availableBalance) }}</div>
            </div>
            <div class="metric-box">
              <div class="box-label">Available</div>
              <div class="box-value">{{ formatCurrency(account.availableBalance) }}</div>
              <div class="box-sub">Maint margin {{ formatCurrency(account.totalMaintMargin) }}</div>
            </div>
          </div>

          <!-- Detail Views -->
          <div v-if="detailViews[account.user_id] !== 'none'" class="detail-section">
            <!-- Positions Table -->
            <div v-if="['positions', 'all'].includes(detailViews[account.user_id])" class="detail-table-wrapper">
              <h4 class="detail-title">Positions ({{ account.positions?.length || 0 }})</h4>
              <div class="table-container">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Symbol</th>
                      <th>Side</th>
                      <th>Size</th>
                      <th>Entry Price</th>
                      <th>Mark Price</th>
                      <th>Leverage</th>
                      <th>Unrealized PnL</th>
                      <th>ROE</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="pos in account.positions" :key="pos.symbol">
                      <td class="font-bold">{{ pos.symbol }}</td>
                      <td :class="getSideClass(pos.positionAmt || '0')">{{ parseFloat(pos.positionAmt || '0') > 0 ? 'LONG' : 'SHORT' }}</td>
                      <td>{{ formatNumber(pos.positionAmt || '0', 4) }}</td>
                      <td>{{ formatNumber(pos.entryPrice, 2) }}</td>
                      <td>{{ formatNumber(pos.markPrice, 2) }}</td>
                      <td>{{ pos.leverage }}x</td>
                      <td :class="getPnLClass(pos.unrealizedProfit || 0)">{{ formatCurrency(pos.unrealizedProfit || 0) }}</td>
                      <td :class="getPnLClass(pos.metrics?.roe || 0)">{{ formatPercent(pos.metrics?.roe || 0) }}</td>
                    </tr>
                    <tr v-if="!account.positions?.length">
                      <td colspan="8" class="text-center py-4 text-muted">No open positions</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- Assets Table -->
            <div v-if="['assets', 'all'].includes(detailViews[account.user_id])" class="detail-table-wrapper">
              <h4 class="detail-title">Assets</h4>
              <div class="table-container">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Asset</th>
                      <th>Wallet Balance</th>
                      <th>Unrealized PnL</th>
                      <th>Margin Balance</th>
                      <th>Available Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="asset in account.assets" :key="asset.asset">
                      <td class="font-bold">{{ asset.asset }}</td>
                      <td>{{ formatNumber(asset.walletBalance, 4) }}</td>
                      <td :class="getPnLClass(asset.unrealizedProfit || 0)">{{ formatCurrency(asset.unrealizedProfit || 0) }}</td>
                      <td>{{ formatCurrency(asset.marginBalance || 0) }}</td>
                      <td>{{ formatCurrency(asset.availableBalance || 0) }}</td>
                    </tr>
                    <tr v-if="!account.assets?.length">
                      <td colspan="5" class="text-center py-4 text-muted">No assets found</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- Orders Table (Placeholder if not loaded, or actual if loaded) -->
            <div v-if="detailViews[account.user_id] === 'orders'" class="detail-table-wrapper">
              <div class="flex-between">
                <h4 class="detail-title">Recent Orders</h4>
                <button @click="fetchOrders(account.user_id)" class="btn btn-text btn-xs" :disabled="loadingOrders[account.user_id]">
                  <RefreshCw :class="['icon-xs', { spin: loadingOrders[account.user_id] }]" />
                  Refresh
                </button>
              </div>
              <div class="table-container">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Symbol</th>
                      <th>Side</th>
                      <th>Type</th>
                      <th>Price</th>
                      <th>Qty</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="order in orders[account.user_id] || []" :key="order.orderId">
                      <td class="text-xs">{{ formatTimestamp(order.time) }}</td>
                      <td>{{ order.symbol }}</td>
                      <td :class="order.side === 'BUY' ? 'text-green' : 'text-red'">{{ order.side }}</td>
                      <td>{{ order.type }}</td>
                      <td>{{ formatNumber(order.price, 4) }}</td>
                      <td>{{ formatNumber(order.qty, 4) }}</td>
                      <td>
                        <span :class="['badge-status', order.status === 'FILLED' ? 'active' : 'warn']">{{ order.status }}</span>
                      </td>
                    </tr>
                    <tr v-if="loadingOrders[account.user_id]">
                      <td colspan="7" class="text-center py-4">Loading orders...</td>
                    </tr>
                    <tr v-else-if="!orders[account.user_id]?.length">
                      <td colspan="7" class="text-center py-4 text-muted">No recent orders</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, reactive } from 'vue';
import { RefreshCw, ChevronDown } from 'lucide-vue-next';

interface AccountData {
  user_id: string;
  account_name: string;
  account_type: string;
  is_testnet: boolean;
  totalMarginBalance: string;
  totalWalletBalance: string;
  totalUnrealizedProfit: string;
  totalInitialMargin: string;
  totalMaintMargin: string;
  availableBalance: string;
  maxWithdrawAmount: string;
  canTrade: boolean;
  canDeposit: boolean;
  canWithdraw: boolean;
  positions: any[];
  assets: any[];
  [key: string]: any;
}

const accounts = ref<AccountData[]>([]);
const failedAccounts = ref<any[]>([]);
const isLoading = ref(false);
const error = ref<string | null>(null);

const detailViews = reactive<Record<string, string>>({});
const activeDropdown = ref<string | null>(null);
const orders = reactive<Record<string, any[]>>({});
const loadingOrders = reactive<Record<string, boolean>>({});

const totals = computed(() => {
  let totalWalletBalance = 0;
  let totalMarginBalance = 0;
  let totalUnrealizedProfit = 0;
  let totalAvailableBalance = 0;
  let totalInitialMargin = 0;

  accounts.value.forEach(acc => {
    totalWalletBalance += parseFloat(acc.totalWalletBalance || '0');
    totalMarginBalance += parseFloat(acc.totalMarginBalance || '0');
    totalUnrealizedProfit += parseFloat(acc.totalUnrealizedProfit || '0');
    totalAvailableBalance += parseFloat(acc.availableBalance || '0');
    totalInitialMargin += parseFloat(acc.totalInitialMargin || '0');
  });

  return {
    totalWalletBalance,
    totalMarginBalance,
    totalUnrealizedProfit,
    totalAvailableBalance,
    totalInitialMargin,
    lastUpdated: accounts.value.length > 0 ? Date.now() : 0
  };
});

const fetchAccounts = async () => {
  isLoading.value = true;
  error.value = null;
  try {
    const data = await $fetch('/api/v1/binance/futures-accounts');
    if (data) {
      const result = data as any;
      accounts.value = result.accounts || [];
      failedAccounts.value = result.failed_accounts || [];
      
      // Initialize detail views
      accounts.value.forEach(acc => {
        if (!detailViews[acc.user_id]) detailViews[acc.user_id] = 'none';
      });
    }
  } catch (err: any) {
    error.value = err.message || 'Failed to fetch accounts';
  } finally {
    isLoading.value = false;
  }
};

const fetchOrders = async (userId: string) => {
  loadingOrders[userId] = true;
  try {
    const data = await $fetch(`/api/v1/binance/futures/combined_orders/${userId}`);
    if (data) {
      orders[userId] = (data as any);
    }
  } catch (err: any) {
    console.error(`Failed to fetch orders for ${userId}`, err);
  } finally {
    loadingOrders[userId] = false;
  }
};

const refreshAll = () => {
  fetchAccounts();
};

const toggleView = (userId: string, view: string) => {
  if (detailViews[userId] === view) {
    detailViews[userId] = 'none';
  } else {
    detailViews[userId] = view;
    if (view === 'orders' && !orders[userId]) {
      fetchOrders(userId);
    }
  }
};

const setView = (userId: string, view: string) => {
  detailViews[userId] = view;
  activeDropdown.value = null;
  if (view === 'orders' && !orders[userId]) {
    fetchOrders(userId);
  }
};

const toggleDropdown = (userId: string) => {
  activeDropdown.value = activeDropdown.value === userId ? null : userId;
};

const getViewLabel = (view: string) => {
  switch (view) {
    case 'assets': return 'Assets';
    case 'positions': return 'Positions';
    case 'orders': return 'Orders';
    case 'all': return 'Assets & Positions';
    default: return '查看详情';
  }
};

const formatCurrency = (val: any) => {
  const n = parseFloat(val);
  return isNaN(n) ? '-' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
};

const formatNumber = (val: any, decimals = 2) => {
  const n = parseFloat(val);
  return isNaN(n) ? '-' : n.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
};

const formatPercent = (val: any) => {
  const n = parseFloat(val);
  return isNaN(n) ? '-' : (n).toFixed(2) + '%';
};

const formatTimestamp = (ts: any) => {
  if (!ts) return '-';
  return new Date(ts).toLocaleString();
};

const getPnLClass = (val: any) => {
  const n = parseFloat(val);
  if (isNaN(n) || Math.abs(n) < 0.01) return 'text-muted';
  return n > 0 ? 'text-green' : 'text-red';
};

const getSideClass = (amt: any) => {
  return parseFloat(amt) > 0 ? 'text-green' : 'text-red';
};

onMounted(() => {
  fetchAccounts();
});
</script>

<style scoped>
.binance-accounts-page {
  background-color: #0d1117;
  color: #c9d1d9;
  padding: 1.5rem;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
}

.container {
  max-width: 1400px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 2rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #30363d;
}

.page-title {
  font-size: 1.75rem;
  font-weight: 600;
  color: #f0f6fc;
  margin: 0 0 0.5rem 0;
}

.subtitle {
  color: #8b949e;
  font-size: 0.875rem;
  margin: 0;
}

.code-text {
  font-family: ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, Liberation Mono, monospace;
  background-color: #161b22;
  padding: 0.1rem 0.3rem;
  border-radius: 4px;
  font-size: 0.8rem;
}

.update-time {
  font-size: 0.75rem;
  color: #484f58;
  margin: 0.25rem 0 0 0;
}

.icon {
  width: 1.1rem;
  height: 1.1rem;
}

.icon-sm { width: 0.9rem; height: 0.9rem; }
.icon-xs { width: 0.75rem; height: 0.75rem; }

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.card {
  background-color: #161b22;
  border: 1px solid #30363d;
  border-radius: 8px;
  overflow: hidden;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1rem;
  margin-bottom: 2rem;
}

.metric-card {
  padding: 1.25rem;
}

.metric-label {
  font-size: 0.75rem;
  color: #8b949e;
  margin-bottom: 0.5rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.metric-value {
  font-size: 1.5rem;
  font-weight: 600;
  color: #f0f6fc;
  margin-bottom: 0.5rem;
}

.metric-sub {
  font-size: 0.75rem;
  color: #484f58;
}

.sub-label {
  margin-right: 0.25rem;
}

.alert {
  padding: 1rem;
  border-radius: 6px;
  margin-bottom: 1.5rem;
  border-left: 4px solid;
}

.error-alert {
  background-color: #2a1215;
  border-color: #f85149;
  color: #ff7b72;
}

.alert-title {
  font-weight: 600;
  margin-bottom: 0.25rem;
}

.alert-desc {
  font-size: 0.875rem;
}

.account-card {
  margin-bottom: 1.5rem;
}

.account-header {
  padding: 1rem 1.5rem;
  border-bottom: 1px solid #30363d;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
}

.label-xs {
  font-size: 0.65rem;
  color: #8b949e;
  text-transform: uppercase;
}

.account-name {
  font-size: 1.25rem;
  margin: 0.25rem 0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #f0f6fc;
}

.account-summary-text {
  font-size: 0.875rem;
  color: #8b949e;
}

.account-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.status-badges {
  display: flex;
  gap: 0.4rem;
}

.badge-status {
  font-size: 0.7rem;
  padding: 0.1rem 0.4rem;
  border-radius: 12px;
  font-weight: 500;
}

.badge-status.active { background-color: rgba(63, 185, 80, 0.1); color: #3fb950; }
.badge-status.inactive { background-color: rgba(248, 81, 73, 0.1); color: #f85149; }
.badge-status.warn { background-color: rgba(210, 153, 34, 0.1); color: #d29922; }

.summary-grid-compact {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  padding: 1rem 1.5rem;
  background-color: #0d1117;
}

.metric-box {
  padding: 0.75rem;
  border-radius: 6px;
  background-color: #161b22;
  border: 1px solid #30363d;
}

.box-label { font-size: 0.7rem; color: #8b949e; }
.box-value { font-size: 1.1rem; font-weight: 600; margin: 0.25rem 0; }
.box-sub { font-size: 0.65rem; color: #484f58; }

.detail-section {
  padding: 0 1.5rem 1.5rem 1.5rem;
}

.detail-table-wrapper {
  margin-top: 1.5rem;
}

.detail-title {
  font-size: 1rem;
  font-weight: 600;
  margin-bottom: 0.75rem;
  color: #f0f6fc;
}

.table-container {
  overflow-x: auto;
  border-radius: 6px;
  border: 1px solid #30363d;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}

.data-table th {
  text-align: left;
  padding: 0.75rem;
  background-color: #21262d;
  color: #8b949e;
  font-weight: 500;
  border-bottom: 1px solid #30363d;
}

.data-table td {
  padding: 0.75rem;
  border-bottom: 1px solid #30363d;
}

.data-table tr:hover {
  background-color: #1c2128;
}

.dropdown {
  position: relative;
}

.dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  z-index: 100;
  min-width: 160px;
  margin-top: 0.25rem;
  background-color: #161b22;
  border: 1px solid #30363d;
  border-radius: 6px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.5);
}

.dropdown-item {
  padding: 0.5rem 1rem;
  cursor: pointer;
  font-size: 0.875rem;
}

.dropdown-item:hover {
  background-color: #1f242c;
  color: #58a6ff;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.4rem 0.8rem;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all 0.2s;
}

.btn-outline {
  background-color: #21262d;
  border-color: #30363d;
  color: #c9d1d9;
}

.btn-outline:hover {
  background-color: #30363d;
  border-color: #8b949e;
}

.btn-active {
  background-color: #1f242c;
  border-color: #58a6ff;
  color: #58a6ff;
}

.btn-sm { padding: 0.25rem 0.5rem; font-size: 0.75rem; }
.btn-xs { padding: 0.15rem 0.4rem; font-size: 0.7rem; }
.btn-text { background: none; border: none; color: #58a6ff; }
.btn-text:hover { text-decoration: underline; }

.badge {
  padding: 0.1rem 0.4rem;
  border-radius: 4px;
  font-size: 0.65rem;
  font-weight: 600;
}

.badge-secondary { background-color: #21262d; border: 1px solid #30363d; color: #8b949e; }

.text-green { color: #3fb950; }
.text-red { color: #f85149; }
.text-muted { color: #484f58; }
.font-bold { font-weight: 600; }
.flex-between { display: flex; justify-content: space-between; align-items: center; }

@media (max-width: 768px) {
  .header { flex-direction: column; gap: 1rem; }
  .account-header { flex-direction: column; align-items: flex-start; }
}
</style>
