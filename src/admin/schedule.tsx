export type Scheduled = { active: boolean; startsAt?: number; endsAt?: number }

const statusStyles = {
  Live: "bg-success/10 text-success",
  Scheduled: "bg-aberdeen-blue/10 text-aberdeen-blue",
  Ended: "bg-aberdeen-peach/40 text-kelp-ink/60",
  Off: "bg-aberdeen-peach/40 text-kelp-ink/60",
}

function scheduleStatus(item: Scheduled, now: number): keyof typeof statusStyles {
  if (!item.active) return "Off"
  if (item.endsAt !== undefined && item.endsAt <= now) return "Ended"
  if (item.startsAt !== undefined && item.startsAt > now) return "Scheduled"
  return "Live"
}

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(
    timestamp,
  )
}

export function parseDate(value: string) {
  return value ? new Date(value).getTime() : undefined
}

export function StatusBadge({ item, now }: { item: Scheduled; now: number }) {
  const status = scheduleStatus(item, now)
  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusStyles[status]}`}>
      {status}
    </span>
  )
}

export function ScheduleDates({ item }: { item: Scheduled }) {
  if (item.startsAt === undefined && item.endsAt === undefined) return null
  return (
    <p className="mt-1 text-xs text-kelp-ink/60">
      {item.startsAt === undefined ? "" : `From ${formatDate(item.startsAt)} `}
      {item.endsAt === undefined ? "" : `Until ${formatDate(item.endsAt)}`}
    </p>
  )
}
