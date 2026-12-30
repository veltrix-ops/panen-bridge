/* Baca env server + default-nya untuk dev lokal. */
export function sessionCookieName(): string {
  return process.env.SESSION_COOKIE_NAME || 'pb_session'
}

/* APP_ORIGIN boleh lebih dari satu, dipisah koma */
export function appOrigins(): string[] {
  const configured = process.env.APP_ORIGIN || 'http://localhost:5173'
  return configured
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
}

export function apiPort(): number {
  return Number(process.env.PORT || 8787)
}
