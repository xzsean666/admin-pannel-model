
<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';

// State
const reports = ref([]);
const totalRecords = ref(0);
const loading = ref(false);
const rows = ref(10);
const page = ref(0); // PrimeVue uses 0-indexed pages
const searchQuery = ref('');
const sortField = ref('created_at');
const sortOrder = ref(-1); // -1 for DESC, 1 for ASC

const router = useRouter();

// Fetch Data
const fetchReports = async () => {
    loading.value = true;
    try {
        const params: any = {
            page: page.value + 1,
            pageSize: rows.value,
            sortBy: sortField.value,
            sortOrder: sortOrder.value === 1 ? 'ASC' : 'DESC',
        };
        if (searchQuery.value) {
            params.search = searchQuery.value;
        }

        const response = await useFetch('/api/backtest-reports', {
            params,
        });

        const responseData = response.data.value as any;

        if (responseData && responseData.code === 200) {
            reports.value = responseData.data.items;
            totalRecords.value = responseData.data.total;
        }
    } catch (error) {
        console.error('Failed to fetch reports:', error);
    } finally {
        loading.value = false;
    }
};

// Event Handlers
const onPage = (event: any) => {
    page.value = event.page;
    rows.value = event.rows;
    fetchReports();
};

const onSort = (event: any) => {
    sortField.value = event.sortField;
    sortOrder.value = event.sortOrder;
    fetchReports();
};

const onSearch = () => {
    page.value = 0; // Reset to first page
    fetchReports();
};

const onViewDetails = (id: string) => {
    router.push(`/backtest-report/${id}`);
};

const onDownloadLogs = (id: string) => {
    window.open(`/api/backtest-reports/${encodeURIComponent(id)}/logs`, '_blank');
};

const onDownloadCode = (id: string) => {
    window.open(`/api/backtest-reports/${encodeURIComponent(id)}/code`, '_blank');
};

// Formatters
// Formatters
const formatDate = (dateAccStr: string) => {
    if (!dateAccStr) return '-';
    return new Date(dateAccStr).toLocaleString();
};

const formatCurrency = (val: number) => {
     return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
}

const getTotalPnL = (reportData: any) => {
    let total = 0;
    const venues = reportData?.report?.venues || {};
    for (const venue of Object.values(venues) as any[]) {
        if (venue['PnL Statistics (USDT)'] && typeof venue['PnL Statistics (USDT)']['PnL (total)'] === 'number') {
            total += venue['PnL Statistics (USDT)']['PnL (total)'];
        }
    }
    return total;
}

const getWinRate = (reportData: any) => {
    const venues = reportData?.report?.venues || {};
    for (const venue of Object.values(venues) as any[]) {
         if (venue['PnL Statistics (USDT)'] && typeof venue['PnL Statistics (USDT)']['Win Rate'] === 'number') {
             return (venue['PnL Statistics (USDT)']['Win Rate'] * 100).toFixed(2) + '%';
         }
    }
    return '-';
}

onMounted(() => {
    fetchReports();
});
</script>

<template>
    <div class="page-container">
        <div class="flex justify-between items-center mb-6">
            <div>
                <h1 class="text-3xl font-bold text-gray-100 mb-2">Backtest Reports</h1>
                <p class="text-gray-400">Manage and view your historical backtest performance reports.</p>
            </div>
            <div class="flex gap-3">
                <span class="p-input-icon-left">
                    <i class="pi pi-search text-gray-400" />
                    <InputText v-model="searchQuery" placeholder="Search ID..." @keydown.enter="onSearch" class="!bg-gray-800 !border-gray-700 !text-gray-200" />
                </span>
                <Button label="Search" icon="pi pi-search" @click="onSearch" severity="primary" />
            </div>
        </div>

        <div class="card p-0 overflow-hidden bg-[#161b22] border border-[#30363d] rounded-lg">
            <DataTable
                :value="reports"
                :lazy="true"
                :paginator="true"
                :rows="rows"
                :totalRecords="totalRecords"
                :loading="loading"
                @page="onPage"
                @sort="onSort"
                :rowsPerPageOptions="[5, 10, 20, 50]"
                sortField="created_at"
                :sortOrder="-1"
                tableStyle="min-width: 50rem"
                class="p-datatable-sm"
                paginatorTemplate="RowsPerPageDropdown FirstPageLink PrevPageLink CurrentPageReport NextPageLink LastPageLink"
                currentPageReportTemplate="{first} to {last} of {totalRecords}"
            >
                <Column field="key" header="Backtest ID" sortable style="width: 15%">
                    <template #body="slotProps">
                        <div class="font-mono text-xs text-[#58a6ff] hover:underline cursor-pointer" @click="onViewDetails(slotProps.data.key)">
                            {{ slotProps.data.key }}
                        </div>
                    </template>
                </Column>
                <Column field="created_at" header="Collected At" sortable style="width: 15%">
                    <template #body="slotProps">
                        <span class="text-gray-300">{{ formatDate(slotProps.data.created_at) }}</span>
                    </template>
                </Column>
                <Column header="Run Info" style="width: 25%">
                    <template #body="slotProps">
                        <div v-if="slotProps.data.report?.metadata" class="text-xs text-gray-400">
                            <div class="flex items-center gap-2 mb-1">
                                <span class="bg-gray-800 px-1.5 py-0.5 rounded border border-gray-700 text-gray-300">Run ID</span>
                                <span class="font-mono">{{ slotProps.data.report.metadata['Run ID']?.substring(0, 8) }}...</span>
                            </div>
                            <div class="flex items-center gap-2">
                                <span class="bg-gray-800 px-1.5 py-0.5 rounded border border-gray-700 text-gray-300">Range</span>
                                <span>{{ new Date(slotProps.data.report.metadata['Backtest start']).toLocaleDateString() }} - {{ new Date(slotProps.data.report.metadata['Backtest end']).toLocaleDateString() }}</span>
                            </div>
                        </div>
                    </template>
                </Column>
                <Column field="pnl" header="Total PnL" sortable style="width: 15%">
                    <template #body="slotProps">
                         <span :class="getTotalPnL(slotProps.data) >= 0 ? 'text-green-400' : 'text-red-400'" class="font-bold">
                            {{ formatCurrency(getTotalPnL(slotProps.data)) }}
                        </span>
                    </template>
                </Column>
                 <Column field="win_rate" header="Win Rate" sortable style="width: 10%">
                    <template #body="slotProps">
                        <span class="text-blue-400 font-bold">{{ getWinRate(slotProps.data) }}</span>
                    </template>
                </Column>
                <Column field="orders" header="Orders" sortable style="width: 10%">
                    <template #body="slotProps">
                        <span class="text-gray-300">{{ slotProps.data.report?.metadata['Total orders'] || '-' }}</span>
                    </template>
                </Column>
                 <Column field="iterations" header="Iterations" sortable style="width: 10%">
                    <template #body="slotProps">
                        <span class="text-gray-300">{{ slotProps.data.report?.metadata['Iterations'] || '-' }}</span>
                    </template>
                </Column>
                <Column header="Actions" style="width: 20%">
                    <template #body="slotProps">
                        <div class="flex gap-1">
                            <Button icon="pi pi-eye" v-tooltip.top="'Details'" size="small" @click="onViewDetails(slotProps.data.key)" severity="secondary" outlined class="!text-xs" />
                            <Button icon="pi pi-file" v-tooltip.top="'Download Logs'" size="small" @click="onDownloadLogs(slotProps.data.key)" severity="info" outlined class="!text-xs" />
                            <Button icon="pi pi-download" v-tooltip.top="'Download Code'" size="small" @click="onDownloadCode(slotProps.data.key)" severity="warn" outlined class="!text-xs" />
                        </div>
                    </template>
                </Column>
            </DataTable>
        </div>
    </div>
</template>

<style scoped>
.page-container {
    padding: 2rem;
    max-width: 1600px;
    margin: 0 auto;
}

:deep(.p-datatable) {
    background: transparent;
}

:deep(.p-datatable .p-datatable-thead > tr > th) {
    background: #161b22;
    color: #8b949e;
    border-bottom: 1px solid #30363d;
    padding: 0.75rem 1rem;
    font-weight: 600;
}

:deep(.p-datatable .p-datatable-tbody > tr) {
    background: #0d1117;
    color: #c9d1d9;
    border-bottom: 1px solid #21262d;
    transition: background-color 0.2s;
}

:deep(.p-datatable .p-datatable-tbody > tr:hover) {
    background: #161b22;
}

:deep(.p-datatable .p-datatable-tbody > tr > td) {
    padding: 0.75rem 1rem;
    border: none;
}

:deep(.p-paginator) {
    background: #161b22;
    color: #c9d1d9;
    border-top: 1px solid #30363d;
    padding: 0.5rem;
}

:deep(.p-paginator .p-paginator-page),
:deep(.p-paginator .p-paginator-next),
:deep(.p-paginator .p-paginator-prev),
:deep(.p-paginator .p-paginator-first),
:deep(.p-paginator .p-paginator-last) {
    color: #8b949e;
    min-width: 2rem;
    height: 2rem;
    margin: 0 0.1rem;
    border-radius: 4px;
}

:deep(.p-paginator .p-paginator-page:not(.p-highlight):hover),
:deep(.p-paginator .p-paginator-next:not(.p-disabled):hover),
:deep(.p-paginator .p-paginator-prev:not(.p-disabled):hover),
:deep(.p-paginator .p-paginator-first:not(.p-disabled):hover),
:deep(.p-paginator .p-paginator-last:not(.p-disabled):hover) {
    background: #21262d;
    color: #c9d1d9;
}

:deep(.p-paginator .p-paginator-page.p-highlight) {
    background: #1f6feb;
    color: #ffffff;
}
</style>
