<template>
  <div class="badge-group">
    <span class="badge-group-label">{{ label }}</span>
    <template v-if="values.length">
      <span v-for="item in values" :key="item" class="badge">{{ item }}</span>
    </template>
    <span v-else class="badge-none">None</span>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  label: string;
  values: string[];
}>();
</script>

<style scoped>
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
</style>
