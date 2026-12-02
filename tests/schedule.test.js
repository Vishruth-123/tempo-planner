import assert from "node:assert/strict";
import {
  expandClasses,
  mergeSchedule,
  occursOn,
  hasOverlap,
  blockSchema,
} from "../src/data/schedule.js";
import { findSlot, blank } from "../src/data/planner.js";
const sample = {
  title: "Computer Science",
  courseCode: "CS 1337.001",
  days: [1, 3, 5],
  start: "10:00",
  end: "11:15",
  location: "ECSS 2.102",
  professor: "Dr. Example",
  startDate: "2027-01-11",
  endDate: "2027-05-07",
  notes: "",
};
let id = 0;
const blocks = expandClasses([sample], () => String(++id));
assert.deepEqual(
  blocks.map((b) => b.day),
  [1, 3, 5],
);
assert.equal(blockSchema.parse(blocks[0]).professor, "Dr. Example");
assert.equal(blockSchema.parse(blocks[0]).location, "ECSS 2.102");
assert.equal(occursOn(blocks[0], new Date(2027, 0, 11)), true);
assert.equal(occursOn(blocks[0], new Date(2027, 0, 4)), false);
assert.equal(occursOn(blocks[0], new Date(2027, 4, 10)), false);
assert.equal(occursOn(blocks[0], new Date(2027, 0, 12)), false);
assert.equal(mergeSchedule(blocks, blocks).added, 0);
assert.equal(mergeSchedule([], blocks.concat(blocks)).added, 3);
assert.throws(() => expandClasses([{ ...sample, days: [] }], () => ""));
assert.throws(() =>
  expandClasses([{ ...sample, start: "", end: "" }], () => ""),
);
assert.throws(() =>
  expandClasses([{ ...sample, start: "13:00", end: "12:00" }], () => ""),
);
assert.throws(() =>
  expandClasses([{ ...sample, startDate: "2027-02-30" }], () => ""),
);
assert.throws(() =>
  expandClasses([{ ...sample, startDate: "2027-06-01" }], () => ""),
);
assert.equal(
  hasOverlap(blocks[0], { ...blocks[0], start: "11:15", end: "12:00" }),
  false,
);
assert.equal(
  hasOverlap(blocks[0], { ...blocks[0], start: "11:00", end: "12:00" }),
  true,
);
assert.equal(
  hasOverlap(blocks[0], {
    ...blocks[0],
    startDate: "2027-06-01",
    endDate: "2027-08-01",
  }),
  false,
);
const d = { ...structuredClone(blank), blocks };
assert.equal(
  findSlot(
    d,
    60,
    new Date(2027, 0, 11, 13),
    new Date(2027, 0, 11, 10),
  )?.getHours(),
  11,
);
assert.equal(
  findSlot(
    d,
    60,
    new Date(2027, 4, 10, 13),
    new Date(2027, 4, 10, 10),
  )?.getHours(),
  10,
);
console.log(
  "Schedule recurrence, validation, overlaps and duplicate checks passed",
);
