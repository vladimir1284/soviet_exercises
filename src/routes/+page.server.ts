import type { PageServerLoad } from './$types'
import { env } from '$env/dynamic/private'

// The Turnstile site key is public, but it lives in the Cloudflare config next to
// the secret, so it is read server-side and handed to the page.
export const load: PageServerLoad = ({ platform }) => {
  return {
    turnstileSiteKey: platform?.env?.PUBLIC_TURNSTILE_SITE_KEY || env.PUBLIC_TURNSTILE_SITE_KEY || '',
  }
}
