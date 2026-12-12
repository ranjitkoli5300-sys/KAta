import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    server: {
      port: 5173,
    },
    define: {
      __KATA_API_URL__: JSON.stringify(env.VITE_API_URL || 'http://localhost:5000/api'),
      __KATA_GOOGLE_CLIENT_ID__: JSON.stringify(env.VITE_GOOGLE_CLIENT_ID || ''),
      __KATA_RAZORPAY_KEY_ID__: JSON.stringify(env.VITE_RAZORPAY_KEY_ID || ''),
    },
  };
});
