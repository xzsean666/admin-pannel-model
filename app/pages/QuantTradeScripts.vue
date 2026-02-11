<template>
  <div class="quant-scripts-page">
    <div class="page-container p-4">
      <!-- Header Section -->
      <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 class="text-2xl font-bold text-primary flex items-center gap-2">
            <Play class="icon-md" />
            QuantTrade Scripts
          </h1>
          <p class="text-sm text-muted">Manage and monitor your quantitative trading strategies across networks.</p>
        </div>

        <div class="flex items-center gap-3">
          <div class="flex items-center gap-2 bg-dark rounded-md px-3 py-1.5 border border-gray">
            <span class="text-xs text-muted">Network:</span>
            <Select 
              v-model="selectedNetworkId" 
              :options="networks" 
              optionLabel="name" 
              optionValue="id" 
              class="w-40 border-none bg-transparent"
              @change="refreshData"
            />
          </div>
          
          <Button 
            icon="pi pi-play" 
            label="Run Strategy" 
            severity="success" 
            @click="openRunStrategy"
          />
          
          <div class="flex items-center gap-2">
            <div v-if="isRefreshing" class="flex items-center gap-1.25 text-xs text-muted px-2 py-1 bg-dark-secondary rounded border border-gray">
              <i class="pi pi-spin pi-spinner text-xs"></i>
              <span>Syncing...</span>
            </div>
            <Button 
              icon="pi pi-refresh" 
              label="Refresh" 
              outlined
              :loading="isLoading || isRefreshing"
              @click="refreshData"
            />
          </div>
        </div>
      </div>

      <!-- Active Runs Card -->
      <Card class="mb-6 shadow-sm border-gray overflow-hidden">
        <template #title>
          <div class="flex justify-between items-center">
            <div class="flex items-center gap-2">
              <span class="text-lg font-semibold">Active Runs</span>
              <Badge :value="activeRuns.length" severity="success" />
            </div>
            <Button 
              v-if="activeRuns.length > 0"
              icon="pi pi-stop-circle" 
              label="Stop All" 
              severity="danger" 
              outlined 
              size="small"
              @click="confirmStopAll"
            />
          </div>
        </template>
        <template #subtitle>
          Currently running strategies on {{ selectedNetworkName }}
        </template>
        <template #content>
          <DataTable 
            :value="activeRuns" 
            :loading="isLoading && activeRuns.length === 0"
            stripedRows 
            responsiveLayout="scroll"
            class="p-datatable-sm"
          >
            <template #empty>No active runs found.</template>
            <Column field="status" header="Status">
              <template #body="slotProps">
                <Tag value="RUNNING" severity="success" rounded />
              </template>
            </Column>
            <Column field="run_id" header="Run ID">
              <template #body="slotProps">
                <span class="font-mono text-xs opacity-80">{{ slotProps.data.run_id }}</span>
              </template>
            </Column>
            <Column header="Script / Command">
              <template #body="slotProps">
                <span class="font-mono text-xs max-w-md truncate block" :title="getRunScriptLabel(slotProps.data)">
                  {{ getRunScriptLabel(slotProps.data) }}
                </span>
              </template>
            </Column>
            <Column header="Actions" class="text-right">
              <template #body="slotProps">
                <div class="flex justify-end gap-2">
                  <Button icon="pi pi-info-circle" outlined size="small" @click="showRunDetails(slotProps.data.run_id)" />
                  <Button icon="pi pi-stop" severity="danger" outlined size="small" @click="stopRun(slotProps.data.run_id)" />
                </div>
              </template>
            </Column>
          </DataTable>
        </template>
      </Card>

      <!-- Run History Card -->
      <Card class="shadow-sm border-gray overflow-hidden">
        <template #title>
          <div class="flex justify-between items-center">
            <span class="text-lg font-semibold">Run History</span>
            <span class="p-input-icon-left">
              <i class="pi pi-search text-muted" />
              <InputText v-model="searchQuery" placeholder="Search history..." class="p-inputtext-sm" />
            </span>
          </div>
        </template>
        <template #subtitle>
          Past runs on {{ selectedNetworkName }}
        </template>
        <template #content>
          <DataTable 
            :value="filteredHistory" 
            :loading="isLoading && allRuns.length === 0"
            stripedRows 
            paginator 
            :rows="10"
            responsiveLayout="scroll"
            class="p-datatable-sm"
            @row-click="e => showRunDetails(e.data.run_id)"
            rowHover
          >
            <template #empty>No history found.</template>
            <Column field="status" header="Status">
              <template #body="slotProps">
                <Tag :value="slotProps.data.status || 'FINISHED'" :severity="getPrimeSeverity(slotProps.data.status)" rounded />
              </template>
            </Column>
            <Column field="run_id" header="Run ID">
              <template #body="slotProps">
                <span class="font-mono text-xs opacity-80">{{ slotProps.data.run_id }}</span>
              </template>
            </Column>
            <Column header="Command">
              <template #body="slotProps">
                <span class="font-mono text-xs max-w-lg truncate block">
                  {{ getRunScriptLabel(slotProps.data) }}
                </span>
              </template>
            </Column>
            <Column header="Actions" class="text-right">
              <template #body="slotProps">
                <Button icon="pi pi-info-circle" text size="small" @click.stop="showRunDetails(slotProps.data.run_id)" />
              </template>
            </Column>
          </DataTable>
        </template>
      </Card>

      <!-- Run Strategy Modal -->
      <Dialog v-model:visible="showRunModal" header="Run Strategy" :modal="true" class="p-fluid w-full max-w-lg">
        <div class="flex flex-col gap-4 py-2">
          <div class="flex flex-col gap-2">
            <label for="runer" class="text-sm font-semibold text-muted font-sans uppercase tracking-wider">Runner Script (runer)</label>
            <FileUpload 
              mode="basic" 
              name="runer" 
              accept=".py,.js,.sh" 
              :maxFileSize="1000000" 
              @select="e => runerFile = e.files[0]" 
              chooseLabel="Select Runner"
              class="w-full"
            />
            <div v-if="runerFile" class="text-xs text-green flex items-center gap-1.25">
              <Check class="icon-xs" />
              <span>{{ runerFile.name }} selected</span>
            </div>
          </div>

          <div class="flex flex-col gap-2">
            <label for="strategies" class="text-sm font-semibold text-muted font-sans uppercase tracking-wider">Strategy Files (strategies)</label>
            <FileUpload 
              mode="basic" 
              name="strategies" 
              accept=".py,.zip,.tar.gz" 
              :maxFileSize="10000000" 
              @select="e => strategiesFile = e.files[0]" 
              chooseLabel="Select Strategies"
              class="w-full"
            />
            <div v-if="strategiesFile" class="text-xs text-green flex items-center gap-1.25">
              <Check class="icon-xs" />
              <span>{{ strategiesFile.name }} selected</span>
            </div>
          </div>
        </div>
        <template #footer>
          <div class="flex justify-end gap-2">
            <Button label="Cancel" outlined severity="secondary" @click="showRunModal = false" />
            <Button label="Analyze & Run" icon="pi pi-search" :disabled="!runerFile || !strategiesFile" @click="validateAndRun" />
          </div>
        </template>
      </Dialog>

      <!-- Script Analysis / Validation Modal -->
      <Dialog v-model:visible="showValidationModal" header="Script Analysis Results" :modal="true" class="p-fluid w-full max-w-2xl">
        <div v-if="validationResult" class="flex flex-col gap-4 py-2">
          <div :class="['p-4 rounded border flex items-start gap-3', validationResult.isValid ? 'bg-green/10 border-green/20' : 'bg-red/10 border-red/20']">
            <Check v-if="validationResult.isValid" class="icon-md text-green mt-0.5" />
            <AlertTriangle v-else class="icon-md text-red mt-0.5" />
            <div>
              <div class="font-bold text-lg mb-1">{{ validationResult.isValid ? 'Validation Passed' : 'Validation Failed' }}</div>
              <p class="text-sm text-muted">
                {{ validationResult.isValid ? 'Your scripts are analyzed and ready to run.' : 'Please fix the issues below before running.' }}
              </p>
            </div>
          </div>

          <div v-if="validationResult.detectedUser" class="bg-dark rounded p-3 border border-gray flex-between">
            <span class="text-xs text-muted uppercase font-semibold">Detected User Context</span>
            <code class="text-xs text-primary bg-primary/10 px-2 py-0.5 rounded">{{ validationResult.detectedUser }}</code>
          </div>

          <div class="flex flex-col gap-2">
            <div class="flex justify-between items-center px-1">
              <span class="text-xs text-muted font-bold uppercase tracking-wider">Required Variables (Total: {{ validationResult.variables.length }})</span>
              <Badge :value="validationResult.variables.length" severity="secondary" />
            </div>
            
            <div class="vars-list-container max-h-60 overflow-y-auto border border-gray rounded bg-black">
              <div v-for="v in validationResult.variables" :key="v.name" :class="['flex-between p-3 border-b border-gray last:border-none', v.error ? 'bg-red/5' : '']">
                <div class="flex flex-col gap-1">
                  <code class="text-xs font-bold text-yellow">{{ v.name }}</code>
                  <span v-if="v.error" class="text-[0.65rem] text-red uppercase font-semibold tracking-tighter">{{ v.reason }}</span>
                </div>
                <div class="flex items-center gap-2">
                  <Tag v-if="v.error" value="MISSING" severity="danger" size="small" />
                  <Tag v-else value="FOUND" severity="success" size="small" />
                </div>
              </div>
              <div v-if="validationResult.variables.length === 0" class="p-6 text-center text-muted italic text-xs">
                No environment variables required.
              </div>
            </div>
          </div>
        </div>
        <template #footer>
          <div class="flex justify-end gap-2">
            <Button label="Cancel" outlined severity="secondary" @click="showValidationModal = false" />
            <Button label="Confirm & Start Run" icon="pi pi-bolt" :disabled="!validationResult?.isValid" @click="confirmRun" />
          </div>
        </template>
      </Dialog>

      <!-- Details Modal -->
      <Dialog 
        v-model:visible="showDetailsModal" 
        :header="'Run Details' + (runDetails ? ' - ' + runDetails.run_id : '')" 
        :modal="true" 
        class="p-fluid w-full max-w-6xl h-[90vh]"
        @hide="selectedRunId = null"
      >
        <div class="flex flex-col h-full overflow-hidden p-0">
          <div v-if="detailsLoading" class="center-content flex-1">
            <div class="flex flex-col items-center gap-2">
              <i class="pi pi-spin pi-spinner text-2xl text-primary"></i>
              <span class="text-xs text-muted">Fetching details...</span>
            </div>
          </div>
          <div v-else-if="runDetails" class="flex flex-col h-full overflow-hidden">
            <!-- Summary Grid -->
            <div class="details-top p-6 bg-dark border-b border-gray">
              <div class="grid grid-cols-4 gap-y-6 gap-x-8">
                <div class="info-group">
                  <label>Run ID</label>
                  <div class="value font-mono text-primary text-xs">{{ runDetails.run_id }}</div>
                </div>
                <div class="info-group">
                  <label>Network</label>
                  <div class="value">{{ selectedNetworkName }}</div>
                </div>
                <div class="info-group col-span-2">
                  <label>Script / command</label>
                  <div class="value font-mono text-xs text-yellow break-all">{{ getRunScriptLabel(runDetails) }}</div>
                </div>
                
                <div class="info-group">
                  <label>Working Directory</label>
                  <div class="value text-xs truncate" :title="runDetails.cwd">{{ runDetails.cwd || '-' }}</div>
                </div>
                <div class="info-group">
                  <label>Environment</label>
                  <div class="value text-xs">{{ runDetails.env || 'Default' }}</div>
                </div>
                <div class="info-group">
                  <label>Start Balance</label>
                  <div class="value text-xs">{{ runDetails.start_balance || '-' }}</div>
                </div>
                <div class="info-group">
                  <label>Trader ID</label>
                  <div class="value text-xs">{{ runDetails.trader_id || '-' }}</div>
                </div>
              </div>
            </div>

            <!-- Log Section -->
            <div class="flex-1 flex flex-col overflow-hidden bg-black">
              <div class="log-toolbar flex justify-between items-center px-6 py-2 bg-dark-secondary border-b border-gray">
                <div class="flex items-center gap-4">
                  <div class="flex items-center gap-2">
                    <i class="pi pi-terminal text-muted" />
                    <span class="text-[0.65rem] font-bold uppercase tracking-widest text-muted">Console Output</span>
                  </div>
                  <div class="h-4 w-px bg-gray"></div>
                  <Select v-model="logStream" :options="['stdout', 'stderr']" class="p-inputtext-sm bg-black border-none" @change="fetchLogs" />
                  <Select 
                    v-model="logTailLines" 
                    :options="[100, 500, 1000, 5000]" 
                    class="p-inputtext-sm bg-black border-none" 
                    @change="fetchLogs" 
                  />
                </div>
                <div class="flex items-center gap-4">
                  <div class="flex items-center gap-2">
                    <Checkbox v-model="autoScroll" :binary="true" inputId="autoScroll" />
                    <label for="autoScroll" class="text-xs text-muted cursor-pointer">Auto-scroll</label>
                  </div>
                  <div class="h-4 w-px bg-gray"></div>
                  <Button icon="pi pi-download" label="Download" text size="small" @click="downloadLogs" />
                  <Button icon="pi pi-refresh" label="Refresh" text size="small" @click="fetchLogs" />
                </div>
              </div>
              
              <div 
                ref="logContainer"
                class="log-viewer flex-1 p-6 font-mono text-[13px] leading-relaxed overflow-auto text-log custom-scrollbar bg-black"
              >
                <div v-if="logs" class="log-content whitespace-pre-wrap break-all">{{ logs }}</div>
                <div v-else class="center-content h-full">
                  <div class="flex flex-col items-center gap-3 text-muted">
                    <i class="pi pi-info-circle opacity-20 text-3xl" />
                    <span class="text-sm italic">No output recorded for this stream.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="center-content flex-1">
            <div class="text-center">
              <p class="text-red mb-3">Failed to load run details.</p>
              <Button label="Retry" icon="pi pi-refresh" outlined size="small" @click="showRunDetails(selectedRunId!)" />
            </div>
          </div>
        </div>
      </Dialog>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue';
import { Play, RefreshCw, Square, Check, X, Search, Loader2, AlertTriangle, Download } from 'lucide-vue-next';
import { analyzeScript } from '../helpers/scriptAnalysis';

// State
interface Network {
  id: string;
  name: string;
}

interface Run {
  run_id: string;
  status?: string;
  state?: string;
  script?: string;
  argv?: string[];
  env?: string;
  cwd?: string;
  [key: string]: any;
}

const networks = ref<Network[]>([]);
const selectedNetworkId = ref('');
const isLoading = ref(false);
const isRefreshing = ref(false);
const activeRuns = ref<Run[]>([]);
const allRuns = ref<Run[]>([]);
const searchQuery = ref('');

// Run Modal State
const showRunModal = ref(false);
const runerFile = ref<File | null>(null);
const strategiesFile = ref<File | null>(null);

// Validation State
const showValidationModal = ref(false);
const validationResult = ref<any>(null);

// Details State
const selectedRunId = ref<string | null>(null);
const showDetailsModal = ref(false);
const runDetails = ref<Run | null>(null);
const detailsLoading = ref(false);
const logStream = ref('stdout');
const logTailLines = ref(200);
const logs = ref('');
const isDownloading = ref(false);
const logContainer = ref<HTMLElement | null>(null);
const autoScroll = ref(true);

const scrollToBottom = async () => {
  if (autoScroll.value && logContainer.value) {
    await nextTick();
    logContainer.value.scrollTop = logContainer.value.scrollHeight;
  }
};

const selectedNetworkName = computed(() => {
  const net = networks.value.find(n => n.id === selectedNetworkId.value);
  return net ? net.name : '-';
});

const historyRuns = computed(() => {
  const activeIds = new Set((activeRuns.value || []).map(r => r.run_id));
  return (allRuns.value || []).filter(r => !activeIds.has(r.run_id)).reverse();
});

const filteredHistory = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  const history = historyRuns.value || [];
  if (!q) return history;
  return history.filter(r => 
    r.run_id?.toLowerCase().includes(q) || 
    getRunScriptLabel(r).toLowerCase().includes(q)
  );
});

// APIs
const fetchNetworks = async () => {
  try {
    const res = await $fetch<any>('/api/v1/quant-scripts/networks');
    networks.value = res.data || [];
    const firstNetwork = networks.value[0];
    if (firstNetwork) {
      selectedNetworkId.value = firstNetwork.id;
    }
  } catch (err) {
    console.error('Failed to fetch networks', err);
  }
};

const proxyRequest = async (endpoint: string, method: string = 'POST', data: any = null, params: any = null) => {
  const result = await $fetch<any>('/api/v1/quant-scripts/proxy', {
    method: 'POST',
    body: {
      networkId: selectedNetworkId.value,
      method,
      endpoint,
      data,
      params
    }
  });
  return result;
};

const refreshData = async () => {
  if (!selectedNetworkId.value) return;
  
  // Only show full loading if no data exists
  const hasData = activeRuns.value.length > 0 || allRuns.value.length > 0;
  if (!hasData) {
    isLoading.value = true;
  } else {
    isRefreshing.value = true;
  }

  try {
    const [activeRes, allRes] = await Promise.all([
      proxyRequest('/runs/active', 'GET'),
      proxyRequest('/runs', 'GET')
    ]);
    activeRuns.value = activeRes.data?.runs || [];
    allRuns.value = allRes.data?.runs || [];
  } catch (err) {
    console.error('Failed to refresh data', err);
  } finally {
    isLoading.value = false;
    isRefreshing.value = false;
  }
};

const getRunScriptLabel = (run: Run) => {
  if (run.script) return run.script;
  if (run.argv && Array.isArray(run.argv) && run.argv.length > 0) return run.argv.join(' ');
  return '-';
};

const getRunStatus = (run: Run) => {
  return run.status || run.state || '-';
};

const getPrimeSeverity = (status?: string) => {
  if (!status) return 'secondary';
  const s = status.toLowerCase();
  if (s.includes('fail') || s.includes('error')) return 'danger';
  if (s.includes('stop') || s.includes('finish') || s.includes('exit')) return 'secondary';
  if (s.includes('run')) return 'success';
  return 'warn';
};

const getStatusBadgeClass = (status: string | undefined) => {
  if (!status) return 'badge-secondary';
  const s = status.toLowerCase();
  if (s.includes('fail') || s.includes('error')) return 'badge-danger';
  if (s.includes('stop') || s.includes('finish') || s.includes('exit')) return 'badge-secondary';
  return 'badge-warning';
};

// Actions
const openRunStrategy = () => {
  runerFile.value = null;
  strategiesFile.value = null;
  showRunModal.value = true;
};

/**
 * Validates scripts before running
 */
const validateAndRun = async () => {
  if (!runerFile.value) return;
  const content = await runerFile.value.text();
  validationResult.value = await analyzeScript(content);
  showRunModal.value = false;
  showValidationModal.value = true;
};

const handleRunerChange = (e: Event) => {
  const target = e.target as HTMLInputElement;
  runerFile.value = target.files?.[0] || null;
};

const handleStrategiesChange = (e: Event) => {
  const target = e.target as HTMLInputElement;
  strategiesFile.value = target.files?.[0] || null;
};

const confirmRun = async () => {
  if (!runerFile.value || !strategiesFile.value) return;
  
  const formData = new FormData();
  formData.append('networkId', selectedNetworkId.value);
  formData.append('runer', runerFile.value);
  formData.append('strategies', strategiesFile.value);

  try {
    const res = await $fetch<any>('/api/v1/quant-scripts/run-strategy', {
      method: 'POST',
      body: formData
    });
    
    if (res.success) {
      showValidationModal.value = false;
      showRunModal.value = false;
      refreshData();
    }
  } catch (err: any) {
    alert('Failed to start strategy: ' + err.message);
  }
};

const stopRun = async (runId: string) => {
  if (!confirm('Are you sure you want to stop this run?')) return;
  try {
    await proxyRequest(`/runs/${runId}/stop`, 'POST');
    refreshData();
  } catch (err: any) {
    alert('Failed to stop run: ' + err.message);
  }
};

const confirmStopAll = async () => {
  if (!confirm('Are you sure you want to stop ALL active runs?')) return;
  try {
    await proxyRequest('/runs/stop_all', 'POST');
    refreshData();
  } catch (err: any) {
    alert('Failed to stop all runs: ' + err.message);
  }
};

const showRunDetails = async (runId: string) => {
  selectedRunId.value = runId;
  showDetailsModal.value = true;
  detailsLoading.value = true;
  runDetails.value = null;
  logs.value = '';
  
  try {
    const res = await proxyRequest(`/runs/${runId}`, 'GET');
    runDetails.value = res.data;
    await fetchLogs();
    scrollToBottom();
  } catch (err) {
    console.error('Failed to fetch details', err);
  } finally {
    detailsLoading.value = false;
  }
};

const fetchLogs = async () => {
  if (!selectedRunId.value) return;
  try {
    const res = await proxyRequest(`/runs/${selectedRunId.value}/logs`, 'GET', null, {
      stream: logStream.value,
      tail_lines: logTailLines.value
    });
    let content = res.data?.[logStream.value] || res.data?.data || '';
    if (typeof content === 'string') {
      content = content.replace(/\\n/g, '\n');
    }
    logs.value = content;
    scrollToBottom();
  } catch (err) {
    console.error('Failed to fetch logs', err);
  }
};

const downloadLogs = async () => {
  if (!selectedRunId.value) return;
  isDownloading.value = true;
  try {
    const res = await proxyRequest(`/runs/${selectedRunId.value}/logs`, 'GET', null, {
      stream: logStream.value,
      tail_lines: 1000000
    });
    const content = res.data?.[logStream.value] || res.data?.data || '';
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedRunId.value}_${logStream.value}.log`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } catch (err: any) {
    alert('Download failed: ' + err.message);
  } finally {
    isDownloading.value = false;
  }
};

// polling
let pollTimer: any = null;
onMounted(async () => {
  await fetchNetworks();
  await refreshData();
  pollTimer = setInterval(refreshData, 5000);
});

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer);
});
</script>

<style scoped>
.quant-scripts-page {
  background-color: #0d1117;
  color: #c9d1d9;
  min-height: 100vh;
}

/* PrimeVue Component Overrides - Force Dark Theme */
:deep(.p-card) {
  background-color: #161b22;
  border: 1px solid #30363d;
  color: #c9d1d9;
  box-shadow: none;
}

:deep(.p-card-title) {
  color: #f0f6fc;
  font-size: 1.125rem;
}

:deep(.p-card-subtitle) {
  color: #8b949e;
}

:deep(.p-datatable) {
  background-color: transparent;
}

:deep(.p-datatable-header) {
  background-color: transparent;
  padding: 0 0 1rem 0;
  border: none;
}

:deep(.p-datatable-thead > tr > th) {
  background-color: #21262d;
  color: #8b949e;
  border-bottom: 1px solid #30363d;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 0.75rem 1rem;
}

:deep(.p-datatable-tbody > tr) {
  background-color: #161b22;
  color: #c9d1d9;
  transition: background-color 0.2s;
}

:deep(.p-datatable-tbody > tr > td) {
  border-bottom: 1px solid #30363d;
  padding: 0.75rem 1rem;
}

:deep(.p-datatable-tbody > tr:hover) {
  background-color: #1c2128 !important;
}

:deep(.p-datatable.p-datatable-striped .p-datatable-tbody > tr.p-row-odd) {
  background-color: #0d1117;
}

:deep(.p-paginator) {
  background-color: #161b22;
  border-top: 1px solid #30363d;
  color: #8b949e;
  padding: 0.5rem;
}

:deep(.p-paginator .p-paginator-page),
:deep(.p-paginator .p-paginator-first),
:deep(.p-paginator .p-paginator-last),
:deep(.p-paginator .p-paginator-next),
:deep(.p-paginator .p-paginator-prev) {
  color: #c9d1d9;
}

:deep(.p-paginator .p-paginator-page.p-highlight) {
  background-color: #1f6feb;
  color: #ffffff;
}

:deep(.p-dialog) {
  background-color: #161b22;
  border: 1px solid #30363d;
  color: #c9d1d9;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
}

:deep(.p-dialog-header) {
  background-color: #161b22;
  color: #f0f6fc;
  border-bottom: 1px solid #30363d;
  padding: 1rem 1.5rem;
}

:deep(.p-dialog-content) {
  background-color: #161b22;
  color: #c9d1d9;
  padding: 1.5rem;
}

:deep(.p-dialog-footer) {
  background-color: #161b22;
  border-top: 1px solid #30363d;
  padding: 1rem 1.5rem;
}

:deep(.p-inputtext),
:deep(.p-select) {
  background-color: #0d1117;
  border: 1px solid #30363d;
  color: #c9d1d9;
}

:deep(.p-tag.p-tag-rounded) {
  padding: 0.15rem 0.5rem;
}

/* Custom Utilities */
.text-primary { color: #58a6ff; }
.text-muted { color: #8b949e; }
.text-green { color: #3fb950; }
.text-red { color: #f85149; }
.text-yellow { color: #d29922; }
.bg-dark { background-color: #161b22; }
.bg-dark-secondary { background-color: #1c2128; }
.bg-black { background-color: #0d1117; }
.border-gray { border-color: #30363d; }

.info-group label {
  display: block;
  font-size: 0.65rem;
  color: #8b949e;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 0.25rem;
}

.info-group .value {
  font-size: 0.875rem;
  color: #f0f6fc;
}

.log-viewer {
  background-color: #0d1117;
  border: 1px solid #30363d;
  border-radius: 4px;
}

.center-content {
  display: flex;
  align-items: center;
  justify-content: center;
}

.custom-scrollbar::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: #0d1117;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #30363d;
  border-radius: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #484f58;
}

.icon-xs { width: 0.75rem; height: 0.75rem; }
.icon-sm { width: 1rem; height: 1rem; }
.icon-md { width: 1.25rem; height: 1.25rem; }

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.pi-spin {
  animation: spin 1s linear infinite;
}
</style>
