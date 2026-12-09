import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Em desenvolvimento (npm run dev) o Vite repassa /api para a API local.
// No Docker, quem faz esse papel é o nginx (ver nginx.conf).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: { '/api': process.env.VITE_PROXY_API || 'http://localhost:8080' },
  },
});
