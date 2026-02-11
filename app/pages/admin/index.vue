<template>
  <div class="admin-page">
    <div class="container">
      
      <!-- Loading State -->
      <div v-if="isCheckingAuth" class="max-w-md mx-auto mt-20 text-center">
        <div class="loader"></div>
      </div>

      <!-- Secret Entry -->
      <div v-else-if="!isAuthenticated" class="auth-card">
        <h1 class="title">Admin Access</h1>
        <div class="form-group">
            <label>Admin Secret</label>
            <input
                v-model="adminSecret"
                type="password"
                placeholder="Enter Admin Secret"
                class="input-field"
                @keyup.enter="checkSecret"
            />
        </div>
        <div class="button-group">
            <button @click="checkSecret" class="btn btn-primary">Enter</button>
        </div>
      </div>

      <!-- Dashboard Content -->
      <div v-else class="dashboard">
        <!-- Header -->
        <header class="header">
            <h1 class="page-title">Admin Dashboard</h1>
            <NuxtLink to="/admin/access-control" class="btn btn-primary">Access Control</NuxtLink>
        </header>

        <!-- Invite Code Generator -->
        <section class="card">
            <h2 class="card-title">Generate Invite Code</h2>
            <div class="invite-form">
                <div class="form-group flex-grow">
                    <label>Username for Invite</label>
                    <input
                        v-model="inviteUsername"
                        type="text"
                        placeholder="Enter username"
                        class="input-field"
                    />
                </div>
                <button
                    @click="generateInviteCode"
                    :disabled="!inviteUsername || loadingInvite"
                    class="btn btn-primary"
                >
                    {{ loadingInvite ? 'Generating...' : 'Generate Code' }}
                </button>
            </div>
            
            <div v-if="generatedCode" class="result-box">
                <p class="result-label">Invite Code for <span>{{ inviteUsername }}</span>:</p>
                <div class="code-display">
                    <code>{{ generatedCode }}</code>
                    <span class="copied-msg" v-if="copied">Copied!</span>
                    <button @click="copyCode" class="btn-text">Copy</button>
                </div>
            </div>
            <p v-if="inviteError" class="error-msg">{{ inviteError }}</p>
        </section>

        <!-- Manually Add Admin -->
        <section class="card">
            <h2 class="card-title">Manually Add Admin</h2>
            <div class="invite-form">
                <div class="form-group flex-grow">
                    <label>Username</label>
                    <input
                        v-model="grantAdminUsername"
                        type="text"
                        placeholder="Enter username"
                        class="input-field"
                        @keyup.enter="grantAdmin"
                    />
                </div>
                <button
                    @click="grantAdmin"
                    :disabled="!grantAdminUsername || loadingGrantAdmin"
                    class="btn btn-primary"
                >
                    {{ loadingGrantAdmin ? 'Granting...' : 'Grant Admin Access' }}
                </button>
            </div>
            <p v-if="grantAdminSuccess" class="success-msg">{{ grantAdminSuccess }}</p>
            <p v-if="grantAdminError" class="error-msg">{{ grantAdminError }}</p>
        </section>

        <!-- User Management -->
        <section class="card">
            <div class="card-header">
                <h2 class="card-title">User Management</h2>
                <button @click="fetchUsers" class="btn-text">Refresh List</button>
            </div>

            <div class="table-container">
                <table class="user-table">
                    <thead>
                        <tr>
                            <th>Username</th>
                            <th>Role</th>
                            <th class="text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="user in users" :key="user.username">
                            <td class="username">{{ user.username }}</td>
                            <td>
                                <span :class="['badge', user.isAdmin ? 'badge-admin' : 'badge-user']">
                                    {{ user.isAdmin ? 'Admin' : 'User' }}
                                </span>
                            </td>
                            <td class="text-right">
                                <button
                                    @click="toggleAdmin(user)"
                                    :class="['btn-sm', user.isAdmin ? 'btn-danger' : 'btn-primary-outline']"
                                >
                                    {{ user.isAdmin ? 'Revoke Admin' : 'Make Admin' }}
                                </button>
                            </td>
                        </tr>
                        <tr v-if="users.length === 0 && !loadingUsers">
                            <td colspan="3" class="empty-state">No users found</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';

const inviteUsername = ref('');
const generatedCode = ref('');
const loadingInvite = ref(false);
const inviteError = ref('');
const copied = ref(false);

const users = ref<any[]>([]);
const loadingUsers = ref(false);

const adminSecret = useState<string>('adminSecret', () => '');
const isAuthenticated = ref(false);
const isCheckingAuth = ref(false);

const grantAdminUsername = ref('');
const loadingGrantAdmin = ref(false);
const grantAdminSuccess = ref('');
const grantAdminError = ref('');

const checkSecret = () => {
    if (adminSecret.value) {
        // Simple client-side check to show UI, real check is on server
        isAuthenticated.value = true;
        fetchUsers();
    }
};

const getHeaders = () => {
    return {
        'x-admin-secret': adminSecret.value
    };
};

// Generate Invite Code
const generateInviteCode = async () => {
  if (!inviteUsername.value) return;
  
  loadingInvite.value = true;
  inviteError.value = '';
  generatedCode.value = '';
  copied.value = false;

  try {
    const { data, error } = await useFetch('/api/auth/invite-code', {
      method: 'POST',
      body: { username: inviteUsername.value },
      headers: getHeaders()
    });

    if (error.value) throw new Error(error.value.statusMessage || 'Failed');
    
    if (data.value && (data.value as any).success) {
      generatedCode.value = (data.value as any).data.inviteCode;
    }
  } catch (err: any) {
    inviteError.value = err.message;
  } finally {
    loadingInvite.value = false;
  }
};

const copyCode = () => {
    if (generatedCode.value) {
        navigator.clipboard.writeText(generatedCode.value);
        copied.value = true;
        setTimeout(() => copied.value = false, 2000);
    }
}

// Fetch Users
const fetchUsers = async () => {
  loadingUsers.value = true;
  try {
    const { data, error } = await useFetch('/api/admin/users', {
        headers: getHeaders()
    });
    if (error.value) throw new Error(error.value.statusMessage);
    
    if (data.value && (data.value as any).success) {
      users.value = (data.value as any).data;
    }
  } catch (err) {
    console.error('Failed to fetch users', err);
    if ((err as any).message.includes('401')) {
        isAuthenticated.value = false;
        alert('Invalid Admin Secret');
    }
  } finally {
    loadingUsers.value = false;
  }
};

// Toggle Admin Role
const toggleAdmin = async (user: any) => {
  // Optimistic update
  const originalState = user.isAdmin;
  user.isAdmin = !originalState;

  try {
    const { error } = await useFetch('/api/admin/user-role', {
      method: 'PUT',
      body: {
        username: user.username,
        isAdmin: user.isAdmin
      },
      headers: getHeaders()
    });

    if (error.value) {
        user.isAdmin = originalState; // Revert on error
        alert('Failed to update role');
    }
  } catch (err) {
     user.isAdmin = originalState; // Revert on error
     console.error('Failed to update role', err);
  }
};

// Grant Admin Access
const grantAdmin = async () => {
  if (!grantAdminUsername.value) return;

  loadingGrantAdmin.value = true;
  grantAdminSuccess.value = '';
  grantAdminError.value = '';

  try {
    const { error } = await useFetch('/api/admin/user-role', {
      method: 'PUT',
      body: {
        username: grantAdminUsername.value,
        isAdmin: true
      },
      headers: getHeaders()
    });

    if (error.value) throw new Error(error.value.statusMessage || 'Failed to grant admin access');

    grantAdminSuccess.value = `Successfully granted admin access to "${grantAdminUsername.value}"`;
    grantAdminUsername.value = '';
    fetchUsers();
  } catch (err: any) {
    grantAdminError.value = err.message;
  } finally {
    loadingGrantAdmin.value = false;
  }
};

onMounted(() => {
    isCheckingAuth.value = false;
});
</script>

<style scoped>
/* Reset & Base */
.admin-page {
  background-color: #1C1C1E;
  padding: 2rem;
}

.container {
  max-width: 72rem; /* 6xl */
  margin: 0 auto;
}

/* Typography */
.title {
  font-size: 1.5rem;
  font-weight: 700;
  text-align: center;
  margin-bottom: 1.5rem;
}

.page-title {
  font-size: 1.875rem;
  font-weight: 700;
}

.card-title {
  font-size: 1.25rem;
  font-weight: 600;
  margin-bottom: 1rem;
}

/* Auth Card */
.auth-card {
  max-width: 28rem;
  margin: 5rem auto 0;
  background-color: #2C2C2E;
  padding: 1.5rem;
  border-radius: 0.5rem;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
}

/* Layout Compnonents */
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card {
  background-color: #2C2C2E;
  padding: 1.5rem;
  border-radius: 0.5rem;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

/* Forms */
.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  font-size: 0.875rem;
  font-weight: 500;
  color: #98989F;
  margin-bottom: 0.25rem;
}

.input-field {
  width: 100%;
  background-color: #1C1C1E;
  border: none;
  height: 2.5rem; /* 10 */
  padding: 0 0.75rem;
  border-radius: 0.375rem;
  color: white;
  font-size: 1rem;
  outline: none;
  transition: box-shadow 0.2s;
}

.input-field:focus {
  box-shadow: 0 0 0 2px #4F46E5; /* indigo-600 ring */
}

/* Buttons */
.button-group {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.btn {
  padding: 0.5rem 1rem;
  border-radius: 0.375rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s;
  border: none;
  font-size: 1rem;
}

.btn-primary {
  background-color: #4F46E5; /* indigo-600 */
  color: white;
}

.btn-primary:hover {
  background-color: #4338CA; /* indigo-700 */
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-secondary {
  background-color: #1C1C1E; /* or #2C2C2E depending on context, using darker for contrast on card */
  color: white;
}
.header .btn-secondary, .auth-card .btn-secondary {
    background-color: #3A3A3C;
}
.header .btn-secondary:hover, .auth-card .btn-secondary:hover {
    background-color: #48484A;
}


.btn-text {
  background: none;
  border: none;
  color: #98989F;
  cursor: pointer;
  font-size: 0.875rem;
  padding: 0;
}

.btn-text:hover {
  color: white;
}

.btn-sm {
  padding: 0.25rem 0.75rem;
  border-radius: 0.25rem;
  font-size: 0.875rem;
  cursor: pointer;
  border: none;
  transition: background-color 0.2s;
}

.btn-danger {
  color: #F87171; /* red-400 */
  background-color: transparent;
}
.btn-danger:hover {
  background-color: rgba(239, 68, 68, 0.1); /* red-500/10 */
}

.btn-primary-outline {
  color: #818CF8; /* indigo-400 */
  background-color: transparent;
}
.btn-primary-outline:hover {
  background-color: rgba(99, 102, 241, 0.1); /* indigo-500/10 */
}

/* Invite Section Specifics */
.invite-form {
  display: flex;
  gap: 1rem;
  align-items: flex-end;
}

.flex-grow {
  flex-grow: 1;
}

.result-box {
  margin-top: 1rem;
  padding: 1rem;
  background-color: #1C1C1E;
  border-radius: 0.375rem;
  border: 1px solid rgba(99, 102, 241, 0.3); /* indigo-500/30 */
}

.result-label {
  color: #98989F;
  font-size: 0.875rem;
  margin-bottom: 0.25rem;
}

.result-label span {
  color: white;
}

.code-display {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

code {
  font-family: monospace;
  font-size: 1.5rem;
  color: #818CF8; /* indigo-400 */
  font-weight: 700;
}

.copied-msg {
  font-size: 0.75rem;
  color: #10B981; /* green-500 */
}

.success-msg {
  margin-top: 0.5rem;
  color: #10B981; /* green-500 */
  font-size: 0.875rem;
}

.error-msg {
  margin-top: 0.5rem;
  color: #EF4444; /* red-500 */
  font-size: 0.875rem;
}

/* User Table */
.table-container {
  overflow-x: auto;
}

.user-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}

.user-table th {
  padding: 0.75rem 1rem;
  color: #98989F;
  font-weight: 500;
  border-bottom: 1px solid #3A3A3C;
}

.user-table td {
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #3A3A3C;
  color: white;
}

.user-table tr:hover {
  background-color: rgba(58, 58, 60, 0.5); /* #3A3A3C/50 */
}

.username {
  font-weight: 500;
}

.text-right {
  text-align: right;
}

.badge {
  display: inline-block;
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  font-size: 0.75rem;
  font-weight: 500;
}

.badge-admin {
  background-color: rgba(99, 102, 241, 0.2); /* indigo-500/20 */
  color: #A5B4FC; /* indigo-300 */
}

.badge-user {
  background-color: #3A3A3C;
  color: #98989F;
}

.empty-state {
  text-align: center;
  padding: 2rem;
  color: #98989F;
}

/* Loader */
.loader {
  border: 4px solid #3A3A3C;
  border-top: 4px solid #4F46E5;
  border-radius: 50%;
  width: 40px;
  height: 40px;
  animation: spin 1s linear infinite;
  margin: 0 auto;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style>
