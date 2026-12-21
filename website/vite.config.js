import { defineConfig } from 'vite'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'

const securityHeaders = {
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Content-Security-Policy': "default-src 'self'; base-uri 'self'; object-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; connect-src 'self' http: https: ws: wss:; frame-ancestors 'none'; form-action 'self'",
}

// Vite's React refresh client injects a small inline bootstrap script while
// developing. Production preview remains on the stricter policy above.
const developmentSecurityHeaders = {
  ...securityHeaders,
  'Content-Security-Policy': securityHeaders['Content-Security-Policy'].replace("script-src 'self'", "script-src 'self' 'unsafe-inline'"),
}

// Serve the website over HTTPS with the PROCTR certificate (`npm run make-cert` in backend).
// The website then calls the backend over HTTPS too (see src/config/apiConfig.js).
const certDir = fileURLToPath(new URL('../certs/', import.meta.url))
const https = existsSync(`${certDir}server.crt`) && existsSync(`${certDir}server.key`)
  ? { cert: readFileSync(`${certDir}server.crt`), key: readFileSync(`${certDir}server.key`) }
  : undefined
if (!https) console.warn('[PROCTR] certs/server.crt not found: the website runs on plain HTTP. Run "npm run make-cert" in backend.')

// https://vite.dev/config/
export default defineConfig({
  server: { host: '0.0.0.0', headers: developmentSecurityHeaders, https },
  preview: { headers: securityHeaders, https },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
})
