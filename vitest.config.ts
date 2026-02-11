import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'url';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
    plugins: [vue()],
    resolve: {
        alias: {
            '~': fileURLToPath(new URL('./app', import.meta.url)),
            '@': fileURLToPath(new URL('./app', import.meta.url)),
            '@services': fileURLToPath(new URL('./app/services', import.meta.url)),
            '@helpers': fileURLToPath(new URL('./app/helpers', import.meta.url)),
        },
    },
    test: {
        globals: true,
        environment: 'happy-dom',
        setupFiles: ['./tests/setup.ts'],
        include: ['tests/**/*.test.ts'],
    },
});
