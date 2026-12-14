const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

interface SiteverifyResponse {
  success: boolean
  'error-codes'?: string[]
}

/**
 * Validate a Turnstile token server-side. Never call this from the browser.
 */
export async function verifyTurnstileToken(secret: string, token: string | undefined, remoteIp?: string) {
  if (!token) return { success: false, errors: ['missing-input-response'] }

  const body = new URLSearchParams({ secret, response: token })
  if (remoteIp) body.set('remoteip', remoteIp)

  const response = await fetch(SITEVERIFY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })

  const result = (await response.json()) as SiteverifyResponse
  return { success: result.success === true, errors: result['error-codes'] || [] }
}
