import { Check, Plus, Target, SlidersHorizontal } from "lucide-react";

export default function GoalsView({
  data,
  section,
  setModal,
  setEdit,
  save,
  scheduleGoal,
}) {
  return (
    <section className="goalslist">
      {data.goals.map((g) => (
        <div className="card goalcard" key={g.id}>
          <div className="section-title">
            <Target />
            <button
              className="iconbutton"
              aria-label="Edit goal"
              onClick={() => {
                setEdit(g);
                setModal("goal");
              }}
            >
              <SlidersHorizontal size={18} />
            </button>
          </div>
          <h2>{g.title}</h2>
          <p>Next step: {g.step}</p>
          <div className="progress">
            <span
              style={{
                width: Math.min(100, (g.completed / g.target) * 100) + "%",
              }}
            />
          </div>
          <small>
            {g.completed} of {g.target} milestones
          </small>
          <div className="goalactions">
            <button className="primary" onClick={() => scheduleGoal(g)}>
              Find {g.minutes} minutes
            </button>
            <button
              className="secondary"
              disabled={g.completed >= g.target}
              onClick={() =>
                save({
                  ...data,
                  goals: data.goals.map((x) =>
                    x.id === g.id ? { ...x, completed: x.completed + 1 } : x,
                  ),
                })
              }
            >
              <Check size={16} />
              Milestone done
            </button>
          </div>
        </div>
      ))}
      <button
        className="newgoal"
        onClick={() => {
          setEdit({
            title: "",
            step: "",
            minutes: 45,
            target: 8,
            completed: 0,
          });
          setModal("goal");
        }}
      >
        <Plus />
        Give a goal some space
      </button>
    </section>
  );
}
