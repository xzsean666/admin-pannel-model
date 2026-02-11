<script setup lang="ts">
import { computed } from 'vue';
import { Info } from 'lucide-vue-next';
import type { MetricTone } from '~/helpers/riskMetrics';

interface Item {
  label: string;
  value: string | number;
  tone?: MetricTone;
  metricKey?: string;
}

const props = defineProps<{
  title: string;
  tooltip?: string;
  items: Item[];
}>();

const getToneClass = (tone?: MetricTone) => {
  if (tone === 'good') return 'tone-good';
  if (tone === 'warn') return 'tone-warn';
  if (tone === 'bad') return 'tone-bad';
  return '';
};
</script>

<template>
  <div class="risk-card">
    <div class="card-header">
      <div class="title-area">
        <p class="card-title">{{ title }}</p>
        <div v-if="tooltip" class="tooltip-wrapper">
          <Info class="info-icon" />
          <div class="tooltip-content">
            {{ tooltip }}
          </div>
        </div>
      </div>
      <span class="card-badge">risk</span>
    </div>
    <div class="card-body">
      <div v-for="item in items" :key="item.label" class="metric-item">
        <span class="metric-label">{{ item.label }}</span>
        <span :class="['metric-value', getToneClass(item.tone)]">
          {{ item.value }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.risk-card {
  border-radius: 8px;
  border: 1px solid #2A3036;
  background-color: #121417;
  padding: 1rem;
  transition: border-color 0.2s;
}

.risk-card:hover {
  border-color: #3B82F6;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.75rem;
}

.title-area {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.card-title {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #9CA3AF;
  margin: 0;
}

.tooltip-wrapper {
  position: relative;
  display: inline-block;
}

.info-icon {
  width: 0.75rem;
  height: 0.75rem;
  color: #9CABBA;
  cursor: help;
}

.tooltip-content {
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  margin-bottom: 0.5rem;
  display: none;
  width: 12rem;
  border-radius: 4px;
  background-color: #101215;
  padding: 0.5rem;
  font-size: 0.75rem;
  color: white;
  border: 1px solid #2A3036;
  z-index: 50;
  white-space: pre-line;
}

.tooltip-wrapper:hover .tooltip-content {
  display: block;
}

.card-badge {
  border-radius: 4px;
  background-color: #243047;
  padding: 0.125rem 0.5rem;
  font-size: 10px;
  color: white;
  border: 1px solid #2A3036;
}

.card-body {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.metric-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.875rem;
}

.metric-label {
  color: #9CABBA;
}

.metric-value {
  font-weight: 600;
  color: white;
}

.tone-good {
  color: #34d399; /* emerald-400 */
}

.tone-warn {
  color: #fcd34d; /* amber-300 */
}

.tone-bad {
  color: #f87171; /* red-400 */
}
</style>
