import { createRequire } from 'node:module'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const require = createRequire(import.meta.url)

// @radix-ui/react-select and react-dialog resolve different react-focus-scope
// versions; their focus traps can fight each other (infinite focus loop) when a
// Select opens inside a Dialog. Force the Dialog's copy for both.
const focus_scope_do_dialog = createRequire(
  require.resolve('@radix-ui/react-dialog')
).resolve('@radix-ui/react-focus-scope')

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@radix-ui/react-focus-scope': focus_scope_do_dialog,
    },
  },
})
