import { z } from "zod";
import { isDate } from "./schedule.js";
import { dateKey, findSlot } from "./planner.js";
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const maybeDate = z
  .string()
  .max(10)
  .refine((s) => !s || isDate(s));
const maybeTime = z
  .string()
  .refine((s) => !s || /^([01]\d|2[0-3]):[0-5]\d$/.test(s));
export const draftSchema = z.object({
  kind: z.enum(["task", "event"]),
  title: z.string().trim().max(120),
  date: maybeDate,
  time: maybeTime,
  minutes: z.number().int().min(1).max(600).nullable(),
  location: z.string().max(300),
  notes: z.string().max(1500),
});
export const responseSchema = z
  .object({
    intent: z.enum(["chat", "clarify", "draft", "cancel"]),
    reply: z.string().trim().min(1).max(5000),
    draft: draftSchema.nullable(),
  })
  .refine((r) => !["chat", "cancel"].includes(r.intent) || r.draft === null)
  .refine((r) => r.intent !== "draft" || r.draft !== null);
const imageSchema = z.object({
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  data: z
    .string()
    .min(1)
    .max(Math.ceil(MAX_IMAGE_BYTES / 3) * 4),
});
export const requestSchema = z
  .object({
    message: z.string().trim().max(3000),
    image: imageSchema.optional(),
    history: z
      .array(
        z.object({
          role: z.enum(["user", "assistant"]),
          text: z.string().max(5000),
        }),
      )
      .max(10)
      .default([]),
    pendingDraft: draftSchema.nullable().default(null),
    context: z.object({
      localDate: z.string().refine(isDate),
      localTime: maybeTime,
      timezone: z.string().max(100),
      scheduleSummary: z.string().max(40000),
    }),
  })
  .refine(
    (r) => !!r.message || !!r.image,
    "Enter a message or attach an image.",
  );
export class AssistantError extends Error {
  status;
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}
export function missingFields(d) {
  return [
    !d.title && "title",
    !d.date && "date",
    !d.time && (d.kind === "event" ? "start time" : "deadline time"),
    !d.minutes && (d.kind === "event" ? "duration" : "work estimate"),
  ].filter(Boolean);
}
export function assistantContext(data, now = new Date()) {
  const until = new Date(now);
  until.setDate(until.getDate() + 30);
  const tasks = data.tasks
    .filter((t) => !t.done && t.date <= dateKey(until))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 80);
  const freeSlots = [];
  for (let i = 0; i < 7; i++) {
    const from = new Date(now);
    from.setDate(from.getDate() + i);
    if (i) from.setHours(0, 0, 0, 0);
    const end = new Date(from);
    end.setHours(23, 59, 59, 999);
    const slot = findSlot(data, 60, end, from);
    if (slot)
      freeSlots.push({
        date: dateKey(slot),
        start: slot.toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        minutes: 60,
      });
  }
  return {
    localDate: dateKey(now),
    localTime: now.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    scheduleSummary: JSON.stringify({
      tasks: tasks.map(({ id, ...t }) => t),
      blocks: data.blocks.slice(0, 100).map(({ id, ...b }) => b),
      goals: data.goals.slice(0, 15),
      planningHours: data.settings,
      firstAvailableHourEachDay: freeSlots,
      scope:
        "Snapshot: up to 80 open tasks/events through 30 days, 100 weekly commitments, 15 goals. Free slots computed for the next 7 days. Do not assume omitted dates are free.",
    }).slice(0, 40000),
  };
}
