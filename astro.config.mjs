import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://1cascade.github.io',
  base: '/inkf-recap-2026',
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
