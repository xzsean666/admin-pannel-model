<template>
  <div class="login-container">
    <div class="login-box">
      <div class="login-header">
        <h3>Login with Google Authenticator</h3>
      </div>

      <div class="login-body">
        <form @submit.prevent="handleLogin" class="login-form">
          <input
            v-model="username"
            type="text"
            placeholder="Username"
            class="input-field"
          />
          <input
            v-model="token"
            type="text"
            placeholder="6-Digit Google Code"
            maxlength="6"
            class="input-field"
          />
          <p class="helper-text">
            This code refreshes every 30 seconds in your Authenticator app.
          </p>
          
          <div v-if="error" class="error-message">
            {{ error }}
          </div>

          <div class="form-actions">
            <div class="button-group">
              <button
                type="submit"
                :disabled="loading"
                class="submit-btn"
              >
                {{ loading ? 'Logging in...' : 'Login' }}
              </button>
            </div>
            
            <div class="register-link">
              <button
                type="button"
                @click="navigateTo('/auth/register')"
                class="link-btn"
              >
                Create a new account
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const username = ref('');
const token = ref('');
const loading = ref(false);
const error = ref('');

const handleLogin = async () => {
  if (!username.value || !token.value) {
    error.value = 'Please enter both username and code';
    return;
  }

  loading.value = true;
  error.value = '';

  try {
    const { data, error: apiError } = await useFetch('/api/auth/login', {
      method: 'POST',
      body: {
        username: username.value,
        token: token.value,
      },
    });

    if (apiError.value) {
      throw new Error(apiError.value.statusMessage || 'Login failed');
    }

    if (data.value && (data.value as any).success) {
      const accessToken = useCookie('accessToken');
      accessToken.value = (data.value as any).data.accessToken;
      
      navigateTo('/BinanceAccounts');
    }
  } catch (err: any) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.login-container {
  position: fixed;
  inset: 0;
  background-color: #1C1C1E;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}

.login-box {
  width: 400px;
  background-color: #2C2C2E;
  border-radius: 8px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  overflow: hidden;
}

.login-header {
  padding: 1.5rem;
  padding-bottom: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.login-header h3 {
  font-size: 1.25rem;
  font-weight: 500;
  color: white;
  margin: 0;
}

.login-body {
  padding: 1.5rem;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.input-field {
  width: 100%;
  background-color: #1C1C1E;
  border: none;
  height: 3rem;
  padding: 0 0.75rem;
  border-radius: 0.375rem;
  color: white;
  font-size: 1rem;
  outline: none;
  box-sizing: border-box; 
  transition: all 0.2s;
}

.input-field::placeholder {
  color: #98989F;
}

.input-field:focus {
  box-shadow: 0 0 0 2px #6366f1; 
}

.helper-text {
  color: #98989F;
  font-size: 0.875rem;
  margin: 0;
}

.error-message {
  color: #ef4444; 
  font-size: 0.875rem;
}

.form-actions {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-top: 1.5rem;
}

.button-group {
  display: flex;
  gap: 0.75rem;
  width: 100%;
}

.submit-btn {
  flex: 1;
  background-color: #4f46e5; 
  color: white;
  padding: 0.5rem 0;
  border-radius: 0.375rem;
  border: none;
  cursor: pointer;
  transition: background-color 0.2s;
  font-size: 1rem;
}

.submit-btn:hover {
  background-color: #4338ca;
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.register-link {
  text-align: center;
  width: 100%;
  border-top: 1px solid #1C1C1E;
  padding-top: 1rem;
}

.link-btn {
  background: none;
  border: none;
  color: #98989F;
  font-size: 0.875rem;
  cursor: pointer;
  transition: color 0.2s;
}

.link-btn:hover {
  color: white;
}
</style>
