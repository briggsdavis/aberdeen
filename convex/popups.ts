import { ConvexError, v } from "convex/values"
import type { Infer } from "convex/values"
import type { Doc, Id } from "./_generated/dataModel"
import { mutation, query } from "./_generated/server"
import type { MutationCtx, QueryCtx } from "./_generated/server"
import { requireAdmin } from "./lib/admin"
import { mediaUrl } from "./mediaUrl"

const popupValues = v.object({
  title: v.string(),
  message: v.string(),
  imageMediaId: v.optional(v.id("mediaAssets")),
  buttonLabel: v.string(),
  buttonUrl: v.string(),
  page: v.string(),
  frequency: v.union(v.literal("visit"), v.literal("week"), v.literal("once")),
  delaySeconds: v.number(),
  startsAt: v.optional(v.number()),
  endsAt: v.optional(v.number()),
})

function cleanValues(values: Infer<typeof popupValues>) {
  const title = values.title.trim()
  const buttonLabel = values.buttonLabel.trim()
  const buttonUrl = values.buttonUrl.trim()
  if (!title) throw new ConvexError("Add a title.")
  if (Boolean(buttonLabel) !== Boolean(buttonUrl)) {
    throw new ConvexError("Add both button text and a button link, or leave both blank.")
  }
  if (buttonUrl && !/^(\/(?!\/)|https?:\/\/|mailto:|tel:)/i.test(buttonUrl)) {
    throw new ConvexError("Start the button link with / or https://")
  }
  if (
    values.startsAt !== undefined &&
    values.endsAt !== undefined &&
    values.endsAt <= values.startsAt
  ) {
    throw new ConvexError("The end time must be after the start time.")
  }
  if (!(values.delaySeconds >= 0 && values.delaySeconds <= 60)) {
    throw new ConvexError("The delay must be between 0 and 60 seconds.")
  }
  return {
    title,
    message: values.message.trim(),
    imageMediaId: values.imageMediaId,
    buttonLabel,
    buttonUrl,
    page: values.page,
    frequency: values.frequency,
    delaySeconds: values.delaySeconds,
    startsAt: values.startsAt,
    endsAt: values.endsAt,
  }
}

async function popupImage(ctx: QueryCtx, popup: Doc<"popups">) {
  if (!popup.imageMediaId) return null
  const media = await ctx.db.get("mediaAssets", popup.imageMediaId)
  if (!media) return null
  const url = media.storageId ? await mediaUrl(ctx, media.storageId) : media.sourceUrl
  return url ? { alt: media.alt, url } : null
}

async function syncUsage(ctx: MutationCtx, popupId: Id<"popups">, mediaId?: Id<"mediaAssets">) {
  const slotKey = `popup:${popupId}`
  const existing = await ctx.db
    .query("mediaUsages")
    .withIndex("by_page_and_slotKey", (q) => q.eq("page", "popups").eq("slotKey", slotKey))
    .unique()
  if (!mediaId) {
    if (existing) await ctx.db.delete("mediaUsages", existing._id)
    return
  }
  if (existing) {
    await ctx.db.patch("mediaUsages", existing._id, { mediaId })
  } else {
    await ctx.db.insert("mediaUsages", { mediaId, page: "popups", slotKey, role: "content" })
  }
}

export const listPublic = query({
  args: {},
  handler: async (ctx) => {
    const popups = await ctx.db
      .query("popups")
      .withIndex("by_active", (q) => q.eq("active", true))
      .order("desc")
      .take(50)
    return await Promise.all(
      popups.map(async (popup) => ({
        _id: popup._id,
        title: popup.title,
        message: popup.message,
        image: await popupImage(ctx, popup),
        buttonLabel: popup.buttonLabel,
        buttonUrl: popup.buttonUrl,
        page: popup.page,
        frequency: popup.frequency,
        delaySeconds: popup.delaySeconds,
        startsAt: popup.startsAt,
        endsAt: popup.endsAt,
      })),
    )
  },
})

export const listAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx)
    const popups = await ctx.db.query("popups").order("desc").take(100)
    return await Promise.all(
      popups.map(async (popup) => ({ ...popup, image: await popupImage(ctx, popup) })),
    )
  },
})

export const create = mutation({
  args: { values: popupValues },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const values = cleanValues(args.values)
    const id = await ctx.db.insert("popups", { ...values, active: false, updatedAt: Date.now() })
    await syncUsage(ctx, id, values.imageMediaId)
    return id
  },
})

export const update = mutation({
  args: { id: v.id("popups"), values: popupValues },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const values = cleanValues(args.values)
    await ctx.db.patch("popups", args.id, { ...values, updatedAt: Date.now() })
    await syncUsage(ctx, args.id, values.imageMediaId)
    return null
  },
})

export const setActive = mutation({
  args: { id: v.id("popups"), active: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    await ctx.db.patch("popups", args.id, { active: args.active, updatedAt: Date.now() })
    return null
  },
})

export const remove = mutation({
  args: { id: v.id("popups") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    await syncUsage(ctx, args.id)
    await ctx.db.delete("popups", args.id)
    return null
  },
})
