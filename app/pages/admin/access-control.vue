<template>
  <div class="access-control-page">
    <div class="container">
      <!-- Header -->
      <div class="page-header">
        <div>
          <h1 class="page-title">Access Control</h1>
          <p class="page-desc">Assign admin privileges to users with quick multi-select controls.</p>
        </div>
        <div class="header-actions">
          <button
            class="btn btn-outline"
            :disabled="saving"
            @click="toggleAllGroups(allGroupsSelected ? 'none' : 'all')"
          >
            {{ allGroupsSelected ? 'Clear all tabs' : 'Select all tabs' }}
          </button>
          <button
            class="btn btn-primary"
            :disabled="!selectedUser || saving"
            @click="savePrivileges"
          >
            <span v-if="saving" class="spinner"></span>
            {{ saving ? 'Saving...' : 'Save privileges' }}
          </button>
        </div>
      </div>

      <!-- Target User Card -->
      <div class="card">
        <div class="card-header-section">
          <h2 class="card-title">Target user</h2>
          <p class="card-desc">Choose a user then toggle which resources they can access.</p>
        </div>
        <div class="card-body">
          <div class="user-select-wrapper">
            <div v-if="loadingUsers" class="skeleton skeleton-input"></div>
            <select v-else v-model="selectedUser" class="select-field">
              <option value="" disabled>Select a user</option>
              <option v-for="user in userOptions" :key="user" :value="user">{{ user }}</option>
            </select>
          </div>

          <div class="separator"></div>

          <!-- Preview -->
          <div class="preview-section">
            <p class="preview-label">Current selection preview</p>
            <div class="badge-groups">
              <BadgeGroup label="Backtest" :values="privileges.backtest" />
              <BadgeGroup label="Futures" :values="privileges.futureAccounts" />
              <BadgeGroup label="Spot" :values="privileges.spotAccounts" />
              <BadgeGroup label="Networks" :values="privileges.networks" />
            </div>
          </div>
        </div>
      </div>

      <!-- Privilege Groups Grid -->
      <div class="privilege-grid">
        <!-- Backtest (manual input) -->
        <div class="card">
          <div class="card-header-section">
            <div class="card-header-row">
              <div>
                <h2 class="card-title">Backtest</h2>
                <p class="card-desc">Manually add backtest user IDs (requested_by).</p>
              </div>
              <span class="badge-count">{{ privileges.backtest.length }} selected</span>
            </div>
          </div>
          <div class="card-body">
            <div class="tag-input-container">
              <div class="tags-list">
                <span v-for="tag in privileges.backtest" :key="tag" class="tag">
                  {{ tag }}
                  <button class="tag-remove" @click="removeBacktestTag(tag)">&times;</button>
                </span>
              </div>
              <div class="tag-input-row">
                <input
                  v-model="backtestInput"
                  type="text"
                  class="input-field"
                  placeholder="Enter user ID and press Enter"
                  @keyup.enter="addBacktestTag"
                />
                <button class="btn btn-sm btn-outline" @click="addBacktestTag" :disabled="!backtestInput.trim()">Add</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Futures Accounts -->
        <PrivilegeGroup
          title="Futures Accounts"
          description="Permit futures accounts by user id."
          :options="futureAccountOptions"
          :selected="privileges.futureAccounts"
          :loading="loadingBinance"
          :all-selected="allFuturesSelected"
          @toggle="(val: string, checked: boolean) => toggleValue('futureAccounts', val, checked)"
          @toggle-all="(mode: 'all' | 'none') => setGroupValues('futureAccounts', mode === 'all' ? futureAccountOptions : [])"
        />

        <!-- Spot Accounts -->
        <PrivilegeGroup
          title="Spot Accounts"
          description="Permit spot accounts by user id."
          :options="spotAccountOptions"
          :selected="privileges.spotAccounts"
          :loading="loadingBinance"
          :all-selected="allSpotSelected"
          @toggle="(val: string, checked: boolean) => toggleValue('spotAccounts', val, checked)"
          @toggle-all="(mode: 'all' | 'none') => setGroupValues('spotAccounts', mode === 'all' ? spotAccountOptions : [])"
        />

        <!-- Networks -->
        <PrivilegeGroup
          title="Networks"
          description="Allow access to trading networks."
          :options="networkOptions"
          :selected="privileges.networks"
          :loading="loadingNetworks"
          :all-selected="allNetworksSelected"
          @toggle="(val: string, checked: boolean) => toggleValue('networks', val, checked)"
          @toggle-all="(mode: 'all' | 'none') => setGroupValues('networks', mode === 'all' ? networkOptions : [])"
        />
      </div>

      <!-- Existing Privileges Overview -->
      <div class="card">
        <div class="card-header-section">
          <h2 class="card-title">Existing privileges</h2>
          <p class="card-desc">Quick view of all users that already have configured privileges.</p>
        </div>
        <div class="card-body">
          <div v-if="loadingUsers || loadingPrivileges" class="skeleton-list">
            <div v-for="i in 4" :key="i" class="skeleton skeleton-row"></div>
          </div>
          <div v-else-if="Object.keys(privilegesByUser).length" class="existing-list">
            <div
              v-for="(value, user) in privilegesByUser"
              :key="user"
              class="existing-item"
            >
              <div class="existing-header">
                <span class="existing-username">{{ user }}</span>
                <span class="badge-count">
                  {{ countEntries(value) }} entries
                </span>
              </div>
              <div class="badge-groups">
                <BadgeGroup label="Backtest" :values="normalizeArray(value?.backtest)" />
                <BadgeGroup label="Futures" :values="normalizeArray(value?.futureAccounts)" />
                <BadgeGroup label="Spot" :values="normalizeArray(value?.spotAccounts)" />
                <BadgeGroup label="Networks" :values="normalizeArray(value?.networks)" />
              </div>
            </div>
          </div>
          <p v-else class="empty-text">No users have privileges configured yet.</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';

interface UserPrivileges {
  backtest: string[];
  futureAccounts: string[];
  spotAccounts: string[];
  networks: string[];
}

type UserPrivilegesMap = Record<string, Partial<UserPrivileges>>;

const EMPTY_PRIVILEGES: UserPrivileges = {
  backtest: [],
  futureAccounts: [],
  spotAccounts: [],
  networks: [],
};

const normalizeArray = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.map(String);
  return [];
};

const normalizePrivileges = (value?: Partial<UserPrivileges>): UserPrivileges => ({
  backtest: normalizeArray(value?.backtest),
  futureAccounts: normalizeArray(value?.futureAccounts),
  spotAccounts: normalizeArray(value?.spotAccounts),
  networks: normalizeArray(value?.networks),
});

const countEntries = (value?: Partial<UserPrivileges>): number => {
  const p = normalizePrivileges(value);
  return p.backtest.length + p.futureAccounts.length + p.spotAccounts.length + p.networks.length;
};

// State
const adminSecret = useState<string>('adminSecret', () => '');
const selectedUser = ref('');
const privileges = ref<UserPrivileges>({ ...EMPTY_PRIVILEGES });
const saving = ref(false);
const backtestInput = ref('');

// Data loading states
const loadingUsers = ref(true);
const loadingPrivileges = ref(true);
const loadingBinance = ref(true);
const loadingNetworks = ref(true);

// Loaded data
const userOptions = ref<string[]>([]);
const privilegesByUser = ref<UserPrivilegesMap>({});
const futureAccountOptions = ref<string[]>([]);
const spotAccountOptions = ref<string[]>([]);
const networkOptions = ref<string[]>([]);

// Computed
const allFuturesSelected = computed(() =>
  futureAccountOptions.value.length > 0 &&
  futureAccountOptions.value.every(item => privileges.value.futureAccounts.includes(item))
);
const allSpotSelected = computed(() =>
  spotAccountOptions.value.length > 0 &&
  spotAccountOptions.value.every(item => privileges.value.spotAccounts.includes(item))
);
const allNetworksSelected = computed(() =>
  networkOptions.value.length > 0 &&
  networkOptions.value.every(item => privileges.value.networks.includes(item))
);
const allGroupsSelected = computed(() =>
  allFuturesSelected.value && allSpotSelected.value && allNetworksSelected.value
);

const getHeaders = () => ({
  'x-admin-secret': adminSecret.value,
});

// Fetch functions
const fetchUsers = async () => {
  loadingUsers.value = true;
  try {
    const res = await $fetch<{ success: boolean; data: { username: string; isAdmin: boolean }[] }>('/api/admin/users', {
      headers: getHeaders(),
    });
    if (res.success) {
      userOptions.value = res.data.map(u => u.username);
    }
  } catch (err) {
    console.error('Failed to fetch users', err);
  } finally {
    loadingUsers.value = false;
  }
};

const fetchAllPrivileges = async () => {
  loadingPrivileges.value = true;
  try {
    const res = await $fetch<{ success: boolean; data: UserPrivilegesMap }>('/api/admin/all-user-privileges', {
      headers: getHeaders(),
    });
    if (res.success) {
      privilegesByUser.value = res.data;
    }
  } catch (err) {
    console.error('Failed to fetch privileges', err);
  } finally {
    loadingPrivileges.value = false;
  }
};

const fetchBinanceUserIds = async () => {
  loadingBinance.value = true;
  try {
    const res = await $fetch<{ success: boolean; data: { future: string[]; spot: string[] } }>('/api/admin/binance-user-ids', {
      headers: getHeaders(),
    });
    if (res.success) {
      futureAccountOptions.value = res.data.future;
      spotAccountOptions.value = res.data.spot;
    }
  } catch (err) {
    console.error('Failed to fetch binance user IDs', err);
  } finally {
    loadingBinance.value = false;
  }
};

const fetchNetworks = async () => {
  loadingNetworks.value = true;
  try {
    const res = await $fetch<{ success: boolean; data: { id: string; name: string }[] }>('/api/v1/quant-scripts/networks');
    if (res.success) {
      networkOptions.value = res.data.map(n => n.id);
    }
  } catch (err) {
    console.error('Failed to fetch networks', err);
  } finally {
    loadingNetworks.value = false;
  }
};

// Watch selected user
watch(selectedUser, (user) => {
  if (!user) return;
  const existing = privilegesByUser.value[user];
  privileges.value = normalizePrivileges(existing);
});

// Auto-select first user
watch(userOptions, (options) => {
  if (!selectedUser.value && options.length) {
    selectedUser.value = options[0] ?? '';
  }
});

// Toggle functions
const toggleValue = (
  key: 'futureAccounts' | 'spotAccounts' | 'networks',
  value: string,
  checked: boolean,
) => {
  const current = new Set(privileges.value[key]);
  if (checked) current.add(value);
  else current.delete(value);
  privileges.value[key] = Array.from(current);
};

const setGroupValues = (
  key: 'futureAccounts' | 'spotAccounts' | 'networks',
  values: string[],
) => {
  privileges.value[key] = values;
};

const toggleAllGroups = (mode: 'all' | 'none') => {
  privileges.value.futureAccounts = mode === 'all' ? [...futureAccountOptions.value] : [];
  privileges.value.spotAccounts = mode === 'all' ? [...spotAccountOptions.value] : [];
  privileges.value.networks = mode === 'all' ? [...networkOptions.value] : [];
};

// Backtest tag management
const addBacktestTag = () => {
  const val = backtestInput.value.trim();
  if (val && !privileges.value.backtest.includes(val)) {
    privileges.value.backtest.push(val);
  }
  backtestInput.value = '';
};

const removeBacktestTag = (tag: string) => {
  privileges.value.backtest = privileges.value.backtest.filter(t => t !== tag);
};

// Save
const savePrivileges = async () => {
  if (!selectedUser.value) return;
  saving.value = true;
  try {
    await $fetch('/api/admin/user-privileges', {
      method: 'PUT',
      headers: getHeaders(),
      body: {
        username: selectedUser.value,
        privileges: privileges.value,
      },
    });
    await fetchAllPrivileges();
    alert(`Privileges updated for ${selectedUser.value}`);
  } catch (err) {
    console.error('Failed to update privileges', err);
    alert('Failed to update privileges. Please retry.');
  } finally {
    saving.value = false;
  }
};

onMounted(() => {
  if (!adminSecret.value) {
    navigateTo('/admin');
    return;
  }
  fetchUsers();
  fetchAllPrivileges();
  fetchBinanceUserIds();
  fetchNetworks();
});
</script>


<style scoped>
.access-control-page {
  background-color: #1C1C1E;
  padding: 2rem;
  min-height: 100vh;
}

.container {
  max-width: 72rem;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

/* Page Header */
.page-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.page-title {
  font-size: 1.5rem;
  font-weight: 600;
  color: white;
}

.page-desc {
  font-size: 0.875rem;
  color: #9CABBA;
  margin-top: 0.25rem;
}

.header-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}

/* Card */
.card {
  background-color: #2C2C2E;
  border: 1px solid #3A3A3C;
  border-radius: 0.5rem;
  overflow: hidden;
}

.card-header-section {
  padding: 1.25rem 1.5rem 0.75rem;
}

.card-header-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.card-header-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.card-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: white;
}

.card-desc {
  font-size: 0.8125rem;
  color: #9CABBA;
  margin-top: 0.25rem;
}

.card-body {
  padding: 0.75rem 1.5rem 1.25rem;
}

/* Select */
.user-select-wrapper {
  max-width: 24rem;
}

.select-field {
  width: 100%;
  background-color: #1C1C1E;
  border: 1px solid #3A3A3C;
  border-radius: 0.375rem;
  color: white;
  padding: 0.5rem 0.75rem;
  font-size: 0.9375rem;
  outline: none;
}

.select-field:focus {
  border-color: #4F46E5;
}

/* Separator */
.separator {
  height: 1px;
  background-color: #3A3A3C;
  margin: 1rem 0;
}

/* Preview */
.preview-section {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.preview-label {
  font-size: 0.8125rem;
  color: #9CABBA;
}

/* Badge groups */
.badge-groups {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.badge-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.badge-group-label {
  font-size: 0.6875rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #9CABBA;
}

.badge {
  display: inline-block;
  padding: 0.125rem 0.5rem;
  border-radius: 0.25rem;
  font-size: 0.75rem;
  background-color: #1C1C1E;
  color: white;
  border: 1px solid #3A3A3C;
}

.badge-none {
  font-size: 0.75rem;
  color: #6B7280;
}

.badge-count {
  display: inline-block;
  padding: 0.125rem 0.5rem;
  border-radius: 0.25rem;
  font-size: 0.75rem;
  background-color: #1C1C1E;
  color: white;
  border: 1px solid #3A3A3C;
  white-space: nowrap;
}

/* Buttons */
.btn {
  padding: 0.5rem 1rem;
  border-radius: 0.375rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
  font-size: 0.875rem;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background-color: #4F46E5;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background-color: #4338CA;
}

.btn-outline {
  background-color: #1C1C1E;
  border: 1px solid #3A3A3C;
  color: white;
}

.btn-outline:hover:not(:disabled) {
  background-color: #2A2A2E;
}

.btn-sm {
  padding: 0.25rem 0.75rem;
  font-size: 0.8125rem;
}

/* Tag input (Backtest) */
.tag-input-container {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.tags-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.tag {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  font-size: 0.8125rem;
  background-color: #1C1C1E;
  color: white;
  border: 1px solid #4F46E5;
}

.tag-remove {
  background: none;
  border: none;
  color: #9CABBA;
  cursor: pointer;
  font-size: 1rem;
  padding: 0 0.125rem;
  line-height: 1;
}

.tag-remove:hover {
  color: #F87171;
}

.tag-input-row {
  display: flex;
  gap: 0.5rem;
}

.input-field {
  flex: 1;
  background-color: #1C1C1E;
  border: 1px solid #3A3A3C;
  border-radius: 0.375rem;
  color: white;
  padding: 0.5rem 0.75rem;
  font-size: 0.875rem;
  outline: none;
}

.input-field:focus {
  border-color: #4F46E5;
}

/* Checkbox grid */
.privilege-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
}

@media (min-width: 1024px) {
  .privilege-grid {
    grid-template-columns: 1fr 1fr;
  }
}

.checkbox-grid {
  display: grid;
  gap: 0.5rem;
  grid-template-columns: 1fr;
}

@media (min-width: 640px) {
  .checkbox-grid {
    grid-template-columns: 1fr 1fr;
  }
}

.checkbox-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  border-radius: 0.5rem;
  border: 1px solid #3A3A3C;
  background-color: #1C1C1E;
  padding: 0.5rem 0.75rem;
  cursor: pointer;
  transition: border-color 0.2s;
}

.checkbox-item:hover {
  border-color: #4F46E5;
}

.checkbox-item-checked {
  border-color: #4F46E5;
  box-shadow: 0 0 0 1px rgba(79, 70, 229, 0.4);
}

.checkbox-input {
  accent-color: #4F46E5;
  width: 1rem;
  height: 1rem;
}

.checkbox-label {
  font-size: 0.875rem;
  color: white;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Skeleton */
.skeleton {
  background: linear-gradient(90deg, #2A2A2E 25%, #3A3A3C 50%, #2A2A2E 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: 0.375rem;
}

.skeleton-input {
  height: 2.5rem;
  width: 100%;
}

.skeleton-row {
  height: 3rem;
}

.skeleton-checkbox {
  height: 2.5rem;
}

.skeleton-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.skeleton-grid {
  display: grid;
  gap: 0.5rem;
}

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

/* Existing privileges */
.existing-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.existing-item {
  border-radius: 0.5rem;
  border: 1px solid #3A3A3C;
  background-color: #1C1C1E;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.existing-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.existing-username {
  font-weight: 600;
  color: white;
}

.empty-text {
  font-size: 0.875rem;
  color: #9CABBA;
}

/* Spinner */
.spinner {
  display: inline-block;
  width: 1rem;
  height: 1rem;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
