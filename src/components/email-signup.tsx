import { CheckCircle } from "@phosphor-icons/react"
import { ConvexError } from "convex/values"
import { useState } from "react"
import type { FormEvent } from "react"
import type { Id } from "../../convex/_generated/dataModel"
import { useSubscribe } from "../lib/public-data"
import { standardActionTone } from "../lib/standard-action"

type SignupState = "idle" | "submitting" | "success" | "error"

export function SignupForm({
  popupId,
  preview = false,
}: {
  popupId?: Id<"popups">
  preview?: boolean
}) {
  const subscribe = useSubscribe()
  const [state, setState] = useState<SignupState>("idle")
  const [message, setMessage] = useState("")

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!subscribe || state === "submitting") return
    const form = event.currentTarget
    const email = String(new FormData(form).get("email") ?? "")

    setState("submitting")
    setMessage("")
    try {
      if (!preview) await subscribe({ email, popupId })
      form.reset()
      setState("success")
      setMessage("Thank you. You're on the list.")
    } catch (error) {
      setState("error")
      setMessage(
        error instanceof ConvexError
          ? String(error.data)
          : "We could not sign you up. Please try again.",
      )
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <input
          aria-label="Email address"
          autoComplete="email"
          className="min-h-12 min-w-0 grow rounded-none border-0 border-b border-aberdeen-blue/45 bg-transparent px-0 font-body text-base text-kelp-ink transition outline-none placeholder:text-kelp-ink/60 focus:border-aberdeen-blue focus-visible:border-b-2 sm:basis-48"
          maxLength={320}
          name="email"
          placeholder="Email address"
          required
          type="email"
        />
        <button
          className="aberdeen-action standard-action shrink-0 disabled:pointer-events-none disabled:opacity-50"
          data-standard-action-tone={standardActionTone(1)}
          disabled={!subscribe || state === "submitting"}
          type="submit"
        >
          {state === "submitting" ? "Signing up…" : "Sign up"}
        </button>
      </div>
      <output
        aria-live="polite"
        className={`mt-2 flex min-h-5 items-center gap-2 text-sm ${
          state === "error" ? "text-danger" : "text-success"
        }`}
      >
        {state === "success" ? <CheckCircle size={18} weight="fill" /> : null}
        {message}
      </output>
    </form>
  )
}

function EmailSignup() {
  return (
    <section
      aria-labelledby="email-signup-title"
      className="mt-6 grid gap-4 border-t border-aberdeen-blue/20 pt-5 md:grid-cols-2 md:items-center md:gap-8"
    >
      <div>
        <h2 className="font-display text-3xl leading-none" id="email-signup-title">
          Join our mailing list
        </h2>
        <p className="mt-2 text-base text-kelp-ink">
          Sign up for updates and event announcements from Aberdeen.
        </p>
      </div>
      <SignupForm />
    </section>
  )
}

export default EmailSignup
