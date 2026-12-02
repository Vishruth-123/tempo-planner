import { z } from "zod";
export const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
export const MAX_PDF_BYTES = 5 * 1024 * 1024;
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T12:00:00Z");
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === value;
}
const optionalDate = z
  .string()
  .refine((v) => !v || isDate(v), "Use a valid date.");
export const blockSchema = z
  .object({
    id: z.string(),
    title: z.string().trim().min(1).max(160),
    day: z.number().int().min(0).max(6),
    start: time,
    end: time,
    category: z.string().max(30),
    location: z.string().max(300).optional(),
    professor: z.string().max(200).optional(),
    courseCode: z.string().max(80).optional(),
    startDate: optionalDate.optional(),
    endDate: optionalDate.optional(),
    source: z.literal("schedule-pdf").optional(),
  })
  .refine((b) => b.end > b.start, "End time must follow start time.")
  .refine(
    (b) => !b.startDate || !b.endDate || b.endDate >= b.startDate,
    "Semester end must follow start.",
  )
  .refine(
    (b) => b.source !== "schedule-pdf" || (!!b.startDate && !!b.endDate),
    "Imported classes need semester dates.",
  );
export const extractedClassSchema = z.object({
  title: z.string().max(160),
  courseCode: z.string().max(80).default(""),
  days: z.array(z.number().int().min(0).max(6)).max(7),
  start: z.string().max(5),
  end: z.string().max(5),
  location: z.string().max(300).default(""),
  professor: z.string().max(200).default(""),
  startDate: z.string().max(10).default(""),
  endDate: z.string().max(10).default(""),
  notes: z.string().max(500).default(""),
});
export const extractionSchema = z.object({
  classes: z.array(extractedClassSchema).max(60),
  warnings: z.array(z.string().max(500)).max(30).default([]),
});
export function occursOn(block, day) {
  const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
  return (
    block.day === day.getDay() &&
    (!block.startDate || key >= block.startDate) &&
    (!block.endDate || key <= block.endDate)
  );
}
export function expandClasses(classes, makeId) {
  return classes.flatMap((c) => {
    if (!c.days.length)
      throw new Error(`Choose meeting days for ${c.title || "each class"}.`);
    if (!isDate(c.startDate) || !isDate(c.endDate))
      throw new Error(`Set semester dates for ${c.title || "each class"}.`);
    return [...new Set(c.days)].map((day) => {
      const block = blockSchema.safeParse({
        id: makeId(),
        title: c.title,
        courseCode: c.courseCode,
        day,
        start: c.start,
        end: c.end,
        location: c.location,
        professor: c.professor,
        startDate: c.startDate,
        endDate: c.endDate,
        category: "violet",
        source: "schedule-pdf",
      });
      if (!block.success)
        throw new Error(
          `Check the title, times, and semester dates for ${c.title || "each class"}. End time must be after start time.`,
        );
      const first = new Date(c.startDate + "T12:00:00");
      first.setDate(first.getDate() + ((day - first.getDay() + 7) % 7));
      if (first > new Date(c.endDate + "T12:00:00"))
        throw new Error(
          `${c.title}: no ${weekdays[day]} falls within these dates.`,
        );
      return block.data;
    });
  });
}
export function blockKey(b) {
  return [
    b.title.trim().toLowerCase(),
    b.courseCode?.trim().toLowerCase() || "",
    b.day,
    b.start,
    b.end,
    b.startDate || "",
    b.endDate || "",
  ].join("|");
}
export function mergeSchedule(existing, incoming) {
  const seen = new Set(existing.map(blockKey));
  const added = [];
  for (const block of incoming)
    if (!seen.has(blockKey(block))) {
      seen.add(blockKey(block));
      added.push(block);
    }
  return {
    blocks: [...existing, ...added],
    added: added.length,
    skipped: incoming.length - added.length,
  };
}
export function hasOverlap(a, b) {
  if (a.day !== b.day || a.start >= b.end || a.end <= b.start) return false;
  const from = [a.startDate || "0001-01-01", b.startDate || "0001-01-01"]
    .sort()
    .at(-1);
  const to = [a.endDate || "9999-12-31", b.endDate || "9999-12-31"].sort()[0];
  if (from > to) return false;
  const d = new Date(from + "T12:00:00");
  d.setDate(d.getDate() + ((a.day - d.getDay() + 7) % 7));
  return d <= new Date(to + "T12:00:00");
}
