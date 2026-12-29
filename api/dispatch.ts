import { app } from '../server/app.js'

/** Single Vercel entry point for every nested /api/* route. */
export default {
  fetch(request: Request) {
    return app.fetch(request)
  },
}
