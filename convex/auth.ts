import { Password } from "@convex-dev/auth/providers/Password"
import { convexAuth } from "@convex-dev/auth/server"
import { ConvexError } from "convex/values"
import { scrypt } from "hash-wasm"
import type { QueryCtx } from "./_generated/server"
import { normalizeEmail, roleForEmail } from "./access"

const deriveKey = (password: string, salt: string) =>
  scrypt({
    password: password.normalize("NFKC"),
    salt,
    costFactor: 16384,
    blockSize: 16,
    parallelism: 1,
    hashLength: 64,
    outputType: "hex",
  })

function constantTimeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Password({
      crypto: {
        async hashSecret(password) {
          const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
            b.toString(16).padStart(2, "0"),
          ).join("")
          return `${salt}:${await deriveKey(password, salt)}`
        },
        async verifySecret(password, hash) {
          const parts = hash.split(":")
          if (parts.length !== 2) return false
          const [salt, key] = parts as [string, string]
          return constantTimeEqual(await deriveKey(password, salt), key.toLowerCase())
        },
      },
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
