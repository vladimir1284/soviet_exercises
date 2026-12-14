<script lang="ts">
  import { _ } from 'svelte-i18n'
  import { createEventDispatcher } from 'svelte'

  export let isWebView: boolean = false
  export let demoLoading: boolean = false

  const dispatch = createEventDispatcher<{
    emailCode: void
    emailPassword: void
    google: void
    demo: void
  }>()

  let mode: 'signIn' | 'signUp' = 'signIn'
</script>

<div class="space-y-3">
  {#if mode === 'signIn'}
    <!-- Option 1 – Email code -->
    <button
      class="w-full btn btn-primary btn-lg"
      on:click={() => dispatch('emailCode')}
    >
      <!-- Sparkle / magic icon -->
      <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" />
      </svg>
      {$_('auth.signInWithCode')}
    </button>

    <!-- Option 2 – Email + password -->
    <button
      class="w-full btn btn-secondary btn-lg"
      on:click={() => dispatch('emailPassword')}
    >
      <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </svg>
      {$_('auth.signInWithPassword')}
    </button>
  {:else}
    <!-- Option 1 – Email code for Sign Up -->
    <button
      class="w-full btn btn-primary btn-lg"
      on:click={() => dispatch('emailCode')}
    >
      <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" />
      </svg>
      {$_('auth.signUpWithCode')}
    </button>

    <!-- Option 2 – Email + password for Sign Up -->
    <button
      class="w-full btn btn-secondary btn-lg"
      on:click={() => dispatch('emailPassword')}
    >
      <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </svg>
      {$_('auth.signUpWithPassword')}
    </button>
  {/if}

  <!-- Divider + Google (only in secure browsers) -->
  {#if !isWebView}
    <div class="relative py-1">
      <div class="absolute inset-0 flex items-center">
        <div class="w-full border-t border-surface-200 dark:border-surface-700" />
      </div>
      <div class="relative flex justify-center text-sm">
        <span class="px-4 bg-surface-50 dark:bg-surface-950 text-surface-500 dark:text-surface-400">
          {$_('auth.orContinueWith')}
        </span>
      </div>
    </div>

    <button class="w-full btn btn-secondary btn-lg" on:click={() => dispatch('google')}>
      <svg class="w-5 h-5" viewBox="0 0 24 24">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
      {$_('auth.continueWith', { values: { provider: 'Google' } })}
    </button>
  {/if}

  <!-- Demo session – no account needed -->
  <div class="relative py-1">
    <div class="absolute inset-0 flex items-center">
      <div class="w-full border-t border-surface-200 dark:border-surface-700" />
    </div>
    <div class="relative flex justify-center text-sm">
      <span class="px-4 bg-surface-50 dark:bg-surface-950 text-surface-500 dark:text-surface-400">
        {$_('auth.orTryIt')}
      </span>
    </div>
  </div>

  <button class="w-full btn btn-secondary btn-lg" on:click={() => dispatch('demo')} disabled={demoLoading}>
    {#if demoLoading}
      <div class="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
    {:else}
      <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M5 3l14 9-14 9V3z" />
      </svg>
    {/if}
    {$_('auth.tryDemo')}
  </button>

  <p class="text-center text-xs text-surface-500 dark:text-surface-400">
    {$_('auth.demoHint')}
  </p>

  <!-- Toggle -->
  <div class="mt-4 text-center text-sm text-surface-500 dark:text-surface-400">
    {#if mode === 'signIn'}
      {$_('auth.noAccount')}
      <button class="text-accent font-medium hover:underline ml-1" on:click={() => mode = 'signUp'}>
        {$_('auth.signUp')}
      </button>
    {:else}
      {$_('auth.haveAccount')}
      <button class="text-accent font-medium hover:underline ml-1" on:click={() => mode = 'signIn'}>
        {$_('auth.signIn')}
      </button>
    {/if}
  </div>
</div>
