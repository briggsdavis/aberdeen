import { ConvexError, v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireAdmin } from "./lib/admin"

const emailPattern = /^[a-z0-9_][^\s@<>,;"]*@[^\s@<>,;"]+\.[^\s@<>,;"]+$/

export const subscribe = mutation({
  args: { email: v.string(), popupId: v.optional(v.id("popups")) },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase()
    if (email.length > 320 || !emailPattern.test(email)) {
      throw new ConvexError("Please enter a valid email address.")
    }

    const existing = await ctx.db
      .query("subscribers")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique()
    if (existing) return null
    const popup = args.popupId ? await ctx.db.get("popups", args.popupId) : null
    await ctx.db.insert("subscribers", { email, popupTitle: popup?.title })
    return null
  },
})

export const listAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx)
    return await ctx.db.query("subscribers").order("desc").take(10000)
  },
})

export const remove = mutation({
  args: { id: v.id("subscribers") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    await ctx.db.delete("subscribers", args.id)
    return null
  },
})
