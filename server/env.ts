export function sessionCookieName(): string {
  return process.env.SESSION_COOKIE_NAME || 'pb_session'
}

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
