import { Trash } from "@phosphor-icons/react"
import { useMutation, useQuery } from "convex/react"
import { useState } from "react"
import { api } from "../../convex/_generated/api"
import { EmptyState, Field, Input, PageHeading, PrimaryButton, inputClass } from "./ui"

type Role = "super" | "admin"

const ROLE_LABEL: Record<Role, string> = { super: "Super admin", admin: "Admin" }

export default function AccessEditor() {
  const me = useQuery(api.access.me)
  const rows = useQuery(api.access.list)
  const add = useMutation(api.access.add)
  const remove = useMutation(api.access.remove)
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<Role>("admin")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError("")
    try {
      await fn()
      return true
    } catch (err) {
      const data = (err as { data?: unknown }).data
      setError(typeof data === "string" ? data : "Something went wrong. Try again.")
      return false
    } finally {
      setBusy(false)
    }
  }

  if (me === undefined || rows === undefined) {
    return <p className="text-sm text-kelp-ink/60">Loading…</p>
  }
  if (!me || me.role === "admin") {
    return <EmptyState>You don't have access to this page.</EmptyState>
  }

  return (
    <div className="grid gap-6">
      <PageHeading
        title="Access"
        description="Approve an email so that person can create an admin account. Super admins can also approve other admins."
      />
      <form
        className="flex flex-wrap items-end gap-3 rounded-xl border border-kelp-ink/15 bg-white p-5 shadow-sm"
        onSubmit={async (event) => {
          event.preventDefault()
          if (await run(() => add({ email, role }))) setEmail("")
        }}
      >
        <div className="min-w-56 flex-1">
          <Field label="Email">
            <Input
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              required
              type="email"
              value={email}
            />
          </Field>
        </div>
        <Field label="Role">
          <select
            className={inputClass}
            onChange={(event) => setRole(event.target.value as Role)}
            value={role}
          >
            <option value="admin">Admin</option>
            <option value="super">Super admin</option>
          </select>
        </Field>
        <PrimaryButton disabled={busy || !email} type="submit">
          Add access
        </PrimaryButton>
        {error ? (
          <p className="w-full rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>
        ) : null}
      </form>
      {rows.length === 0 ? (
        <EmptyState>
          {me.role === "master" ? "No one has access yet." : "You haven't added anyone yet."}
        </EmptyState>
      ) : (
        <ul className="divide-y divide-kelp-ink/10 rounded-xl border border-kelp-ink/15 bg-white shadow-sm">
          {rows.map((row) => (
            <li className="flex items-center gap-3 px-5 py-3.5 text-sm" key={row._id}>
              <div className="min-w-0 grow">
                <p className="truncate font-semibold">{row.email}</p>
                {me.role === "master" ? (
                  <p className="truncate text-xs text-kelp-ink/60">Added by {row.addedBy}</p>
                ) : null}
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  row.role === "super"
                    ? "bg-aberdeen-blue/10 text-aberdeen-blue"
                    : "bg-kelp-ink/5 text-kelp-ink/70"
                }`}
              >
                {ROLE_LABEL[row.role]}
              </span>
              {row.canRemove ? (
                <button
                  aria-label="Remove access"
                  className="grid h-9 w-9 place-items-center rounded-lg text-kelp-ink/60 transition hover:bg-danger/10 hover:text-danger"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm(`Remove access for ${row.email}? They'll be signed out.`)) {
                      void run(() => remove({ id: row._id }))
                    }
                  }}
                  title="Remove access"
                  type="button"
                >
                  <Trash size={17} />
                </button>
              ) : (
                <span className="w-9" />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
