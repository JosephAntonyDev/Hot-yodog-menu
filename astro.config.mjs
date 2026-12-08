// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// Dirección pública: la usan las etiquetas para compartir (WhatsApp, Facebook) y los QR.
const site = process.env.SITE_URL ?? 'https://hot-yodog-menu.vercel.app';

export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'never',
  // /carta.html y /menu/7.html; Vercel (cleanUrls) los sirve como /carta y /menu/7.
  build: { format: 'file', inlineStylesheets: 'always' },
  integrations: [react()],
  // La barra de desarrollo de Astro tapa la barra flotante del pedido en el celular.
  devToolbar: { enabled: false },
});
