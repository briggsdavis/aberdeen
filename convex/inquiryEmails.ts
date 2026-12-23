import { Resend } from "@convex-dev/resend"
import { components } from "./_generated/api"
import type { Doc } from "./_generated/dataModel"
import { env } from "./_generated/server"
import type { MutationCtx } from "./_generated/server"

const resend = new Resend(components.resend, { testMode: false })

const sender = "Aberdeen Website <inquiries@the-aberdeen.com>"

const defaultRecipients = [
  "alexandrahebert@the-aberdeen.com",
  "info@violetdoorhospitalitygroup.com",
  "marketing@violetdoorgroup.com",
]

const typeLabels: Record<Doc<"inquiries">["type"], string> = {
  contact: "General contact",
  privateEvent: "Private event",
}

function recipients() {
  const override = (env.INQUIRY_RECIPIENTS ?? "")
    .split(",")
    .map((address) => address.trim())
    .filter(Boolean)
  return override.length ? override : defaultRecipients
}

export async function sendInquiryNotification(
  ctx: MutationCtx,
  inquiry: Pick<Doc<"inquiries">, "type" | "name" | "email" | "phone" | "message">,
) {
  const name = inquiry.name.replace(/\s+/g, " ")
  const typeLabel = typeLabels[inquiry.type]

  return await resend.sendEmail(ctx, {
    from: sender,
    to: recipients(),
    replyTo: [inquiry.email],
    subject: `${typeLabel} inquiry from ${name}`,
    text: [
      `Name: ${name}`,
      `Email: ${inquiry.email}`,
      `Phone: ${inquiry.phone ?? "Not provided"}`,
      `Inquiry type: ${typeLabel}`,
      "",
      "Message:",
      inquiry.message,
    ].join("\n"),
  })
}
