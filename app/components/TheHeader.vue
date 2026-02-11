<template>
  <header class="main-header">
    <div class="header-container">
      <div class="header-logo" @click="navigateTo('/BinanceAccounts')">
        <LayoutDashboard class="logo-icon" />
        <span class="logo-text">Trade Dash</span>
      </div>
      
      <nav class="header-nav">
        <template v-for="link in navLinks" :key="link.to">
          <NuxtLink :to="link.to" class="nav-link" active-class="active-link">
            <component :is="link.icon" class="nav-icon" />
            <span>{{ link.label }}</span>
          </NuxtLink>
        </template>
      </nav>

      <div class="header-actions">
        <div v-if="username" class="user-info">
          <User class="user-icon" />
          <span class="username">{{ displayName }}</span>
          <button @click="handleLogout" class="logout-btn" title="Logout">
            <LogOut class="logout-icon" />
          </button>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { 
  LayoutDashboard, 
  CreditCard, 
  BarChart3, 
  Settings, 
  Terminal, 
  ShieldAlert,
  Zap,
  FileText,
  User,
  LogOut
} from 'lucide-vue-next';
import { useUserPermissions } from '~/composables/useUserPermissions';

const { 
  username,
  isAdmin,
  hasAccountsAccess, 
  hasPositionsAccess, 
  hasQuantScriptsAccess, 
  hasStrategiesAccess, 
  hasRiskStatusAccess,
  hasAccessControlAccess,
  hasBacktestAccess
} = useUserPermissions();

const displayName = computed(() => isAdmin.value ? 'Admin' : username.value);

const handleLogout = () => {
  const accessToken = useCookie('accessToken');
  accessToken.value = null;
  navigateTo('/auth/login');
};

const ALL_NAV_LINKS = [
  { to: '/BinanceAccounts', label: 'Accounts', icon: CreditCard, check: hasAccountsAccess },
  { to: '/QuantTradeScripts', label: 'Scripts', icon: Terminal, check: hasQuantScriptsAccess },
  { to: '/FuturesStrategies', label: 'Strategies', icon: Zap, check: hasStrategiesAccess },
  { to: '/RiskStatus', label: 'Risk', icon: ShieldAlert, check: hasRiskStatusAccess },
  { to: '/backtest-report', label: 'Reports', icon: FileText, check: hasBacktestAccess },
  { to: '/admin', label: 'Admin', icon: Settings, check: hasAccessControlAccess },
];

const navLinks = computed(() => {
  return ALL_NAV_LINKS.filter(link => link.check());
});
</script>

<style scoped>
.main-header {
  background-color: #161b22;
  border-bottom: 1px solid #30363d;
  color: #c9d1d9;
  position: sticky;
  top: 0;
  z-index: 1000;
  backdrop-filter: blur(8px);
  background-color: rgba(22, 27, 34, 0.8);
}

.header-container {
  max-width: 1400px;
  margin: 0 auto;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1.5rem;
}

.header-logo {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  cursor: pointer;
}

.logo-icon {
  width: 1.5rem;
  height: 1.5rem;
  color: #58a6ff;
}

.logo-text {
  font-size: 1.25rem;
  font-weight: 700;
  color: #f0f6fc;
  letter-spacing: -0.025em;
}

.header-nav {
  display: flex;
  gap: 1rem;
}

.nav-link {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border-radius: 6px;
  color: #8b949e;
  text-decoration: none;
  font-size: 0.875rem;
  font-weight: 500;
  transition: all 0.2s;
}

.nav-link:hover {
  background-color: #21262d;
  color: #f0f6fc;
}

.active-link {
  color: #58a6ff;
  background-color: rgba(31, 38, 48, 0.5);
}

.nav-icon {
  width: 1.1rem;
  height: 1.1rem;
}

@media (max-width: 640px) {
  .logo-text {
    display: none;
  }
}

.user-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.25rem 0.75rem;
  background-color: #21262d;
  border-radius: 20px;
  border: 1px solid #30363d;
}

.user-icon {
  width: 1rem;
  height: 1rem;
  color: #8b949e;
}

.username {
  font-size: 0.875rem;
  color: #c9d1d9;
  font-weight: 500;
}

.logout-btn {
  background: none;
  border: none;
  color: #8b949e;
  cursor: pointer;
  display: flex;
  align-items: center;
  padding: 0.25rem;
  border-radius: 4px;
  transition: all 0.2s;
}

.logout-btn:hover {
  color: #ff7b72;
  background-color: rgba(248, 81, 73, 0.1);
}

.logout-icon {
  width: 1rem;
  height: 1rem;
}
</style>
