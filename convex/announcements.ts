import { ConvexError, v } from "convex/values"
import type { Infer } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireAdmin } from "./lib/admin"
import { requireLink, requireSchedule } from "./lib/validation"

const barValues = v.object({
  text: v.string(),
  boldText: v.string(),
  linkUrl: v.string(),
  textColor: v.string(),
  barColor: v.string(),
  startsAt: v.optional(v.number()),
  endsAt: v.optional(v.number()),
})

const hexColor = /^#[0-9a-f]{6}$/i

function cleanValues(values: Infer<typeof barValues>) {
  const text = values.text.trim()
  const boldText = values.boldText.trim()
  const linkUrl = values.linkUrl.trim()
  if (!text && !boldText) throw new ConvexError("Add some regular or bold text.")
  if (linkUrl) requireLink(linkUrl, "link")
  if (!hexColor.test(values.textColor) || !hexColor.test(values.barColor)) {
    throw new ConvexError("Enter each color as # and six characters, such as #2a3b92.")
  }
  requireSchedule(values)
  return { ...values, text, boldText, linkUrl }
}

export const getPublic = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("announcementBars")
      .withIndex("by_active", (q) => q.eq("active", true))
      .first()
  },
})

export const listAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx)
    return await ctx.db.query("announcementBars").order("desc").take(100)
  },
})

export const create = mutation({
  args: { values: barValues },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    return await ctx.db.insert("announcementBars", { ...cleanValues(args.values), active: false })
  },
})

export const update = mutation({
  args: { id: v.id("announcementBars"), values: barValues },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const { startsAt, endsAt, ...values } = cleanValues(args.values)
    await ctx.db.patch("announcementBars", args.id, { ...values, startsAt, endsAt })
    return null
  },
})

/** Only one bar can be on, so turning one on turns the others off. */
export const setActive = mutation({
  args: { id: v.id("announcementBars"), active: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    if (args.active) {
      const activeBars = await ctx.db
        .query("announcementBars")
        .withIndex("by_active", (q) => q.eq("active", true))
        .take(100)
      await Promise.all(
        activeBars.map((bar) => ctx.db.patch("announcementBars", bar._id, { active: false })),
      )
    }
    await ctx.db.patch("announcementBars", args.id, { active: args.active })
    return null
  },
})

export const remove = mutation({
  args: { id: v.id("announcementBars") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    await ctx.db.delete("announcementBars", args.id)
    return null
  },
})
