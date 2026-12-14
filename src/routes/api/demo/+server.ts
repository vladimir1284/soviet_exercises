import { json } from '@sveltejs/kit'
import { dev } from '$app/environment'
import type { RequestHandler } from './$types'
import { queries, formatDbExercise, formatDbCycle, formatDbSet } from '$db'
import { seedDemoUser } from '$lib/db/demoSeed'
import { verifyTurnstileToken } from '$lib/server/turnstile'

// Create a throwaway demo account, pre-filled with training history.
// Each visitor gets their own, so reviewers never overwrite each other.
export const POST: RequestHandler = async ({ request, platform }) => {
  const db = platform?.env?.DB
  if (!db) {
    return json({ error: 'Database not available' }, { status: 500 })
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      localDate?: string
      timezoneOffset?: number
      locale?: string
      turnstileToken?: string
    }
    const { localDate, timezoneOffset, locale, turnstileToken } = body

    if (!localDate || typeof timezoneOffset !== 'number') {
      return json({ error: 'Local date and timezone offset required' }, { status: 400 })
    }

    // Bot check: this endpoint is anonymous and writes rows, so it is gated on Turnstile.
    const turnstileSecret = platform?.env?.TURNSTILE_SECRET
    if (turnstileSecret) {
      const verification = await verifyTurnstileToken(
        turnstileSecret,
        turnstileToken,
        request.headers.get('CF-Connecting-IP') || undefined,
      )
      if (!verification.success) {
        console.warn('Turnstile rejected a demo request:', verification.errors.join(', '))
        return json({ error: 'Bot verification failed' }, { status: 403 })
      }
    } else if (!dev) {
      // Fail closed: without the secret bound there is no protection at all
      console.error('TURNSTILE_SECRET is not configured, refusing to create demo accounts')
      return json({ error: 'Demo temporarily unavailable' }, { status: 503 })
    }

    const user = await seedDemoUser(db, {
      localDate,
      timezoneOffset,
      locale: locale === 'en' ? 'en' : 'es',
    })

    const exercisesResult = await queries.getExercisesByUser(db, user.id)
    const cyclesResult = await queries.getActiveCyclesByUser(db, user.id)
    const todaySetsResult = await queries.getTodaySetsByUser(db, user.id, localDate, timezoneOffset)
    const settingsDb = await queries.getSettingsByUser(db, user.id)

    return json({
      user: {
        id: user.id,
        clerkId: user.clerk_id,
        email: user.email,
        name: user.name,
        locale: user.locale,
        theme: user.theme,
      },
      exercises: (exercisesResult.results || []).map(formatDbExercise),
      cycles: (cyclesResult.results || []).map(formatDbCycle),
      todaySets: (todaySetsResult.results || []).map(formatDbSet),
      settings: settingsDb
        ? {
            defaultSetsPerDay: settingsDb.default_sets_per_day,
            defaultDaysPerWeek: settingsDb.default_days_per_week,
            defaultCycleWeeks: settingsDb.default_cycle_weeks,
            restDays: JSON.parse(settingsDb.rest_days || '[]'),
            notificationEnabled: settingsDb.notification_enabled === 1,
            notificationTime: settingsDb.notification_time,
          }
        : null,
    })
  } catch (error) {
    console.error('Demo session error:', error)
    return json({ error: 'Internal server error' }, { status: 500 })
  }
}
