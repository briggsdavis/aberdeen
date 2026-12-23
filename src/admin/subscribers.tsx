import { DownloadSimple, EnvelopeSimple, MagnifyingGlass, Trash } from "@phosphor-icons/react"
import { useMutation, useQuery } from "convex/react"
import { useState } from "react"
import { api } from "../../convex/_generated/api"
import type { Doc } from "../../convex/_generated/dataModel"
import { EmptyState, Input, Modal, PageHeading, PrimaryButton, SecondaryButton } from "./ui"

type Subscriber = Doc<"subscribers">

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" })

function signupSource({ popupTitle }: Subscriber) {
  return popupTitle ?? "Footer"
}

function downloadCsv(subscribers: Subscriber[]) {
  const rows = subscribers.map(
    (subscriber) =>
      `${subscriber.email},${new Date(subscriber._creationTime).toISOString()},"${signupSource(subscriber).replaceAll('"', '""')}"`,
  )
  const url = URL.createObjectURL(
    new Blob([["Email Address,Signed Up,Source", ...rows].join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  )
  const link = document.createElement("a")
  link.href = url
  link.download = "aberdeen-subscribers.csv"
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function Subscribers() {
  const subscribers = useQuery(api.subscribers.listAdmin)
  const removeSubscriber = useMutation(api.subscribers.remove)
  const [search, setSearch] = useState("")
  const [target, setTarget] = useState<Subscriber | null>(null)
  const [removing, setRemoving] = useState(false)
  const [removeError, setRemoveError] = useState("")

  const needle = search.trim().toLowerCase()
  const filtered = (subscribers ?? []).filter(({ email }) => email.includes(needle))

  const confirmRemove = async () => {
    if (!target) return
    setRemoving(true)
    setRemoveError("")
    try {
      await removeSubscriber({ id: target._id })
      setTarget(null)
    } catch {
      setRemoveError("The subscriber could not be removed. Please try again.")
    }
    setRemoving(false)
  }

  return (
    <div className="grid gap-6">
      <PageHeading
        actions={
          <PrimaryButton
            disabled={!subscribers?.length}
            onClick={() => downloadCsv(subscribers ?? [])}
            type="button"
          >
            <DownloadSimple size={16} /> Download CSV
          </PrimaryButton>
        }
        description="People who joined the mailing list from the website footer or a pop-up."
        title="Subscribers"
      />
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-kelp-ink/15 bg-white p-4 shadow-sm">
        <div className="relative grow">
          <MagnifyingGlass
            className="absolute top-1/2 left-3 -translate-y-1/2 text-kelp-ink/45"
            size={17}
          />
          <Input
            aria-label="Search subscribers"
            className="pl-9"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search email"
            value={search}
          />
        </div>
        {subscribers ? (
          <p className="text-sm text-kelp-ink/60">
            {subscribers.length.toLocaleString("en-US")}{" "}
            {subscribers.length === 1 ? "subscriber" : "subscribers"}
          </p>
        ) : null}
      </div>
      {filtered.length === 0 ? (
        <EmptyState>
          <div>
            <EnvelopeSimple className="mx-auto mb-2 text-kelp-ink/45" size={28} />
            {subscribers === undefined
              ? "Loading subscribers…"
              : subscribers.length
                ? "No subscribers match this search."
                : "No one has signed up yet."}
          </div>
        </EmptyState>
      ) : (
        <ul className="overflow-hidden rounded-xl border border-kelp-ink/15 bg-white shadow-sm">
          {filtered.map((subscriber) => (
            <li
              className="flex items-center gap-4 border-b border-kelp-ink/10 px-4 py-3 last:border-0"
              key={subscriber._id}
            >
              <div className="min-w-0 grow">
                <p className="truncate text-sm font-semibold text-kelp-ink/90">
                  {subscriber.email}
                </p>
                <p className="mt-0.5 truncate text-xs text-kelp-ink/60">
                  {signupSource(subscriber)}
                </p>
              </div>
              <p className="shrink-0 text-xs text-kelp-ink/60">
                {dateFormat.format(subscriber._creationTime)}
              </p>
              <button
                aria-label={`Remove ${subscriber.email}`}
                className="rounded-md p-1.5 text-kelp-ink/45 hover:bg-danger/10 hover:text-danger"
                onClick={() => {
                  setRemoveError("")
                  setTarget(subscriber)
                }}
                type="button"
              >
                <Trash size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {target ? (
        <Modal onClose={() => !removing && setTarget(null)} title="Remove subscriber?">
          <div className="grid gap-5">
            <p className="text-sm leading-6 break-words text-kelp-ink/80">
              {target.email} will be removed from the mailing list. This cannot be undone.
            </p>
            {removeError ? <p className="text-sm text-danger">{removeError}</p> : null}
            <div className="flex justify-end gap-3">
              <SecondaryButton disabled={removing} onClick={() => setTarget(null)} type="button">
                Cancel
              </SecondaryButton>
              <button
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-danger px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-danger/80 disabled:pointer-events-none disabled:opacity-50"
                disabled={removing}
                onClick={() => void confirmRemove()}
                type="button"
              >
                <Trash size={16} /> {removing ? "Removing…" : "Remove"}
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
