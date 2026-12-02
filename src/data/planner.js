import { occursOn } from "./schedule.js";
export const dateKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const blank = {
  tasks: [],
  blocks: [],
  goals: [],
  settings: { start: 9, end: 20, name: "Vishruth" },
};
export function findSlot(data, minutes, deadline, now = new Date()) {
  if (minutes < 1 || minutes > 600) return null;
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  for (
    let i = 0;
    i < 30 && day <= deadline;
    i++, day.setDate(day.getDate() + 1)
  ) {
    for (
      let m = data.settings.start * 60;
      m + minutes <= data.settings.end * 60;
      m += 30
    ) {
      const start = new Date(day);
      start.setMinutes(m);
      const end = new Date(+start + minutes * 60000);
      if (start < now || end > deadline) continue;
      const busy =
        data.blocks.some((b) => {
          if (!occursOn(b, start)) return false;
          const a = new Date(dateKey(start) + "T" + b.start),
            z = new Date(dateKey(start) + "T" + b.end);
          return start < z && end > a;
        }) ||
        data.tasks.some((t) => {
          if (t.done) return false;
          const when = t.kind === "event" ? t.date + "T" + t.time : t.session;
          if (!when) return false;
          const from = new Date(when);
          return start < new Date(+from + t.minutes * 60000) && end > from;
        });
      if (!busy) return start;
    }
  }
  return null;
}
export function guidedDraft(message, now = new Date()) {
  let date = "";
  const iso = message.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (iso) date = iso[1];
  else if (/tomorrow/i.test(message)) {
    const d = new Date(now);
    d.setDate(d.getDate() + 1);
    date = dateKey(d);
  } else if (/today/i.test(message)) date = dateKey(now);
  else if (/(?:a week from now|in (\d+) days?)/i.test(message)) {
    const d = new Date(now);
    const n = message.match(/in (\d+) days?/i);
    d.setDate(d.getDate() + (n ? Number(n[1]) : 7));
    date = dateKey(d);
  }
  const tm = message.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  let time = "";
  if (tm) {
    let h = Number(tm[1]);
    if (h >= 1 && h <= 12)
      time =
        String((h % 12) + (/pm/i.test(tm[3]) ? 12 : 0)).padStart(2, "0") +
        ":" +
        (tm[2] || "00");
  }
  return {
    title: message
      .replace(/^(?:add|i have|i got|oh i got)\s+/i, "")
      .split(/\s+due\b/i)[0]
      .slice(0, 120),
    date,
    time,
    minutes: 60,
  };
}
export function eventConflicts(data, event) {
  const start = new Date(event.date + "T" + event.time),
    end = new Date(+start + event.minutes * 60000);
  const conflicts = [];
  // Check every touched day, including an event that crosses midnight.
  const day = new Date(start);
  day.setHours(0, 0, 0, 0);
  for (; day < end; day.setDate(day.getDate() + 1))
    for (const b of data.blocks) {
      if (!occursOn(b, day)) continue;
      const from = new Date(dateKey(day) + "T" + b.start),
        to = new Date(dateKey(day) + "T" + b.end);
      if (start < to && end > from) conflicts.push(b.title);
    }
  for (const t of data.tasks) {
    if (t.id === event.id || t.done) continue;
    const when = t.kind === "event" ? t.date + "T" + t.time : t.session;
    if (!when) continue;
    const from = new Date(when);
    if (start < new Date(+from + t.minutes * 60000) && end > from)
      conflicts.push(t.title);
  }
  return [...new Set(conflicts)];
}
