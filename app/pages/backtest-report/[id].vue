
<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const id = route.params.id as string;
const report = ref<any>(null);
const loading = ref(true);

const formatDate = (dateAccStr: string) => {
    if (!dateAccStr) return '-';
    return new Date(dateAccStr).toLocaleString();
};

const fetchReport = async () => {
    loading.value = true;
    try {
        const { data } = await useFetch(`/api/backtest-reports/${id}`);
        const responseData = data.value as any;
        if (responseData && responseData.code === 200) {
            report.value = responseData.data;
        }
    } catch (error) {
        console.error('Failed to fetch report:', error);
    } finally {
        loading.value = false;
    }
};

onMounted(() => {
    fetchReport();
});

const venues = computed(() => {
    return report.value?.report?.venues || {};
});

const metadata = computed(() => {
    return report.value?.report?.metadata || {};
});

const showRaw = ref(false);

// Helper to check if a value is a number to format it
const formatValue = (val: any) => {
    if (typeof val === 'number') {
        if (Math.abs(val) < 0.0001 && val !== 0) return val.toExponential(4);
        return val.toLocaleString(undefined, { maximumFractionDigits: 4 });
    }
    return val;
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
    // This is a bit tricky as there might be multiple venues. 
    // Let's just grab the first non-null win rate we find or average them?
    // For now, let's look for USDT win rate
    const venues = reportData?.report?.venues || {};
    for (const venue of Object.values(venues) as any[]) {
         if (venue['PnL Statistics (USDT)'] && typeof venue['PnL Statistics (USDT)']['Win Rate'] === 'number') {
             return (venue['PnL Statistics (USDT)']['Win Rate'] * 100).toFixed(2) + '%';
         }
    }
    return 'N/A';
}
</script>

<template>
    <div class="page-container">
        <div v-if="loading" class="flex justify-center p-8">
            <i class="pi pi-spin pi-spinner text-4xl text-[#58a6ff]"></i>
        </div>
        <div v-else-if="!report" class="p-8 text-center text-red-400">
            Report not found.
        </div>
        <div v-else>
            <!-- Header -->
            <div class="flex justify-between items-start mb-6">
                <div>
                    <div class="flex items-center gap-3 mb-2">
                        <Button icon="pi pi-arrow-left" @click="$router.back()" text class="!p-0 !text-gray-400 hover:!text-white" />
                        <h1 class="text-2xl font-bold text-gray-100">Backtest Details</h1>
                    </div>
                    <div class="flex items-center gap-4 text-sm">
                        <div class="flex items-center gap-2 text-gray-400">
                            <span class="pi pi-id-card"></span>
                            <span class="font-mono text-[#58a6ff]">{{ report.key }}</span>
                        </div>
                        <div class="flex items-center gap-2 text-gray-400">
                            <span class="pi pi-calendar"></span>
                            <span>{{ formatDate(report.created_at) }}</span>
                        </div>
                    </div>
                </div>
                <div class="flex gap-2">
                     <Button label="Raw JSON" icon="pi pi-code" @click="showRaw = !showRaw" severity="secondary" outlined size="small" />
                </div>
            </div>

            <!-- Metadata Cards -->
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <div class="bg-[#161b22] border border-[#30363d] rounded-lg p-4">
                    <div class="text-xs text-gray-500 uppercase mb-1">Total PnL</div>
                    <div class="text-xl font-bold" :class="getTotalPnL(report) >= 0 ? 'text-green-400' : 'text-red-400'">
                        {{ formatCurrency(getTotalPnL(report)) }}
                    </div>
                </div>
                <div class="bg-[#161b22] border border-[#30363d] rounded-lg p-4">
                     <div class="text-xs text-gray-500 uppercase mb-1">Win Rate</div>
                     <div class="text-xl font-bold text-blue-400">
                         {{ getWinRate(report) }}
                     </div>
                </div>
                 <div class="bg-[#161b22] border border-[#30363d] rounded-lg p-4">
                     <div class="text-xs text-gray-500 uppercase mb-1">Total Orders</div>
                     <div class="text-xl font-bold text-gray-200">
                         {{ metadata['Total orders'] || '-' }}
                     </div>
                </div>
                 <div class="bg-[#161b22] border border-[#30363d] rounded-lg p-4">
                     <div class="text-xs text-gray-500 uppercase mb-1">Iterations</div>
                     <div class="text-xl font-bold text-gray-200">
                         {{ metadata['Iterations'] || '-' }}
                     </div>
                </div>
            </div>

            <div class="flex flex-col lg:flex-row gap-6">
                <!-- Main Content (Venues) -->
                <div class="flex-1 space-y-6">
                    <div v-for="(venueData, venueName) in venues" :key="venueName" class="bg-[#161b22] border border-[#30363d] rounded-lg overflow-hidden">
                        <div class="bg-[#0d1117] px-4 py-3 border-b border-[#30363d] flex justify-between items-center">
                            <h2 class="text-lg font-bold text-gray-100 flex items-center gap-2">
                                <i class="pi pi-building text-gray-400"></i> {{ venueName }}
                            </h2>
                        </div>
                        
                        <div class="p-4 grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div v-for="(statsGroup, groupName) in venueData" :key="groupName">
                                <h3 class="text-sm font-semibold text-gray-400 mb-3 uppercase tracking-wider border-b border-[#30363d] pb-1">
                                    {{ groupName }}
                                </h3>
                                <div class="space-y-2">
                                    <div v-for="(val, statName) in statsGroup" :key="statName" class="flex justify-between items-center text-sm py-1 border-b border-[#21262d] last:border-0 hover:bg-[#21262d] px-2 rounded-sm transition-colors group">
                                        <span class="text-gray-400 group-hover:text-gray-200">{{ statName }}</span>
                                        <span :class="{
                                            'text-green-400': typeof val === 'number' && val > 0, 
                                            'text-red-400': typeof val === 'number' && val < 0,
                                            'text-gray-200': typeof val !== 'number' || val === 0,
                                            'font-mono': true
                                        }">
                                            {{ formatValue(val) }}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Sidebar (Metadata) -->
                <div class="w-full lg:w-80 space-y-6">
                    <div class="bg-[#161b22] border border-[#30363d] rounded-lg overflow-hidden">
                        <div class="bg-[#0d1117] px-4 py-3 border-b border-[#30363d]">
                            <h3 class="font-bold text-gray-100">Run Metadata</h3>
                        </div>
                        <div class="p-4 space-y-4">
                            <div v-for="(value, key) in metadata" :key="key" class="">
                                <div class="text-xs text-gray-500 uppercase mb-1">{{ key }}</div>
                                <div class="font-mono text-xs text-gray-300 break-all bg-[#0d1117] p-2 rounded border border-[#30363d]">{{ value }}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Raw Data Drawer/Dialog (Optional, reusing logic) -->
            <Dialog v-model:visible="showRaw" header="Raw JSON Data" :style="{ width: '80vw' }" modal class="dark-dialog">
                <pre class="bg-[#0d1117] text-gray-300 p-4 rounded border border-[#30363d] overflow-auto text-xs max-h-[70vh] font-mono">{{ JSON.stringify(report, null, 2) }}</pre>
            </Dialog>
        </div>
    </div>
</template>

<style scoped>
.page-container {
    padding: 2rem;
    max-width: 1600px;
    margin: 0 auto;
}
</style>
