import assert from "node:assert/strict";
import { blank, findSlot, guidedDraft } from "../src/data/planner.js";
const now = new Date(2026, 11, 1, 9, 0);
const data = structuredClone(blank);
data.blocks = [
  {
    id: "c",
    title: "Class",
    day: 2,
    start: "09:00",
    end: "11:00",
    category: "violet",
  },
];
assert.equal(
  findSlot(data, 60, new Date(2026, 11, 1, 14), now)?.getHours(),
  11,
);
data.tasks = [
  {
    id: "t",
    title: "Work",
    date: "2026-12-01",
    time: "14:00",
    minutes: 60,
    category: "violet",
    done: false,
    session: new Date(2026, 11, 1, 11).toISOString(),
  },
];
assert.equal(
  findSlot(data, 60, new Date(2026, 11, 1, 14), now)?.getHours(),
  12,
);
assert.equal(findSlot(data, 60, new Date(2026, 11, 1, 11), now), null);
assert.equal(
  guidedDraft("CS homework due tomorrow at 11pm", now).date,
  "2026-12-02",
);
assert.equal(
  guidedDraft("CS homework due tomorrow at 11pm", now).time,
  "23:00",
);
assert.equal(guidedDraft("CS homework due next Thursday", now).date, "");
assert.equal(guidedDraft("CS homework due tomorrow", now).time, "");
console.log("7 scheduling and ambiguous-date checks passed");
