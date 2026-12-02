import { Check, Plus, Clock, CheckCheck } from "lucide-react";

import { friendly } from "../data/display.js";

export default function TodoPanel({
  date,
  section,
  filter,
  setFilter,
  today,
  upcoming,
  visible,
  taskModal,
  toggle,
}) {
  return (
    <section className="card taskpanel">
      <div className="section-title">
        <h2>
          On your radar <span>{upcoming.length}</span>
        </h2>
        <button
          className="iconbutton"
          aria-label="Add task"
          onClick={() => taskModal()}
        >
          <Plus size={18} />
        </button>
      </div>
      <div className="tasktabs">
        {["Upcoming", "Today", "Completed"].map((f) => (
          <button
            className={filter === f ? "active" : ""}
            onClick={() => setFilter(f)}
            key={f}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="taskscroll">
        {visible.length ? (
          visible.slice(0, 8).map((t) => (
            <div className="taskrow" key={t.id}>
              <button
                aria-label={
                  "Mark " + t.title + (t.done ? " incomplete" : " complete")
                }
                className={"checkbox " + (t.done ? "checked" : "")}
                onClick={() => toggle(t)}
              >
                {t.done && <Check size={13} />}
              </button>
              <button className="tasktext" onClick={() => taskModal(t)}>
                <strong className={t.done ? "done" : ""}>{t.title}</strong>
                <span className={t.date < today && !t.done ? "overdue" : ""}>
                  {t.date < today && !t.done ? "Overdue · " : ""}
                  {friendly(t.date)} · {t.time}
                </span>
                <small>
                  <Clock size={12} />
                  {t.minutes} min{t.session ? " · Time reserved" : ""}
                </small>
              </button>
              <i className={"taskdot " + t.category} />
            </div>
          ))
        ) : (
          <div className="empty small">
            <CheckCheck size={27} />
            <h3>
              {filter === "Completed"
                ? "Your wins will live here."
                : "A clear horizon."}
            </h3>
            <p>
              {filter === "Completed"
                ? "Check off a task once it’s finished."
                : "Add a task. We’ll keep it in sight."}
            </p>
          </div>
        )}
      </div>
      <div className="taskfoot">
        <span>Finished working?</span> Remember to submit.
      </div>
    </section>
  );
}
