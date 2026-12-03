import { uid } from "../data/display.js";
export default function GoalForm({
  edit,
  setEdit,
  saving,
  save,
  data,
  setModal,
}) {
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          await save({
            ...data,
            goals: [
              ...data.goals.filter((g) => g.id !== edit.id),
              { ...edit, id: edit.id || uid() },
            ],
          })
        )
          setModal("");
      }}
    >
      <label>
        Your goal
        <input
          autoFocus
          required
          value={edit.title}
          onChange={(e) => setEdit({ ...edit, title: e.target.value })}
          placeholder="Finish my ML certification"
        />
      </label>
      <label>
        A small next step
        <input
          required
          value={edit.step}
          onChange={(e) => setEdit({ ...edit, step: e.target.value })}
          placeholder="Complete the next lesson"
        />
      </label>
      <div className="formrow">
        <label>
          Minutes per session
          <input
            type="number"
            min="15"
            max="240"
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
          Total milestones
          <input
            type="number"
            min="1"
            max="1000"
            required
            value={edit.target}
            onChange={(e) =>
              setEdit({ ...edit, target: Number(e.target.value) })
            }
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
                  goals: data.goals.filter((g) => g.id !== edit.id),
                })
              )
                setModal("");
            }}
          >
            Delete
          </button>
        )}
        <button className="primary" disabled={saving}>
          Save goal
        </button>
      </div>
    </form>
  );
}
