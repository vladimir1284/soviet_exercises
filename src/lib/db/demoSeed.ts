import type { D1Database, D1PreparedStatement } from '@cloudflare/workers-types'
import type { DbUser } from './index'

// Prefix that marks a throwaway reviewer account. Used by scripts/purge_demo_users.sql
export const DEMO_CLERK_PREFIX = 'demo_'

export interface DemoSeedOptions {
  localDate: string // YYYY-MM-DD in the visitor's timezone
  timezoneOffset: number // minutes east of UTC, e.g. -300 for EST
  locale: string
}

interface CycleBlueprint {
  maxReps: number
  repsPerSet: number
  setsPerDay: number
  daysPerWeek: number
  durationWeeks: number
  startDaysAgo: number
  endDaysAgo: number | null // null = still active
  metricValues: string[] // one per metric, same order as the exercise metrics
}

interface ExerciseBlueprint {
  name: string
  nameEn: string
  icon: string
  color: string
  sortOrder: number
  metrics: { label: string; unit: string | null }[]
  cycles: CycleBlueprint[]
  // Sets already logged today, so the reviewer lands on a day in progress
  setsToday: number
}

// Rest days match the default user_settings seeded below: Sunday and Saturday
const REST_DAYS = [0, 6]

const BLUEPRINT: ExerciseBlueprint[] = [
  {
    name: 'Flexiones',
    nameEn: 'Push-ups',
    icon: '💪',
    color: '#6366f1',
    sortOrder: 1,
    metrics: [{ label: 'Peso corporal', unit: 'kg' }],
    cycles: [
      {
        maxReps: 22,
        repsPerSet: 11,
        setsPerDay: 5,
        daysPerWeek: 5,
        durationWeeks: 2,
        startDaysAgo: 38,
        endDaysAgo: 11,
        metricValues: ['78'],
      },
      {
        maxReps: 30,
        repsPerSet: 15,
        setsPerDay: 5,
        daysPerWeek: 5,
        durationWeeks: 2,
        startDaysAgo: 10,
        endDaysAgo: null,
        metricValues: ['76'],
      },
    ],
    setsToday: 2,
  },
  {
    // Cycle older than its duration, so the reviewer sees the recalibration prompt
    name: 'Dominadas',
    nameEn: 'Pull-ups',
    icon: '🏋️',
    color: '#ef4444',
    sortOrder: 2,
    metrics: [{ label: 'Lastre', unit: 'kg' }],
    cycles: [
      {
        maxReps: 12,
        repsPerSet: 6,
        setsPerDay: 4,
        daysPerWeek: 4,
        durationWeeks: 2,
        startDaysAgo: 21,
        endDaysAgo: null,
        metricValues: ['0'],
      },
    ],
    setsToday: 1,
  },
  {
    name: 'Abdominales',
    nameEn: 'Sit-ups',
    icon: '🔥',
    color: '#f59e0b',
    sortOrder: 3,
    metrics: [],
    cycles: [
      {
        maxReps: 40,
        repsPerSet: 20,
        setsPerDay: 6,
        daysPerWeek: 5,
        durationWeeks: 2,
        startDaysAgo: 5,
        endDaysAgo: null,
        metricValues: [],
      },
    ],
    setsToday: 3,
  },
]

const pad = (n: number) => String(n).padStart(2, '0')

function shiftDate(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const shifted = new Date(Date.UTC(y, m - 1, d) + days * 86400000)
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`
}

function weekdayOf(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

// Build the same local-ISO shape the app writes: 2025-01-10T09:30:00-05:00
function localISO(dateStr: string, minutesFromMidnight: number, offsetMinutes: number): string {
  const hours = Math.floor(minutesFromMidnight / 60)
  const minutes = minutesFromMidnight % 60
  const sign = offsetMinutes >= 0 ? '+' : '-'
  const abs = Math.abs(offsetMinutes)
  return `${dateStr}T${pad(hours)}:${pad(minutes)}:00${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
}

// Deterministic variation so the charts don't look like a flat line
function repsFor(blueprint: CycleBlueprint, dayIndex: number, setIndex: number): number {
  const fade = setIndex === blueprint.setsPerDay - 1 ? 2 : 0
  const wobble = (dayIndex * 3 + setIndex) % 4 === 0 ? -1 : 0
  return Math.max(1, blueprint.repsPerSet - fade + wobble)
}

/**
 * Create a throwaway user with a few weeks of believable training history.
 * Everything is scoped to the new user, so concurrent reviewers never collide.
 */
export async function seedDemoUser(db: D1Database, opts: DemoSeedOptions): Promise<DbUser> {
  const clerkId = `${DEMO_CLERK_PREFIX}${crypto.randomUUID()}`
  const shortId = clerkId.slice(DEMO_CLERK_PREFIX.length, DEMO_CLERK_PREFIX.length + 8)

  const user = await db
    .prepare('INSERT INTO users (clerk_id, email, name, locale) VALUES (?, ?, ?, ?) RETURNING *')
    .bind(clerkId, `demo+${shortId}@sovietfit.app`, 'Demo', opts.locale)
    .first<DbUser>()

  if (!user) throw new Error('Failed to create demo user')

  await db
    .prepare('INSERT INTO user_settings (user_id, rest_days) VALUES (?, ?)')
    .bind(user.id, JSON.stringify(REST_DAYS))
    .run()

  const pending: D1PreparedStatement[] = []

  for (const exerciseBlueprint of BLUEPRINT) {
    const exercise = await db
      .prepare(
        'INSERT INTO exercises (user_id, name, name_en, icon, color, sort_order) VALUES (?, ?, ?, ?, ?, ?) RETURNING id',
      )
      .bind(
        user.id,
        exerciseBlueprint.name,
        exerciseBlueprint.nameEn,
        exerciseBlueprint.icon,
        exerciseBlueprint.color,
        exerciseBlueprint.sortOrder,
      )
      .first<{ id: number }>()

    if (!exercise) throw new Error('Failed to create demo exercise')

    const metricIds: number[] = []
    for (const metric of exerciseBlueprint.metrics) {
      const row = await db
        .prepare('INSERT INTO exercise_metrics (exercise_id, label, unit) VALUES (?, ?, ?) RETURNING id')
        .bind(exercise.id, metric.label, metric.unit)
        .first<{ id: number }>()
      if (row) metricIds.push(row.id)
    }

    for (const cycleBlueprint of exerciseBlueprint.cycles) {
      const startDate = shiftDate(opts.localDate, -cycleBlueprint.startDaysAgo)
      const isActive = cycleBlueprint.endDaysAgo === null
      const endDate = isActive
        ? null
        : localISO(shiftDate(opts.localDate, -cycleBlueprint.endDaysAgo!), 20 * 60, opts.timezoneOffset)

      const cycle = await db
        .prepare(
          `INSERT INTO cycles
             (exercise_id, max_reps, reps_per_set, sets_per_day, days_per_week, duration_weeks, start_date, end_date, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
        )
        .bind(
          exercise.id,
          cycleBlueprint.maxReps,
          cycleBlueprint.repsPerSet,
          cycleBlueprint.setsPerDay,
          cycleBlueprint.daysPerWeek,
          cycleBlueprint.durationWeeks,
          startDate,
          endDate,
          isActive ? 1 : 0,
        )
        .first<{ id: number }>()

      if (!cycle) throw new Error('Failed to create demo cycle')

      cycleBlueprint.metricValues.forEach((value, index) => {
        const metricId = metricIds[index]
        if (!metricId) return
        pending.push(
          db
            .prepare('INSERT INTO cycle_metric_values (cycle_id, metric_id, value) VALUES (?, ?, ?)')
            .bind(cycle.id, metricId, value),
        )
      })

      // Past days: full sessions on training days, nothing on rest days
      const lastDayAgo = cycleBlueprint.endDaysAgo ?? 1
      let dayNumber = 0
      for (let daysAgo = cycleBlueprint.startDaysAgo; daysAgo >= lastDayAgo; daysAgo--) {
        const date = shiftDate(opts.localDate, -daysAgo)
        if (REST_DAYS.includes(weekdayOf(date))) continue
        dayNumber++

        for (let setIndex = 0; setIndex < cycleBlueprint.setsPerDay; setIndex++) {
          pending.push(
            db
              .prepare(
                'INSERT INTO sets (cycle_id, reps_completed, completed_at, day_number, set_number) VALUES (?, ?, ?, ?, ?)',
              )
              .bind(
                cycle.id,
                repsFor(cycleBlueprint, dayNumber, setIndex),
                localISO(date, 7 * 60 + setIndex * 90, opts.timezoneOffset),
                dayNumber,
                setIndex + 1,
              ),
          )
        }
      }

      // Today: a partial session, whatever the weekday, so there is something to finish
      if (isActive) {
        dayNumber++
        for (let setIndex = 0; setIndex < exerciseBlueprint.setsToday; setIndex++) {
          pending.push(
            db
              .prepare(
                'INSERT INTO sets (cycle_id, reps_completed, completed_at, day_number, set_number) VALUES (?, ?, ?, ?, ?)',
              )
              .bind(
                cycle.id,
                repsFor(cycleBlueprint, dayNumber, setIndex),
                localISO(opts.localDate, 7 * 60 + setIndex * 90, opts.timezoneOffset),
                dayNumber,
                setIndex + 1,
              ),
          )
        }
      }
    }
  }

  // D1 caps statements per batch, so send them in chunks
  const CHUNK_SIZE = 50
  for (let i = 0; i < pending.length; i += CHUNK_SIZE) {
    await db.batch(pending.slice(i, i + CHUNK_SIZE))
  }

  return user
}
