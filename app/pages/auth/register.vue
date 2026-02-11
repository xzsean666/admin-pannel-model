<template>
  <div class="register-container">
    <div class="register-box">
      <!-- Details Step -->
      <div v-if="step === 'details'" class="step-content">
        <div class="step-header">
          <h1>Enter Your Details</h1>
        </div>
        <div class="step-body">
          <p class="helper-text">
            Please enter your username and invitation code to begin.
          </p>
          <input
            v-model="username"
            type="text"
            placeholder="Username"
            class="input-field"
          />
          <input
            v-model="inviteCode"
            type="text"
            placeholder="Invitation Code"
            class="input-field"
          />
          <div v-if="error" class="error-message">
            {{ error }}
          </div>
          <div class="button-group">
             <button
                type="button"
                @click="navigateTo('/')"
                class="secondary-btn"
              >
                Cancel
              </button>
            <button
              @click="generateQRCode"
              :disabled="loading || !username || !inviteCode"
              class="primary-btn"
            >
              {{ loading ? 'Generating...' : 'Generate QR Code' }}
            </button>
          </div>
        </div>
      </div>

      <!-- QR Step -->
      <div v-if="step === 'qr'" class="step-content">
        <div class="step-header">
          <h1>Scan QR Code</h1>
        </div>
        <div class="step-body">
          <p class="helper-text">
            Open Google Authenticator and scan the QR code below to access.
          </p>
          <div class="qr-container">
            <img
              v-if="qrcodeUrl"
              :src="qrcodeUrl"
              alt="Google Authenticator QR Code"
              class="qr-image"
            />
          </div>
          <div class="button-group">
             <button
                type="button"
                @click="step = 'details'"
                class="secondary-btn"
              >
                Back
              </button>
            <button
              @click="step = 'verify'"
              class="primary-btn"
            >
              I've Scanned the Code
            </button>
          </div>
        </div>
      </div>

      <!-- Verify Step -->
      <div v-if="step === 'verify'" class="step-content p-large">
        <div class="step-header">
          <h1>Enter the 6-Digit Code</h1>
        </div>
        <div class="step-body space-y-large">
          <p class="helper-text">
            Please enter 6-Digit Code from Google Authenticator.
          </p>
          <div class="code-input-container">
            <input
               v-model="verificationCode"
               type="text"
               maxlength="6"
               class="code-input"
            />
          </div>
          <p class="helper-text text-center">
            This code refreshes every 30 seconds in your Authenticator app.
          </p>
           <div v-if="error" class="error-message text-center">
            {{ error }}
          </div>
          <div class="button-group">
            <button
                type="button"
                @click="step = 'qr'"
                class="secondary-btn"
              >
                Back
            </button>
            <button
              @click="handleRegister"
              :disabled="loading"
              class="primary-btn"
            >
              {{ loading ? 'Verifying...' : 'Verify & Bind' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Complete Step -->
      <div v-if="step === 'complete'" class="step-content">
        <div class="step-header">
          <h1>Google Authenticator Linked!</h1>
        </div>
        <div class="step-body">
          <div class="success-icon">
            🎉
          </div>
          <p class="helper-text text-center">
            Your account is now successfully linked to Google Authenticator.
          </p>
          <div class="button-group">
            <button
                type="button"
                @click="navigateTo('/')"
                class="secondary-btn"
              >
                Done
            </button>
            <button
              @click="navigateTo('/auth/login')"
              class="primary-btn"
            >
              Proceed to Login
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

type Step = 'details' | 'qr' | 'verify' | 'complete';
const step = ref<Step>('details');
const username = ref('');
const inviteCode = ref('');
const verificationCode = ref('');
const qrcodeUrl = ref('');
const loading = ref(false);
const error = ref('');

const generateQRCode = async () => {
  loading.value = true;
  error.value = '';
  try {
     const { data, error: apiError } = await useFetch('/api/auth/register-otp', {
      method: 'POST',
      body: {
        username: username.value,
        inviteCode: inviteCode.value,
      },
    });

    if (apiError.value) {
      throw new Error(apiError.value.statusMessage || 'Failed to generate QR code');
    }

    if (data.value && data.value.success) {
      qrcodeUrl.value = data.value.data.imageUrl;
      // Also set the username in the store or just keep it local correctly?
      // verify step needs username. username ref is still available.
      step.value = 'qr';
    }
  } catch (err: any) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
};

const handleRegister = async () => {
  if (!verificationCode.value) {
      error.value = 'Please enter verification code';
      return;
  }

  loading.value = true;
  error.value = '';
  try {
    const { data, error: apiError } = await useFetch('/api/auth/verify-otp', {
      method: 'POST',
      body: {
        username: username.value,
        token: verificationCode.value,
      },
    });

    if (apiError.value) {
        throw new Error(apiError.value.statusMessage || 'Verification failed');
    }

    if (data.value && data.value.success) {
      step.value = 'complete';
    }
  } catch (err: any) {
     error.value = err.message;
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.register-container {
  position: fixed;
  inset: 0;
  background-color: #1C1C1E;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}

.register-box {
  width: 400px;
  background-color: #2C2C2E;
  border-radius: 8px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  overflow: hidden;
}

.step-content {
  padding: 1.5rem;
}

.p-large {
  padding: 2.5rem;
}

.step-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.step-header h1 {
  font-size: 1.25rem;
  font-weight: 500;
  color: white;
  margin: 0;
}

.step-body {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.space-y-large {
  gap: 1.5rem;
}

.helper-text {
  color: #98989F;
  font-size: 0.875rem;
  margin: 0;
}

.text-center {
  text-align: center;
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

.error-message {
  color: #ef4444;
  font-size: 0.875rem;
}

.button-group {
  display: flex;
  gap: 0.75rem;
  padding-top: 1rem;
}

.primary-btn {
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

.primary-btn:hover {
  background-color: #4338ca;
}

.primary-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.secondary-btn {
  flex: 1;
  background-color: #232326;
  color: white;
  padding: 0.5rem 0;
  border-radius: 0.375rem;
  border: none;
  cursor: pointer;
  transition: background-color 0.2s;
  font-size: 1rem;
}

.secondary-btn:hover {
  background-color: #18181A;
}

.qr-container {
  display: flex;
  justify-content: center;
  padding: 2rem 0;
}

.qr-image {
  width: 12rem;
  height: 12rem;
  border-radius: 0.5rem;
  object-fit: contain;
  background-color: white;
}

.code-input-container {
  display: flex;
  justify-content: center;
}

.code-input {
  width: 8rem;
  text-align: center;
  background-color: #232326;
  border: 1px solid #52525B;
  height: 3.5rem;
  border-radius: 0.5rem;
  color: white;
  font-size: 1.5rem;
  font-weight: bold;
  letter-spacing: 0.1em;
  outline: none;
}

.code-input:focus {
  box-shadow: 0 0 0 2px #6366f1;
  border-color: transparent;
}

.success-icon {
  display: flex;
  justify-content: center;
  padding: 1rem 0;
  font-size: 3.75rem;
}
</style>
