import { app } from '../server/app'

// Vercel Function catch-all: seluruh /api/* ditangani oleh satu instance Hono.
export default {
  fetch(request: Request) {
    return app.fetch(request)
  },
}
