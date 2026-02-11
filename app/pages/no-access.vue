<template>
  <div class="no-access-page">
    <div class="no-access-card">
      <ShieldOff class="no-access-icon" />
      <h1 class="no-access-title">无权访问</h1>
      <p class="no-access-desc">您没有权限访问此页面，请联系管理员获取权限。</p>
      <button @click="goBack" class="btn btn-outline">返回</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ShieldOff } from 'lucide-vue-next';

const goBack = () => {
  navigateTo('/auth/login');
};
</script>

<style scoped>
.no-access-page {
  background-color: #0d1117;
  color: #c9d1d9;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
}

.no-access-card {
  text-align: center;
  background-color: #161b22;
  border: 1px solid #30363d;
  border-radius: 12px;
  padding: 3rem;
  max-width: 400px;
}

.no-access-icon {
  width: 3rem;
  height: 3rem;
  color: #f85149;
  margin-bottom: 1.5rem;
}

.no-access-title {
  font-size: 1.5rem;
  font-weight: 600;
  color: #f0f6fc;
  margin: 0 0 0.75rem 0;
}

.no-access-desc {
  font-size: 0.875rem;
  color: #8b949e;
  margin: 0 0 1.5rem 0;
  line-height: 1.5;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1.25rem;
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
</style>
