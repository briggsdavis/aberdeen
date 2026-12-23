import { X } from "@phosphor-icons/react"
import { motion } from "motion/react"
import { useEffect, useRef } from "react"
import type { MouseEvent } from "react"
import type { Id } from "../../convex/_generated/dataModel"
import { SignupForm } from "./email-signup"
import { useInternalLinkClick } from "./page-transition"

export type PopupContent = {
  _id?: Id<"popups">
  title: string
  message: string
  image: { alt: string; url: string } | null
  buttonLabel: string
  buttonUrl: string
  collectEmail?: boolean
}

export default function PopupDialog({
  onClose,
  popup,
  preview = false,
}: {
  onClose: () => void
  popup: PopupContent
  preview?: boolean
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const handleInternalLink = useInternalLinkClick()
  const external = /^https?:/i.test(popup.buttonUrl)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const root = document.documentElement
    const previousOverflow = root.style.overflow
    dialog.showModal()
    root.style.overflow = "hidden"
    return () => {
      root.style.overflow = previousOverflow
      dialog.close()
    }
  }, [])

  function handleButtonClick(event: MouseEvent<HTMLAnchorElement>) {
    if (preview) event.preventDefault()
    else handleInternalLink(event)
    onClose()
  }

  return (
    <motion.dialog
      animate={{ opacity: 1, y: 0 }}
      aria-labelledby="site-popup-title"
      className={`m-auto max-h-[90svh] w-[calc(100%-2rem)] overflow-y-auto overscroll-contain border-0 bg-oyster-white p-0 text-aberdeen-blue shadow-2xl backdrop:bg-kelp-ink/75 ${
        popup.image ? "max-w-3xl" : "max-w-lg"
      }`}
      data-lenis-prevent
      initial={{ opacity: 0, y: 16 }}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      ref={dialogRef}
    >
      <button
        aria-label="Close"
        className="absolute top-4 right-4 z-10 grid h-10 w-10 place-items-center rounded-full border border-aberdeen-blue/20 bg-oyster-white transition hover:bg-aberdeen-peach"
        onClick={onClose}
        type="button"
      >
        <X size={18} />
      </button>
      <div className={popup.image ? "grid md:grid-cols-2" : ""}>
        {popup.image ? (
          <img
            alt={popup.image.alt}
            className="h-52 w-full object-cover md:h-full md:min-h-96"
            src={popup.image.url}
          />
        ) : null}
        <div className="flex flex-col items-start justify-center p-6 pt-16 md:p-10 md:pt-16">
          <h2
            className="font-display text-4xl leading-none break-words md:text-5xl"
            id="site-popup-title"
          >
            {popup.title}
          </h2>
          {popup.message ? (
            <p className="mt-5 leading-7 whitespace-pre-line text-kelp-ink/80">{popup.message}</p>
          ) : null}
          {popup.collectEmail ? (
            <div className="mt-6 w-full">
              <SignupForm popupId={popup._id} preview={preview} />
            </div>
          ) : null}
          {popup.buttonLabel && popup.buttonUrl ? (
            <a
              className={`aberdeen-action rounded-full ${popup.collectEmail ? "mt-4" : "mt-8"}`}
              href={popup.buttonUrl}
              onClick={handleButtonClick}
              rel={external ? "noreferrer" : undefined}
              target={external ? "_blank" : undefined}
            >
              {popup.buttonLabel}
            </a>
          ) : null}
        </div>
      </div>
    </motion.dialog>
  )
}
