const ZONE = 'America/New_York'

function parts(date: Date, timeZone: string): { year: number; month: number; day: number; hour: number; minute: number; second: number } {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
  const bag: Record<string, string> = {}
  for (const part of fmt.formatToParts(date)) bag[part.type] = part.value
  return {
    year: Number(bag.year),
    month: Number(bag.month),
    day: Number(bag.day),
    hour: Number(bag.hour) % 24,
    minute: Number(bag.minute),
    second: Number(bag.second),
  }
}

function offsetMs(date: Date, timeZone: string): number {
  const local = parts(date, timeZone)
  const asUtc = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute, local.second)
  return asUtc - date.getTime()
}

/** Midnight on year-month-day in America/New_York, as a UTC instant. */
export function easternMidnight(year: number, month: number, day: number): Date {
  const wallAsUtc = Date.UTC(year, month - 1, day, 0, 0, 0)
  let utc = wallAsUtc
  for (let pass = 0; pass < 3; pass += 1) {
    utc = wallAsUtc - offsetMs(new Date(utc), ZONE)
  }
  return new Date(utc)
}

export type ReportMonth = {
  start: Date
  end: Date
  label: string
  year: number
  month: number
}

/** Previous calendar month in America/New_York. End is exclusive. */
export function previousEasternMonth(now = new Date()): ReportMonth {
  const local = parts(now, ZONE)
  let year = local.year
  let month = local.month - 1
  if (month < 1) {
    month = 12
    year -= 1
  }
  const start = easternMidnight(year, month, 1)
  const endMonth = month === 12 ? 1 : month + 1
  const endYear = month === 12 ? year + 1 : year
  const end = easternMidnight(endYear, endMonth, 1)
  const label = new Date(Date.UTC(year, month - 1, 15)).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
  return { start, end, label, year, month }
}

export function inHalfOpenRange(iso: string | null | undefined, start: Date, end: Date): boolean {
  if (!iso) return false
  const time = new Date(iso).getTime()
  return !Number.isNaN(time) && time >= start.getTime() && time < end.getTime()
}
