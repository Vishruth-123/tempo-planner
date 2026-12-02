import { apiFetch as fetch } from "../services/api.js";
("use client");
import { useEffect, useRef, useState } from "react";
import {
  Upload,
  FileText,
  X,
  Plus,
  Trash2,
  LoaderCircle,
  AlertCircle,
  Check,
} from "lucide-react";
import {
  extractionSchema,
  expandClasses,
  mergeSchedule,
  hasOverlap,
  weekdays,
  MAX_PDF_BYTES,
} from "../data/schedule";
const emptyClass = () => ({
  title: "",
  courseCode: "",
  days: [],
  start: "",
  end: "",
  location: "",
  professor: "",
  startDate: "",
  endDate: "",
  notes: "",
});
export default function ScheduleImport({ blocks, onSave, onClose }) {
  const [file, setFile] = useState(null),
    [rows, setRows] = useState([]),
    [warnings, setWarnings] = useState([]),
    [busy, setBusy] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [review, setReview] = useState(false),
    [range, setRange] = useState({ start: "", end: "" }),
    [conflictsAccepted, setConflictsAccepted] = useState(false),
    [saved, setSaved] = useState("");
  const input = useRef(null),
    dialog = useRef(null),
    controller = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.focus();
    return () => {
      controller.current?.abort();
      previous?.focus();
    };
  }, []);
  function update(index, patch) {
    setRows((r) => r.map((c, i) => (i === index ? { ...c, ...patch } : c)));
    setConflictsAccepted(false);
  }
  async function extract() {
    if (!file) return;
    if (file.size > MAX_PDF_BYTES) {
      setError("Choose a PDF of 5 MB or smaller.");
      return;
    }
    setBusy(true);
    setError("");
    controller.current = new AbortController();
    try {
      const response = await fetch("/api/schedule-import", {
        method: "POST",
        headers: { "Content-Type": "application/pdf" },
        body: file,
        signal: controller.current.signal,
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || "Could not read the PDF.");
      const parsed = extractionSchema.parse(result);
      setRows(parsed.classes);
      setWarnings(parsed.warnings);
      setReview(true);
      if (!parsed.classes.length)
        setError(
          "No classes were found. Try another PDF or add a class manually.",
        );
    } catch (e) {
      if (e.name !== "AbortError")
        setError(e.message || "Could not read the PDF.");
    } finally {
      setBusy(false);
    }
  }
  let incoming = [];
  let validation = "";
  try {
    if (rows.length) incoming = expandClasses(rows, () => "review");
  } catch (e) {
    validation = e.message;
  }
  const result = mergeSchedule(blocks, incoming);
  const added = result.blocks.slice(blocks.length);
  const conflicts = added.flatMap((a, i) =>
    [...blocks, ...added.slice(0, i)]
      .filter((b) => hasOverlap(a, b))
      .map((b) => `${a.title} and ${b.title} overlap on ${weekdays[a.day]}.`),
  );
  const conflictMessages = [...new Set(conflicts)];
  async function commit() {
    setError("");
    try {
      const expanded = expandClasses(rows, () => crypto.randomUUID());
      const merged = mergeSchedule(blocks, expanded);
      if (!rows.length) throw Error("Add at least one class.");
      if (merged.blocks.length > 500)
        throw Error(
          "This would exceed the 500 weekly-meeting limit. Remove old commitments first.",
        );
      if (conflictMessages.length && !conflictsAccepted)
        throw Error("Review the overlapping classes before adding them.");
      setSaving(true);
      if (await onSave(merged.blocks))
        setSaved(
          `Added ${merged.added} weekly meeting${merged.added === 1 ? "" : "s"}${merged.skipped ? `; skipped ${merged.skipped} duplicate${merged.skipped === 1 ? "" : "s"}` : ""}. Click a class on the calendar to see its details.`,
        );
      else
        setError(
          "The schedule was not saved. Your reviewed classes are still here; check your connection or sign-in and try again.",
        );
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }
  function close() {
    if (!saving) onClose();
  }
  function trap(e) {
    if (e.key === "Escape") {
      close();
      return;
    }
    if (e.key === "Tab") {
      const items = dialog.current?.querySelectorAll(
        'button:not([disabled]),input:not([disabled]),select,textarea,[tabindex="0"]',
      );
      if (!items?.length) return;
      const first = items[0],
        last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }
  return (
    <div className="overlay">
      <section
        className="modal import-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-title"
        tabIndex={-1}
        ref={dialog}
        onKeyDown={trap}
      >
        <div className="section-title">
          <div>
            <div className="import-eyebrow">YOUR WEEK, WITHOUT THE TYPING</div>
            <h2 id="import-title">Import your class schedule</h2>
          </div>
          <button
            className="iconbutton"
            aria-label="Close schedule import"
            disabled={saving}
            onClick={close}
          >
            <X size={20} />
          </button>
        </div>
        {saved ? (
          <div className="import-success" role="status">
            <Check size={32} />
            <h3>Your classes have a place.</h3>
            <p>{saved}</p>
            <button className="primary" onClick={close}>
              Back to calendar
            </button>
          </div>
        ) : (
          <>
            {!review ? (
              <>
                <div className="upload-zone">
                  <FileText size={38} />
                  <h3>One PDF. Your whole weekly rhythm.</h3>
                  <p>
                    Upload the schedule you downloaded from your student portal.
                    Review the classes before adding them.
                  </p>
                  <input
                    ref={input}
                    type="file"
                    accept="application/pdf,.pdf"
                    aria-label="Choose schedule PDF"
                    disabled={busy}
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setError("");
                      setFile(null);
                      if (f && !f.name.toLowerCase().endsWith(".pdf")) {
                        setError("Choose a PDF file.");
                        return;
                      }
                      if (f && f.size > MAX_PDF_BYTES) {
                        setError("Choose a PDF of 5 MB or smaller.");
                        return;
                      }
                      setFile(f);
                    }}
                  />
                  <small>PDF only · up to 5 MB</small>
                </div>
                <p className="import-privacy">
                  Selecting “Read schedule” sends this PDF to Google Gemini to
                  extract class information. Tempo saves only the classes you
                  approve, not the PDF. Remove unrelated personal information
                  before uploading.
                </p>
                <div className="import-actions">
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() => {
                      setRows([emptyClass()]);
                      setReview(true);
                    }}
                  >
                    Enter classes manually
                  </button>
                  <button
                    className="primary"
                    disabled={!file || busy}
                    onClick={extract}
                  >
                    {busy ? (
                      <LoaderCircle className="spin" size={16} />
                    ) : (
                      <Upload size={16} />
                    )}{" "}
                    {busy ? "Reading schedule…" : "Read schedule"}
                  </button>
                </div>
                <p className="formhint">
                  Requires Gemini to be connected on the server you’re using.
                </p>
              </>
            ) : (
              <>
                <p className="import-intro">
                  Check every day and time against your PDF. Fix anything
                  uncertain below. Classes repeat weekly within their date
                  ranges, using your device’s timezone:{" "}
                  <strong>
                    {Intl.DateTimeFormat().resolvedOptions().timeZone}
                  </strong>
                  .
                </p>
                {warnings.length > 0 && (
                  <div className="import-warning">
                    <AlertCircle size={18} />
                    <div>
                      {warnings.map((w, i) => (
                        <p key={i}>{w}</p>
                      ))}
                    </div>
                  </div>
                )}
                <fieldset className="semester-dates">
                  <legend>Set the semester dates for all classes</legend>
                  <div className="formrow">
                    <label>
                      First day
                      <input
                        type="date"
                        value={range.start}
                        onChange={(e) =>
                          setRange({ ...range, start: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Last day
                      <input
                        type="date"
                        value={range.end}
                        onChange={(e) =>
                          setRange({ ...range, end: e.target.value })
                        }
                      />
                    </label>
                  </div>
                  <button
                    className="secondary"
                    disabled={
                      !range.start || !range.end || range.end < range.start
                    }
                    onClick={() => {
                      setRows((r) =>
                        r.map((c) => ({
                          ...c,
                          startDate: range.start,
                          endDate: range.end,
                        })),
                      );
                      setConflictsAccepted(false);
                    }}
                  >
                    Apply to all classes
                  </button>
                </fieldset>
                <div className="import-rows">
                  {rows.map((c, i) => (
                    <fieldset key={i} className="class-review">
                      <legend>
                        {c.courseCode || c.title || `Class ${i + 1}`}
                      </legend>
                      <button
                        className="remove-class"
                        aria-label={`Remove class ${i + 1}`}
                        onClick={() => {
                          setRows((r) => r.filter((_, j) => i !== j));
                          setConflictsAccepted(false);
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                      <div className="formrow">
                        <label>
                          Class name
                          <input
                            aria-label={`Class ${i + 1} name`}
                            required
                            maxLength={160}
                            value={c.title}
                            onChange={(e) =>
                              update(i, { title: e.target.value })
                            }
                          />
                        </label>
                        <label>
                          Course / section
                          <input
                            value={c.courseCode}
                            maxLength={80}
                            onChange={(e) =>
                              update(i, { courseCode: e.target.value })
                            }
                            placeholder="CS 1337.001"
                          />
                        </label>
                      </div>
                      <div
                        className="meeting-days"
                        role="group"
                        aria-label={`Meeting days for class ${i + 1}`}
                      >
                        {weekdays.map((d, n) => (
                          <label key={d}>
                            <input
                              type="checkbox"
                              checked={c.days.includes(n)}
                              onChange={(e) =>
                                update(i, {
                                  days: e.target.checked
                                    ? [...c.days, n]
                                    : c.days.filter((x) => x !== n),
                                })
                              }
                            />
                            {d.slice(0, 3)}
                          </label>
                        ))}
                      </div>
                      <div className="formrow">
                        <label>
                          Starts
                          <input
                            type="time"
                            required
                            value={c.start}
                            onChange={(e) =>
                              update(i, { start: e.target.value })
                            }
                          />
                        </label>
                        <label>
                          Ends
                          <input
                            type="time"
                            required
                            value={c.end}
                            onChange={(e) => update(i, { end: e.target.value })}
                          />
                        </label>
                      </div>
                      <div className="formrow">
                        <label>
                          Location / room
                          <input
                            value={c.location}
                            maxLength={300}
                            placeholder="Not provided in PDF"
                            onChange={(e) =>
                              update(i, { location: e.target.value })
                            }
                          />
                        </label>
                        <label>
                          Professor
                          <input
                            value={c.professor}
                            maxLength={200}
                            placeholder="Not provided in PDF"
                            onChange={(e) =>
                              update(i, { professor: e.target.value })
                            }
                          />
                        </label>
                      </div>
                      <div className="formrow">
                        <label>
                          First day
                          <input
                            type="date"
                            value={c.startDate}
                            onChange={(e) =>
                              update(i, { startDate: e.target.value })
                            }
                          />
                        </label>
                        <label>
                          Last day
                          <input
                            type="date"
                            value={c.endDate}
                            onChange={(e) =>
                              update(i, { endDate: e.target.value })
                            }
                          />
                        </label>
                      </div>
                      {c.notes && (
                        <p className="import-warning">Check: {c.notes}</p>
                      )}
                    </fieldset>
                  ))}
                </div>
                <button
                  className="secondary"
                  onClick={() => setRows((r) => [...r, emptyClass()])}
                  disabled={rows.length >= 60}
                >
                  <Plus size={16} />
                  Add another class
                </button>
                {validation && (
                  <p className="import-validation">{validation}</p>
                )}
                {conflictMessages.length > 0 && (
                  <div className="import-warning">
                    <div>
                      {conflictMessages.map((c) => (
                        <p key={c}>{c}</p>
                      ))}
                      <label className="checklabel">
                        <input
                          type="checkbox"
                          checked={conflictsAccepted}
                          onChange={(e) =>
                            setConflictsAccepted(e.target.checked)
                          }
                        />
                        I reviewed these overlaps; keep both meetings.
                      </label>
                    </div>
                  </div>
                )}
                <div className="import-actions sticky-actions">
                  <button
                    className="secondary"
                    disabled={saving}
                    onClick={() => {
                      setReview(false);
                      setError("");
                    }}
                  >
                    Choose another PDF
                  </button>
                  <span>
                    {incoming.length
                      ? `${result.added} meetings to add${result.skipped ? ` · ${result.skipped} duplicates skipped` : ""}`
                      : ""}
                  </span>
                  <button
                    className="primary"
                    disabled={
                      saving ||
                      !rows.length ||
                      !!validation ||
                      (!!conflictMessages.length && !conflictsAccepted)
                    }
                    onClick={commit}
                  >
                    {saving ? "Saving…" : "Add to calendar"}
                  </button>
                </div>
              </>
            )}
            {error && (
              <p className="import-error" role="alert">
                {error}
              </p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
