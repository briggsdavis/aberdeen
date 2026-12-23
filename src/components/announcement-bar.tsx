import { X } from "@phosphor-icons/react"
import { useInternalLinkClick } from "./page-transition"

export type AnnouncementContent = {
  text: string
  boldText: string
  linkUrl: string
  textColor: string
  barColor: string
}

export default function AnnouncementBar({
  bar,
  onClose,
}: {
  bar: AnnouncementContent
  /** Leave out to show a preview, where the link and close button do nothing. */
  onClose?: () => void
}) {
  const handleInternalLink = useInternalLinkClick()
  const external = /^https?:/i.test(bar.linkUrl)
  const className = "block px-12 py-3 text-center text-sm leading-5 break-words"
  const message = (
    <>
      {bar.text} {bar.boldText ? <strong className="font-bold">{bar.boldText}</strong> : null}
    </>
  )

  return (
    <div className="relative" style={{ backgroundColor: bar.barColor, color: bar.textColor }}>
      {bar.linkUrl && onClose ? (
        <a
          className={`${className} -outline-offset-4`}
          href={bar.linkUrl}
          onClick={handleInternalLink}
          rel={external ? "noreferrer" : undefined}
          target={external ? "_blank" : undefined}
        >
          {message}
        </a>
      ) : (
        <p className={className}>{message}</p>
      )}
      {onClose ? (
        <button
          aria-label="Close announcement"
          className="absolute top-1/2 right-1 grid h-10 w-10 -translate-y-1/2 place-items-center opacity-80 transition-opacity duration-200 hover:opacity-100 md:right-4"
          onClick={onClose}
          type="button"
        >
          <X size={16} />
        </button>
      ) : (
        <X
          aria-hidden="true"
          className="absolute top-1/2 right-4 -translate-y-1/2 opacity-80 md:right-7"
          size={16}
        />
      )}
    </div>
  )
}
