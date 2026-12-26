import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// Stops the build when the Supabase values are missing or wrong, so a broken
// website is never put online
function checkSupabaseValues(mode) {
  const env = loadEnv(mode, '.')
  const url = env.VITE_SUPABASE_URL ?? ''
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ''

  if (!/^https:\/\/[^/\s]+$/.test(url)) {
    throw new Error('VITE_SUPABASE_URL must look like https://abcd.supabase.co with nothing after it')
  }
  if (!key || /\s/.test(key)) {
    throw new Error('VITE_SUPABASE_PUBLISHABLE_KEY is missing or has a space in it')
  }
  if (key.startsWith('sb_secret_')) {
    throw new Error('That is the SECRET key. Use the publishable key, everyone can see this value')
  }
}

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  if (command === 'build') checkSupabaseValues(mode)
  return {
    plugins: [react()],
    build: { chunkSizeWarningLimit: 700 }, // in kB, the site is about 145 kB when compressed
  }
})
