import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The public app runs on 5173; the admin gets its own port so both can run side by side.
export default defineConfig({
  plugins: [react()],
  server: { port: 5174 },
  preview: { port: 4174 },
})
