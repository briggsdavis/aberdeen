import { Eye, Megaphone, PencilSimple, Plus, Trash } from "@phosphor-icons/react"
import { useMutation, useQuery } from "convex/react"
import type { FunctionReturnType } from "convex/server"
import { ConvexError } from "convex/values"
import { useEffect, useState } from "react"
import { api } from "../../convex/_generated/api"
import type { Id } from "../../convex/_generated/dataModel"
import PopupDialog from "../components/popup-dialog"
import type { PopupContent } from "../components/popup-dialog"
import { toDateInput } from "../lib/date-input"
import MediaLibrary from "./media-library"
import {
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeading,
  PrimaryButton,
  SecondaryButton,
  Textarea,
  inputClass,
} from "./ui"

type Popup = FunctionReturnType<typeof api.popups.listAdmin>[number]

type PopupForm = PopupContent & {
  id?: Id<"popups">
  imageMediaId?: Id<"mediaAssets">
  page: string
  frequency: Popup["frequency"]
  delaySeconds: string
  startsAt: string
  endsAt: string
}

const emptyPopup: PopupForm = {
  title: "",
  message: "",
  image: null,
  buttonLabel: "",
  buttonUrl: "",
  page: "all",
  frequency: "visit",
  delaySeconds: "2",
  startsAt: "",
  endsAt: "",
}

const pageLabels: Record<string, string> = {
  all: "Every page",
  "/": "Home",
  "/about": "About",
  "/menu": "All menus",
  "/events": "Events",
  "/staff": "Staff",
  "/contact": "Contact",
}

const frequencyLabels: Record<Popup["frequency"], string> = {
  visit: "Once per visit",
  week: "Once a week",
  once: "Only once",
}

const statusStyles = {
  Live: "bg-success/10 text-success",
  Scheduled: "bg-aberdeen-blue/10 text-aberdeen-blue",
  Ended: "bg-aberdeen-peach/40 text-kelp-ink/60",
  Off: "bg-aberdeen-peach/40 text-kelp-ink/60",
}

const iconButton =
  "rounded-lg p-2.5 text-kelp-ink/45 hover:bg-aberdeen-peach/40 hover:text-aberdeen-blue"

function popupStatus(popup: Popup, now: number): keyof typeof statusStyles {
  if (!popup.active) return "Off"
  if (popup.endsAt !== undefined && popup.endsAt <= now) return "Ended"
  if (popup.startsAt !== undefined && popup.startsAt > now) return "Scheduled"
  return "Live"
}

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(
    timestamp,
  )
}

function parseDate(value: string) {
  return value ? new Date(value).getTime() : undefined
}

function toForm(popup: Popup): PopupForm {
  return {
    id: popup._id,
    title: popup.title,
    message: popup.message,
    image: popup.image,
    imageMediaId: popup.imageMediaId,
    buttonLabel: popup.buttonLabel,
    buttonUrl: popup.buttonUrl,
    page: popup.page,
    frequency: popup.frequency,
    delaySeconds: String(popup.delaySeconds),
    startsAt: popup.startsAt === undefined ? "" : toDateInput(popup.startsAt),
    endsAt: popup.endsAt === undefined ? "" : toDateInput(popup.endsAt),
  }
}

export default function PopupsEditor() {
  const popups = useQuery(api.popups.listAdmin)
  const createPopup = useMutation(api.popups.create)
  const updatePopup = useMutation(api.popups.update)
  const setActive = useMutation(api.popups.setActive)
  const removePopup = useMutation(api.popups.remove)
  const [editing, setEditing] = useState<PopupForm | null>(null)
  const [previewing, setPreviewing] = useState<PopupContent | null>(null)
  const [showMedia, setShowMedia] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => window.clearInterval(timer)
  }, [])

  function openEditor(form: PopupForm) {
    setError("")
    setEditing(form)
  }

  function change(values: Partial<PopupForm>) {
    setEditing((current) => (current ? { ...current, ...values } : current))
  }

  function save(form: PopupForm) {
    setError("")
    setSaving(true)
    const values = {
      title: form.title,
      message: form.message,
      imageMediaId: form.imageMediaId,
      buttonLabel: form.buttonLabel,
      buttonUrl: form.buttonUrl,
      page: form.page,
      frequency: form.frequency,
      delaySeconds: Number(form.delaySeconds),
      startsAt: parseDate(form.startsAt),
      endsAt: parseDate(form.endsAt),
    }
    const request = form.id ? updatePopup({ id: form.id, values }) : createPopup({ values })
    void request
      .then(() => setEditing(null))
      .catch((saveError: unknown) => {
        setError(
          saveError instanceof ConvexError
            ? String(saveError.data)
            : "The pop-up could not be saved. Please try again.",
        )
      })
      .finally(() => setSaving(false))
  }

  return (
    <div className="grid gap-6">
      <PageHeading
        actions={
          <PrimaryButton onClick={() => openEditor(emptyPopup)}>
            <Plus size={17} /> Add pop-up
          </PrimaryButton>
        }
        description="Announce news and offers on the site. New pop-ups start turned off. If several are live on a page, visitors see the newest one first."
        title="Pop-ups"
      />
      {popups === undefined ? (
        <EmptyState>Loading pop-ups...</EmptyState>
      ) : popups.length === 0 ? (
        <EmptyState>
          <div>
            <Megaphone className="mx-auto mb-2 text-kelp-ink/45" size={28} />
            No pop-ups yet.
          </div>
        </EmptyState>
      ) : (
        <div className="grid gap-3">
          {popups.map((popup) => {
            const status = popupStatus(popup, now)
            return (
              <article
                className="flex flex-wrap items-center gap-4 rounded-xl border border-kelp-ink/15 bg-white p-4 shadow-sm"
                key={popup._id}
              >
                {popup.image ? (
                  <img
                    alt=""
                    className="h-20 w-28 rounded-lg bg-aberdeen-peach/40 object-cover"
                    src={popup.image.url}
                  />
                ) : null}
                <div className="min-w-48 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold break-words text-kelp-ink">
                      {popup.title}
                    </h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusStyles[status]}`}
                    >
                      {status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-aberdeen-blue">
                    {pageLabels[popup.page] ?? popup.page} · {frequencyLabels[popup.frequency]}
                  </p>
                  {popup.startsAt !== undefined || popup.endsAt !== undefined ? (
                    <p className="mt-1 text-xs text-kelp-ink/60">
                      {popup.startsAt === undefined ? "" : `From ${formatDate(popup.startsAt)} `}
                      {popup.endsAt === undefined ? "" : `Until ${formatDate(popup.endsAt)}`}
                    </p>
                  ) : null}
                </div>
                <div className="flex items-center gap-1">
                  <SecondaryButton
                    className="mr-2"
                    onClick={() => void setActive({ id: popup._id, active: !popup.active })}
                    type="button"
                  >
                    {popup.active ? "Turn off" : "Turn on"}
                  </SecondaryButton>
                  <button
                    aria-label={`Preview ${popup.title}`}
                    className={iconButton}
                    onClick={() => setPreviewing(popup)}
                    type="button"
                  >
                    <Eye size={17} />
                  </button>
                  <button
                    aria-label={`Edit ${popup.title}`}
                    className={iconButton}
                    onClick={() => openEditor(toForm(popup))}
                    type="button"
                  >
                    <PencilSimple size={17} />
                  </button>
                  <button
                    aria-label={`Delete ${popup.title}`}
                    className="rounded-lg p-2.5 text-kelp-ink/45 hover:bg-danger/10 hover:text-danger"
                    onClick={() => {
                      if (window.confirm(`Permanently delete ${popup.title}?`)) {
                        void removePopup({ id: popup._id })
                      }
                    }}
                    type="button"
                  >
                    <Trash size={17} />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
      {editing ? (
        <Modal onClose={() => setEditing(null)} title={editing.id ? "Edit pop-up" : "Add pop-up"}>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              save(editing)
            }}
          >
            <Field label="Title">
              <Input
                onChange={(event) => change({ title: event.target.value })}
                required
                value={editing.title}
              />
            </Field>
            <Field label="Message">
              <Textarea
                onChange={(event) => change({ message: event.target.value })}
                value={editing.message}
              />
            </Field>
            <div className="flex flex-wrap items-center gap-3">
              {editing.image ? (
                <img alt="" className="h-20 w-28 rounded-lg object-cover" src={editing.image.url} />
              ) : null}
              <SecondaryButton onClick={() => setShowMedia(true)} type="button">
                {editing.imageMediaId ? "Change image" : "Add image"}
              </SecondaryButton>
              {editing.imageMediaId ? (
                <SecondaryButton
                  onClick={() => change({ image: null, imageMediaId: undefined })}
                  type="button"
                >
                  Remove image
                </SecondaryButton>
              ) : null}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field hint="Optional" label="Button text">
                <Input
                  onChange={(event) => change({ buttonLabel: event.target.value })}
                  value={editing.buttonLabel}
                />
              </Field>
              <Field hint="Such as /events or https://" label="Button link">
                <Input
                  onChange={(event) => change({ buttonUrl: event.target.value })}
                  value={editing.buttonUrl}
                />
              </Field>
              <Field label="Show on">
                <select
                  className={inputClass}
                  onChange={(event) => change({ page: event.target.value })}
                  value={editing.page}
                >
                  {Object.entries(pageLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="How often each visitor sees it">
                <select
                  className={inputClass}
                  onChange={(event) =>
                    change({ frequency: event.target.value as Popup["frequency"] })
                  }
                  value={editing.frequency}
                >
                  {Object.entries(frequencyLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field hint="Optional" label="Start">
                <Input
                  onChange={(event) => change({ startsAt: event.target.value })}
                  type="datetime-local"
                  value={editing.startsAt}
                />
              </Field>
              <Field hint="Optional" label="End">
                <Input
                  onChange={(event) => change({ endsAt: event.target.value })}
                  type="datetime-local"
                  value={editing.endsAt}
                />
              </Field>
              <Field label="Delay in seconds">
                <Input
                  max={60}
                  min={0}
                  onChange={(event) => change({ delaySeconds: event.target.value })}
                  required
                  type="number"
                  value={editing.delaySeconds}
                />
              </Field>
            </div>
            {error ? (
              <p className="rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
                {error}
              </p>
            ) : null}
            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <SecondaryButton
                className="mr-auto"
                onClick={() => setPreviewing(editing)}
                type="button"
              >
                <Eye size={17} /> Preview
              </SecondaryButton>
              <SecondaryButton onClick={() => setEditing(null)} type="button">
                Cancel
              </SecondaryButton>
              <PrimaryButton disabled={saving} type="submit">
                {saving ? "Saving..." : "Save pop-up"}
              </PrimaryButton>
            </div>
          </form>
        </Modal>
      ) : null}
      {showMedia ? (
        <Modal onClose={() => setShowMedia(false)} title="Choose pop-up image" wide>
          <MediaLibrary
            acceptedKinds={["image"]}
            onSelect={(selection) => {
              change({
                image: { alt: selection.alt, url: selection.url },
                imageMediaId: selection.id,
              })
              setShowMedia(false)
            }}
            selectedId={editing?.imageMediaId}
          />
        </Modal>
      ) : null}
      {previewing ? (
        <PopupDialog onClose={() => setPreviewing(null)} popup={previewing} preview />
      ) : null}
    </div>
  )
}
