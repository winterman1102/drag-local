
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Plugin to remove 'use client' directives from KendoReact modules
function removeUseClient() {
  return {
    name: 'remove-use-client',
    enforce: "pre" as const,
    transform(code, id) {
      if (id.includes('node_modules/@progress/kendo-react') || id.includes('node_modules/@progress/kendo-react-common') || id.includes('node_modules/@progress/kendo-react-intl')) {
        return code.replace(/^\s*['"]use client['"];?\s*/gm, '');
      }
      return code;
    },
  };
}

export default defineConfig({
  plugins: [removeUseClient(), react()],
  base: '',
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler' // or "modern"
      }
    }
  }
})
