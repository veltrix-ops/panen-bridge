/** Config drizzle-kit: kasih tahu di mana schema, ke mana output migrasi, dan DB mana yang dituju. */
import 'dotenv/config'
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'mysql',
  schema: './server/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? '',
  },
  // strict: minta konfirmasi dulu sebelum statement yang berisiko dijalankan
  strict: true,
  verbose: true,
})
