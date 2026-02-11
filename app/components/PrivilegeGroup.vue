<template>
  <div class="card">
    <div class="card-header-section">
      <div class="card-header-row">
        <div>
          <h2 class="card-title">{{ title }}</h2>
          <p v-if="description" class="card-desc">{{ description }}</p>
        </div>
        <div class="card-header-actions">
          <span class="badge-count">{{ selected.length }} selected</span>
          <button
            class="btn btn-sm btn-outline"
            :disabled="loading || options.length === 0"
            @click="$emit('toggle-all', allSelected ? 'none' : 'all')"
          >
            {{ allSelected ? 'Clear all' : 'Select all' }}
          </button>
        </div>
      </div>
    </div>
    <div class="card-body">
      <div v-if="loading" class="skeleton-grid">
        <div v-for="i in 4" :key="i" class="skeleton skeleton-checkbox"></div>
      </div>
      <div v-else-if="options.length" class="checkbox-grid">
        <label
          v-for="option in options"
          :key="option"
          class="checkbox-item"
          :class="{ 'checkbox-item-checked': selected.includes(option) }"
        >
          <input
            type="checkbox"
            :checked="selected.includes(option)"
            @change="$emit('toggle', option, ($event.target as HTMLInputElement).checked)"
            class="checkbox-input"
          />
          <span class="checkbox-label">{{ option }}</span>
        </label>
      </div>
      <p v-else class="empty-text">No options available.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  description?: string;
  options: string[];
  selected: string[];
  loading?: boolean;
  allSelected?: boolean;
}>();

defineEmits<{
  (e: 'toggle', value: string, checked: boolean): void;
  (e: 'toggle-all', mode: 'all' | 'none'): void;
}>();
</script>

<style scoped>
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
.skeleton {
  background: linear-gradient(90deg, #2A2A2E 25%, #3A3A3C 50%, #2A2A2E 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: 0.375rem;
}
.skeleton-checkbox {
  height: 2.5rem;
}
.skeleton-grid {
  display: grid;
  gap: 0.5rem;
}
@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
.empty-text {
  font-size: 0.875rem;
  color: #9CABBA;
}
</style>
