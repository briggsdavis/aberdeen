import type { MutationCtx, QueryCtx } from "../_generated/server"
import { requireAccess } from "../access"

type AdminCtx = QueryCtx | MutationCtx

export async function requireAdmin(ctx: AdminCtx) {
  const access = await requireAccess(ctx)
  return { email: access.email, userId: access.user._id }
}
