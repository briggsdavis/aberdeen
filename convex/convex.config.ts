import resend from "@convex-dev/resend/convex.config"
import { defineApp } from "convex/server"
import { v } from "convex/values"

const app = defineApp({ env: { INQUIRY_RECIPIENTS: v.optional(v.string()) } })

app.use(resend)

export default app
