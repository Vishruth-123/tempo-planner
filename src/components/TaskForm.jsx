import { Trash2 } from "lucide-react";
export default function TaskForm({
  edit,
  setEdit,
  saving,
  save,
  data,
  setModal,
  submitTask,
}) {
  return (
    <form onSubmit={submitTask}>
      <label>
        Type
        <select
          value={edit.kind || "task"}
          onChange={(e) =>
            setEdit({
              ...edit,
              kind: e.target.value,
              schedule: false,
              session: undefined,
              acceptOverlap: false,
              conflictMessage: "",
            })
          }
        >
          <option value="task">Task with a deadline</option>
          <option value="event">Event at a fixed time</option>
        </select>
      </label>
      <label>
        {edit.kind === "event" ? "Event title" : "What needs to get done?"}
        <input
          autoFocus
          required
          maxLength={120}
          value={edit.title}
          onChange={(e) => setEdit({ ...edit, title: e.target.value })}
          placeholder="e.g. Submit CS homework"
        />
      </label>
      <div className="formrow">
        <label>
          {edit.kind === "event" ? "Event date" : "Deadline date"}
          <input
            required
            type="date"
            value={edit.date}
            onChange={(e) =>
              setEdit({
                ...edit,
                date: e.target.value,
                acceptOverlap: false,
                conflictMessage: "",
              })
            }
          />
        </label>
        <label>
          {edit.kind === "event" ? "Start time" : "Deadline time"}
          <input
            required
            type="time"
            value={edit.time}
            onChange={(e) =>
              setEdit({
                ...edit,
                time: e.target.value,
                acceptOverlap: false,
                conflictMessage: "",
              })
            }
          />
        </label>
      </div>
      <div className="formrow">
        <label>
          {edit.kind === "event"
            ? "Duration (minutes)"
            : "Work estimate (minutes)"}
          <input
            type="number"
            min="1"
            max="600"
            required
            value={edit.minutes}
            onChange={(e) =>
              setEdit({
                ...edit,
                minutes: Number(e.target.value),
                acceptOverlap: false,
                conflictMessage: "",
              })
            }
          />
        </label>
        <label>
          Category
          <select
            value={edit.category}
            onChange={(e) => setEdit({ ...edit, category: e.target.value })}
          >
            <option value="violet">Academic</option>
            <option value="blue">Personal</option>
            <option value="green">Growth & focus</option>
            <option value="peach">Priority</option>
          </select>
        </label>
      </div>
      <label>
        Location / room
        <input
          maxLength={300}
          value={edit.location || ""}
          onChange={(e) => setEdit({ ...edit, location: e.target.value })}
          placeholder="e.g. ECSW 2.210"
        />
      </label>
      <label>
        Notes
        <textarea
          className="task-notes"
          maxLength={1500}
          value={edit.notes || ""}
          onChange={(e) => setEdit({ ...edit, notes: e.target.value })}
        />
      </label>
      {edit.kind !== "event" && (
        <>
          <label className="checklabel">
            <input
              type="checkbox"
              checked={!!edit.schedule}
              onChange={(e) => setEdit({ ...edit, schedule: e.target.checked })}
            />
            Find a free work session before the deadline
          </label>
          <p className="formhint">
            Uses your planning hours and avoids classes, events, and other work
            sessions. Deadlines don’t block your day.
          </p>
        </>
      )}
      {edit.kind === "event" && (
        <p className="formhint">
          This event reserves its start time and duration. Times use{" "}
          {Intl.DateTimeFormat().resolvedOptions().timeZone}.
        </p>
      )}
      {edit.conflictMessage && (
        <div className="import-warning">
          <div>
            <p>{edit.conflictMessage}</p>
            <label className="checklabel">
              <input
                type="checkbox"
                checked={!!edit.acceptOverlap}
                onChange={(e) =>
                  setEdit({
                    ...edit,
                    acceptOverlap: e.target.checked,
                  })
                }
              />
              Keep this event despite the overlap
            </label>
          </div>
        </div>
      )}
      {edit.session && (
        <p className="formhint">
          Reserved: {new Date(edit.session).toLocaleString()}{" "}
          <button
            type="button"
            onClick={() => setEdit({ ...edit, session: undefined })}
          >
            Remove session
          </button>
        </p>
      )}
      <div className="formactions">
        {edit.id && (
          <button
            type="button"
            className="danger"
            onClick={async () => {
              if (
                await save({
                  ...data,
                  tasks: data.tasks.filter((t) => t.id !== edit.id),
                })
              )
                setModal("");
            }}
          >
            <Trash2 size={16} />
            Delete
          </button>
        )}
        <button className="primary" disabled={saving}>
          {edit.kind === "event" ? "Save event" : "Save task"}
        </button>
      </div>
    </form>
  );
}
