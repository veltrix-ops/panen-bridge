/* Entry point server API Node; flag --static sekalian serve hasil build frontend. */
import 'dotenv/config'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { app } from './app.js'
import { apiPort } from './env.js'

const withStatic = process.argv.includes('--static')

/* selain /api: kirim asset dist, sisanya fallback ke index.html (SPA routing) */
if (withStatic) {
  const assets = serveStatic({ root: './dist' })
  const fallback = serveStatic({ path: './dist/index.html' })
  const isApiPath = (path: string) => path === '/api' || path.startsWith('/api/')

  app.use('/*', (c, next) => (isApiPath(c.req.path) ? next() : assets(c, next)))
  app.get('*', (c, next) => (isApiPath(c.req.path) ? next() : fallback(c, next)))
}

const port = apiPort()

try {
  const server = serve({ fetch: app.fetch, port }, (info) => {
    const mode = withStatic ? 'API + dist statis' : 'API (dev)'
    console.log(`PanenBridge ${mode} berjalan di http://localhost:${info.port}`)
  })

  /* error listen (mis. port bentrok) muncul async, jadi ditangkap di sini */
  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      console.error(
        `Port ${port} sudah dipakai proses lain. Tutup proses tersebut atau ubah PORT di .env.`,
      )
    } else {
      console.error('Server API gagal berjalan:', error.message)
    }
    process.exit(1)
  })
} catch (error) {
  console.error('Server API gagal berjalan:', (error as Error).message)
  process.exit(1)
}
