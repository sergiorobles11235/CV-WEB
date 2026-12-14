import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  site: 'https://sergiorobles11235.github.io',
  base: '/CV-WEB',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
});
