import { Download } from "lucide-react";
export default function PreferencesForm({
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
        if (edit.end <= edit.start) {
          setNotice("Planning end must be after start.");
          return;
        }
        if (await save({ ...data, settings: edit })) setModal("");
      }}
    >
      <label>
        What should we call you?
        <input
          required
          value={edit.name}
          onChange={(e) => setEdit({ ...edit, name: e.target.value })}
        />
      </label>
      <p className="formhint">
        Work sessions stay inside these hours, using this device’s timezone:{" "}
        {Intl.DateTimeFormat().resolvedOptions().timeZone}.
      </p>
      <div className="formrow">
        <label>
          Start hour (0–23)
          <input
            required
            type="number"
            min="0"
            max="23"
            value={edit.start}
            onChange={(e) =>
              setEdit({ ...edit, start: Number(e.target.value) })
            }
          />
        </label>
        <label>
          End hour (1–24)
          <input
            required
            type="number"
            min="1"
            max="24"
            value={edit.end}
            onChange={(e) => setEdit({ ...edit, end: Number(e.target.value) })}
          />
        </label>
      </div>
      <p className="formhint">
        Reminders appear inside Tempo for deadlines within 7 days and overdue
        tasks. No notifications are sent while closed.
      </p>
      <button
        className="secondary"
        type="button"
        onClick={() => {
          const a = document.createElement("a");
          const u = URL.createObjectURL(
            new Blob([JSON.stringify(data, null, 2)], {
              type: "application/json",
            }),
          );
          a.href = u;
          a.download = "tempo-planner.json";
          a.click();
          URL.revokeObjectURL(u);
        }}
      >
        <Download size={16} />
        Export my planner
      </button>
      <div className="formactions">
        <button className="primary" disabled={saving}>
          Save preferences
        </button>
      </div>
    </form>
  );
}
