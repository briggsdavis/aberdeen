import { FlagBanner, PencilSimple, Plus, Trash } from "@phosphor-icons/react"
import { useMutation, useQuery } from "convex/react"
import { ConvexError } from "convex/values"
import { useState } from "react"
import { api } from "../../convex/_generated/api"
import type { Doc, Id } from "../../convex/_generated/dataModel"
import AnnouncementBar from "../components/announcement-bar"
import type { AnnouncementContent } from "../components/announcement-bar"
import { toDateInput } from "../lib/date-input"
import { useNow } from "../lib/use-now"
import { ScheduleDates, StatusBadge, parseDate } from "./schedule"
import { EmptyState, Field, Input, Modal, PageHeading, PrimaryButton, SecondaryButton } from "./ui"

type Bar = Doc<"announcementBars">

type BarForm = AnnouncementContent & {
  id?: Id<"announcementBars">
  startsAt: string
  endsAt: string
}

const emptyBar: BarForm = {
  text: "",
  boldText: "",
  linkUrl: "",
  textColor: "#fff8f0",
  barColor: "#2a3b92",
  startsAt: "",
  endsAt: "",
}

function toForm(bar: Bar): BarForm {
  return {
    id: bar._id,
    text: bar.text,
    boldText: bar.boldText,
    linkUrl: bar.linkUrl,
    textColor: bar.textColor,
    barColor: bar.barColor,
    startsAt: bar.startsAt === undefined ? "" : toDateInput(bar.startsAt),
    endsAt: bar.endsAt === undefined ? "" : toDateInput(bar.endsAt),
  }
}

function ColorField({
  label,
  onChange,
  value,
}: {
  label: string
  onChange: (value: string) => void
  value: string
}) {
  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1.5 text-xs font-semibold tracking-wide text-kelp-ink/80">
        {label}
      </legend>
      <div className="flex gap-2">
        <input
          aria-label={`${label} picker`}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-kelp-ink/15 bg-white p-1"
          onChange={(event) => onChange(event.target.value)}
          type="color"
          value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"}
        />
        <Input
          aria-label={`${label} code`}
          maxLength={7}
          onChange={(event) => onChange(event.target.value)}
          pattern="#[0-9a-fA-F]{6}"
          required
          title="# and six characters, such as #2a3b92"
          value={value}
        />
      </div>
    </fieldset>
  )
}

export default function AnnouncementsEditor() {
  const bars = useQuery(api.announcements.listAdmin)
  const createBar = useMutation(api.announcements.create)
  const updateBar = useMutation(api.announcements.update)
  const setActive = useMutation(api.announcements.setActive)
  const removeBar = useMutation(api.announcements.remove)
  const [editing, setEditing] = useState<BarForm | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const now = useNow()

  function openEditor(form: BarForm) {
    setError("")
    setEditing(form)
  }

  function change(values: Partial<BarForm>) {
    setEditing((current) => (current ? { ...current, ...values } : current))
  }

  function save({ id, startsAt, endsAt, ...content }: BarForm) {
    setError("")
    setSaving(true)
    const values = { ...content, startsAt: parseDate(startsAt), endsAt: parseDate(endsAt) }
    const request = id ? updateBar({ id, values }) : createBar({ values })
    void request
      .then(() => setEditing(null))
      .catch((saveError: unknown) => {
        setError(
          saveError instanceof ConvexError
            ? String(saveError.data)
            : "The announcement bar could not be saved. Please try again.",
        )
      })
      .finally(() => setSaving(false))
  }

  return (
    <div className="grid gap-6">
      <PageHeading
        actions={
          <PrimaryButton onClick={() => openEditor(emptyBar)}>
            <Plus size={17} /> Add bar
          </PrimaryButton>
        }
        description="A slim message across the top of every page. New bars start turned off. One bar can be on at a time, so turning one on turns off the other."
        title="Announcement bar"
      />
      {bars === undefined ? (
        <EmptyState>Loading announcement bars...</EmptyState>
      ) : bars.length === 0 ? (
        <EmptyState>
          <div>
            <FlagBanner className="mx-auto mb-2 text-kelp-ink/45" size={28} />
            No announcement bars yet.
          </div>
        </EmptyState>
      ) : (
        <div className="grid gap-4">
          {bars.map((bar) => {
            const name = `${bar.text} ${bar.boldText}`.trim()
            return (
              <article
                className="overflow-hidden rounded-xl border border-kelp-ink/15 bg-white shadow-sm"
                key={bar._id}
              >
                <AnnouncementBar bar={bar} />
                <div className="flex flex-wrap items-center gap-4 p-4">
                  <div className="min-w-48 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge item={bar} now={now} />
                      <p className="min-w-0 text-xs font-medium break-all text-aberdeen-blue">
                        {bar.linkUrl || "No link"}
                      </p>
                    </div>
                    <ScheduleDates item={bar} />
                  </div>
                  <div className="flex items-center gap-1">
                    <SecondaryButton
                      className="mr-2"
                      onClick={() => void setActive({ id: bar._id, active: !bar.active })}
                      type="button"
                    >
                      {bar.active ? "Turn off" : "Turn on"}
                    </SecondaryButton>
                    <button
                      aria-label={`Edit ${name}`}
                      className="rounded-lg p-2.5 text-kelp-ink/45 hover:bg-aberdeen-peach/40 hover:text-aberdeen-blue"
                      onClick={() => openEditor(toForm(bar))}
                      type="button"
                    >
                      <PencilSimple size={17} />
                    </button>
                    <button
                      aria-label={`Delete ${name}`}
                      className="rounded-lg p-2.5 text-kelp-ink/45 hover:bg-danger/10 hover:text-danger"
                      onClick={() => {
                        if (window.confirm(`Permanently delete "${name}"?`)) {
                          void removeBar({ id: bar._id })
                        }
                      }}
                      type="button"
                    >
                      <Trash size={17} />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
      {editing ? (
        <Modal
          onClose={() => setEditing(null)}
          title={editing.id ? "Edit announcement bar" : "Add announcement bar"}
          wide
        >
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              save(editing)
            }}
          >
            <div className="grid gap-1.5">
              <p className="text-xs font-semibold tracking-wide text-kelp-ink/80">Preview</p>
              <div className="overflow-hidden rounded-lg border border-kelp-ink/15">
                <AnnouncementBar
                  bar={
                    editing.text || editing.boldText
                      ? editing
                      : { ...editing, text: "Your announcement will", boldText: "appear here" }
                  }
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Regular text">
                <Input
                  onChange={(event) => change({ text: event.target.value })}
                  value={editing.text}
                />
              </Field>
              <Field label="Bold text">
                <Input
                  onChange={(event) => change({ boldText: event.target.value })}
                  value={editing.boldText}
                />
              </Field>
            </div>
            <Field
              hint="Optional. The whole bar opens this link, such as /events or https://"
              label="Link"
            >
              <Input
                onChange={(event) => change({ linkUrl: event.target.value })}
                value={editing.linkUrl}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <ColorField
                label="Bar color"
                onChange={(barColor) => change({ barColor })}
                value={editing.barColor}
              />
              <ColorField
                label="Text color"
                onChange={(textColor) => change({ textColor })}
                value={editing.textColor}
              />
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
            </div>
            {error ? (
              <p className="rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
                {error}
              </p>
            ) : null}
            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <SecondaryButton onClick={() => setEditing(null)} type="button">
                Cancel
              </SecondaryButton>
              <PrimaryButton disabled={saving} type="submit">
                {saving ? "Saving..." : "Save bar"}
              </PrimaryButton>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
