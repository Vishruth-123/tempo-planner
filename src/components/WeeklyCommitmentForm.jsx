import { uid } from "../data/display.js";
import { blockSchema } from "../data/schedule.js";
export default function WeeklyCommitmentForm({
  edit,
  setEdit,
  saving,
  save,
  data,
  setModal,
  setNotice,
}) {
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!blockSchema.safeParse({ ...edit, id: edit.id || "new" }).success) {
          setNotice("Check the class title, times, and date range.");
          return;
        }
        if (
          await save({
            ...data,
            blocks: [
              ...data.blocks.filter((b) => b.id !== edit.id),
              { ...edit, id: edit.id || uid() },
            ],
          })
        )
          setModal("");
      }}
    >
      <p className="formhint">
        Repeats weekly. These times are protected when planning work.
      </p>
      <label>
        Commitment
        <input
          autoFocus
          required
          value={edit.title}
          onChange={(e) => setEdit({ ...edit, title: e.target.value })}
          placeholder="Calculus, commute, work…"
        />
      </label>
      <label>
        Day
        <select
          value={edit.day}
          onChange={(e) => setEdit({ ...edit, day: Number(e.target.value) })}
        >
          {[
            "Sunday",
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
          ].map((d, i) => (
            <option value={i} key={d}>
              {d}
            </option>
          ))}
        </select>
      </label>
      <div className="formrow">
        <label>
          Starts
          <input
            required
            type="time"
            value={edit.start}
            onChange={(e) => setEdit({ ...edit, start: e.target.value })}
          />
        </label>
        <label>
          Ends
          <input
            required
            type="time"
            value={edit.end}
            onChange={(e) => setEdit({ ...edit, end: e.target.value })}
          />
        </label>
      </div>
      <div className="formrow">
        <label>
          Location / room
          <input
            value={edit.location || ""}
            maxLength={300}
            placeholder="Location not provided"
            onChange={(e) => setEdit({ ...edit, location: e.target.value })}
          />
        </label>
        <label>
          Professor
          <input
            value={edit.professor || ""}
            maxLength={200}
            placeholder="Professor not provided"
            onChange={(e) => setEdit({ ...edit, professor: e.target.value })}
          />
        </label>
      </div>
      <label>
        Course / section
        <input
          value={edit.courseCode || ""}
          maxLength={80}
          onChange={(e) => setEdit({ ...edit, courseCode: e.target.value })}
        />
      </label>
      <div className="formrow">
        <label>
          First day
          <input
            type="date"
            required={edit.source === "schedule-pdf"}
            value={edit.startDate || ""}
            onChange={(e) => setEdit({ ...edit, startDate: e.target.value })}
          />
        </label>
        <label>
          Last day
          <input
            type="date"
            required={edit.source === "schedule-pdf"}
            value={edit.endDate || ""}
            onChange={(e) => setEdit({ ...edit, endDate: e.target.value })}
          />
        </label>
      </div>
      <div className="formactions">
        {edit.id && (
          <button
            type="button"
            className="danger"
            onClick={async () => {
              if (
                await save({
                  ...data,
                  blocks: data.blocks.filter((b) => b.id !== edit.id),
                })
              )
                setModal("");
            }}
          >
            Delete
          </button>
        )}
        <button className="primary" disabled={saving}>
          Save commitment
        </button>
      </div>
    </form>
  );
}
