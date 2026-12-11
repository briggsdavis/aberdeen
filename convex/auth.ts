import { Password } from "@convex-dev/auth/providers/Password"
import { convexAuth } from "@convex-dev/auth/server"
import { ConvexError } from "convex/values"
import type { QueryCtx } from "./_generated/server"
import { normalizeEmail, roleForEmail } from "./access"

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Password({
      profile(params) {
        return { email: normalizeEmail(String(params.email ?? "")) }
      },
    }),
  ],
  callbacks: {
    async afterUserCreatedOrUpdated(ctx, { profile }) {
      if (!(await roleForEmail(ctx as unknown as QueryCtx, profile.email))) {
        throw new ConvexError("Only approved admin emails can sign up.")
      }
    },
    async beforeSessionCreation(ctx, { userId }) {
      const queryCtx = ctx as unknown as QueryCtx
      const user = await queryCtx.db.get("users", userId)
      if (!(await roleForEmail(queryCtx, user?.email))) {
        throw new ConvexError("This email is not approved for admin access.")
      }
    },
  },
})
