import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

function applyPublicAgentCors(req, res, next) {
  const urlPath = (req.url || '').split('?')[0]
  const isAgentArtifact =
    urlPath === '/agent-manifest.json'
    || urlPath === '/links.json'
    || urlPath.endsWith('.network.json')
    || urlPath.startsWith('/peer-demo/')

  if (isAgentArtifact) {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Accept, Content-Type')
    res.setHeader('Cache-Control', 'public, max-age=300')
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }
  }
  next()
}

const openAgenticWebCorsPlugin = {
  name: 'open-agentic-web-cors',
  configureServer(server) {
    server.middlewares.use(applyPublicAgentCors)
  },
  configurePreviewServer(server) {
    server.middlewares.use(applyPublicAgentCors)
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), openAgenticWebCorsPlugin],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8083',
        changeOrigin: true,
      },
    },
  },
})
