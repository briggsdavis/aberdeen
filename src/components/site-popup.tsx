import { useEffect, useRef, useState } from "react"
import { useLocation } from "react-router"
import { usePublicPopups } from "../lib/public-data"
import type { PublicPopup } from "../lib/public-data"
import PopupDialog from "./popup-dialog"

const week = 7 * 86_400_000

function storageKey(popup: PublicPopup) {
  return `aberdeen-popup-${popup._id}`
}

function wasSeen(popup: PublicPopup, now: number) {
  const key = storageKey(popup)
  if (popup.frequency === "visit") return sessionStorage.getItem(key) !== null
  const seenAt = localStorage.getItem(key)
  if (seenAt === null) return false
  return popup.frequency === "once" || now - Number(seenAt) < week
}

function markSeen(popup: PublicPopup) {
  const now = String(Date.now())
  sessionStorage.setItem(storageKey(popup), now)
  localStorage.setItem(storageKey(popup), now)
}

function matchesPage(popup: PublicPopup, pathname: string) {
  if (popup.page === "all") return true
  if (popup.page === "/menu") return pathname.startsWith("/menu")
  return popup.page === pathname
}

function isLive(popup: PublicPopup, now: number) {
  return (popup.startsAt ?? 0) <= now && now < (popup.endsAt ?? Infinity)
}

function visitorIsBusy() {
  return Boolean(
    document.activeElement?.matches("input, textarea, select, iframe") ||
    document.querySelector("dialog[open]"),
  )
}

export default function SitePopup({ playHomeIntro }: { playHomeIntro: boolean }) {
  const popups = usePublicPopups()
  const { pathname } = useLocation()
  const [openPopup, setOpenPopup] = useState<PublicPopup | null>(null)
  const hasShown = useRef(false)

  useEffect(() => {
    if (hasShown.current) return
    const now = Date.now()
    const popup = popups.find(
      (candidate) =>
        matchesPage(candidate, pathname) && isLive(candidate, now) && !wasSeen(candidate, now),
    )
    if (!popup) return

    let timer = 0
    const show = () => {
      if (visitorIsBusy()) {
        timer = window.setTimeout(show, 3000)
        return
      }
      hasShown.current = true
      markSeen(popup)
      setOpenPopup(popup)
    }
    timer = window.setTimeout(
      show,
      Math.max(popup.delaySeconds * 1000, playHomeIntro ? 5000 : 1200),
    )
    return () => window.clearTimeout(timer)
  }, [pathname, playHomeIntro, popups])

  return openPopup ? <PopupDialog onClose={() => setOpenPopup(null)} popup={openPopup} /> : null
}
