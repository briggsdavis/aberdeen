import { ConvexError } from "convex/values"

export function requireLink(url: string, label: string) {
  if (!/^(\/(?!\/)|https?:\/\/|mailto:|tel:)/i.test(url)) {
    throw new ConvexError(`Start the ${label} with / or https://`)
  }
}

export function requireSchedule({ startsAt, endsAt }: { startsAt?: number; endsAt?: number }) {
  if (startsAt !== undefined && endsAt !== undefined && endsAt <= startsAt) {
    throw new ConvexError("The end time must be after the start time.")
  }
}
