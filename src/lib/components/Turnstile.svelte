<script lang="ts">
  import { onDestroy, onMount } from 'svelte'
  import { browser } from '$app/environment'

  export let siteKey: string
  export let action: string = 'turnstile-spin-v2'

  interface TurnstileApi {
    render: (container: HTMLElement, options: Record<string, unknown>) => string
    execute: (container: HTMLElement) => void
    reset: (widgetId: string) => void
    remove: (widgetId: string) => void
  }

  const turnstileApi = () => (browser ? ((window as unknown as { turnstile?: TurnstileApi }).turnstile ?? null) : null)

  const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

  let container: HTMLDivElement
  let widgetId: string | null = null
  let pending: { resolve: (token: string) => void; reject: (reason: Error) => void } | null = null

  function loadScript(): Promise<void> {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`)
    if (existing) {
      if (turnstileApi()) return Promise.resolve()
      return new Promise((resolve, reject) => {
        existing.addEventListener('load', () => resolve(), { once: true })
        existing.addEventListener('error', () => reject(new Error('Turnstile script failed to load')), { once: true })
      })
    }

    return new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = SCRIPT_SRC
      script.async = true
      script.defer = true
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('Turnstile script failed to load'))
      document.head.appendChild(script)
    })
  }

  function settle(token: string | null, error?: string) {
    if (!pending) return
    const current = pending
    pending = null
    if (token) current.resolve(token)
    else current.reject(new Error(error || 'turnstile-failed'))
  }

  onMount(async () => {
    if (!browser || !siteKey) return

    try {
      await loadScript()
    } catch (e) {
      console.error('Turnstile unavailable:', e)
      return
    }

    const turnstile = turnstileApi()
    if (!turnstile) return

    // execution/appearance "execute" keeps the widget out of the way until the
    // visitor actually asks for the demo
    widgetId = turnstile.render(container, {
      sitekey: siteKey,
      action,
      execution: 'execute',
      appearance: 'execute',
      callback: (token: string) => settle(token),
      'error-callback': (code: string) => settle(null, code),
      'timeout-callback': () => settle(null, 'timeout'),
    })
  })

  onDestroy(() => {
    if (!browser || !widgetId) return
    turnstileApi()?.remove(widgetId)
    widgetId = null
  })

  /** Run the challenge and resolve with a token to send to the server. */
  export function execute(): Promise<string> {
    const turnstile = turnstileApi()
    if (!turnstile || !widgetId) return Promise.reject(new Error('turnstile-not-ready'))

    settle(null, 'superseded')
    turnstile.reset(widgetId)

    return new Promise<string>((resolve, reject) => {
      pending = { resolve, reject }
      // execute() takes the container, unlike reset()/remove() which take the widget id
      turnstile.execute(container)
    })
  }
</script>

<div bind:this={container} class="flex justify-center" />
