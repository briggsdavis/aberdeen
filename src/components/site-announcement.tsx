import { useEffect, useRef, useState } from "react"
import { usePublicAnnouncement } from "../lib/public-data"
import { useNow } from "../lib/use-now"
import AnnouncementBar from "./announcement-bar"

// Matches the --announcement-height transition in index.css.
const slideDuration = 700

function storageKey(id: string) {
  return `aberdeen-announcement-closed-${id}`
}

/**
 * Pinned to the top of every page. Its height is published as --announcement-height, which
 * animates and moves the bar, the header, and the page content together.
 */
export default function SiteAnnouncement({ enterDelay }: { enterDelay: number }) {
  const announcement = usePublicAnnouncement()
  const now = useNow()
  const [closedId, setClosedId] = useState<string | null>(null)
  const [shown, setShown] = useState<typeof announcement>(null)
  const ref = useRef<HTMLElement>(null)

  const live =
    announcement &&
    (announcement.startsAt ?? 0) <= now &&
    now < (announcement.endsAt ?? Infinity) &&
    closedId !== announcement._id &&
    sessionStorage.getItem(storageKey(announcement._id)) === null
      ? announcement
      : null
  const open = shown !== null && live?._id === shown._id
  const shownId = shown?._id

  // Bring in the live bar, first letting any other bar finish sliding out.
  useEffect(() => {
    if (open || (!shownId && !live)) return
    const timer = window.setTimeout(
      () => setShown(shownId ? null : live),
      shownId ? slideDuration : enterDelay,
    )
    return () => window.clearTimeout(timer)
  }, [enterDelay, live, open, shownId])

  useEffect(() => {
    const element = ref.current
    if (!open || !element) return
    const root = document.documentElement
    const observer = new ResizeObserver(() => {
      root.style.setProperty("--announcement-height", `${element.offsetHeight}px`)
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
      root.style.removeProperty("--announcement-height")
    }
  }, [open])

  if (!shown) return null

  function close(id: string) {
    sessionStorage.setItem(storageKey(id), "true")
    setClosedId(id)
  }

  return (
    <section
      aria-label="Announcement"
      className="fixed inset-x-0 top-0 z-[45] translate-y-[calc(var(--announcement-height)-100%)]"
      inert={!open}
      ref={ref}
    >
      <AnnouncementBar bar={open ? live : shown} onClose={() => close(shown._id)} />
    </section>
  )
}
