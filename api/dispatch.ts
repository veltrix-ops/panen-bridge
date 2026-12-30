// Jembatan ke Vercel: semua request /api dilempar ke app Hono yang sama dengan server lokal.
import { app } from '../server/app.js'

/** Single Vercel entry point for every nested /api/* route. */
export default {
  fetch(request: Request) {
    return app.fetch(request)
  },
}
