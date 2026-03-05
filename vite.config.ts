import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  define: {
    // By default, Vite doesn't include shims for Node.js
    // necessary for aws-amplify or cognito to work
    global: 'globalThis',
  },
});
