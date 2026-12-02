import { Check, CheckCheck } from "lucide-react";

import { friendly } from "../data/display.js";

export default function TaskList({
  data,
  date,
  section,
  filter,
  today,
  taskModal,
  toggle,
}) {
  return (
    <section className="card taskfull">
      <div className="section-title">
        <h2>All your tasks</h2>
        <span>{data.tasks.filter((t) => t.kind !== "event").length} total</span>
      </div>
      {data.tasks.some((t) => t.kind !== "event") ? (
        data.tasks
          .filter((t) => t.kind !== "event")
          .map((t) => (
            <div className="fulltask" key={t.id}>
              <button
                className={"checkbox " + (t.done ? "checked" : "")}
                aria-label={
                  "Mark " + t.title + (t.done ? " incomplete" : " complete")
                }
                onClick={() => toggle(t)}
              >
                {t.done && <Check size={13} />}
              </button>
              <button onClick={() => taskModal(t)}>
                <strong className={t.done ? "done" : ""}>{t.title}</strong>
                <small>
                  {friendly(t.date)} at {t.time} · {t.minutes} min
                  {t.session ? " · Work session scheduled" : ""}
                </small>
              </button>
              <span className={"badge " + t.category}>
                {t.done ? "Complete" : t.date < today ? "Overdue" : "Open"}
              </span>
            </div>
          ))
      ) : (
        <div className="empty">
          <CheckCheck />
          <h3>A fresh start.</h3>
          <p>Add a deadline and give it a place to land.</p>
          <button className="primary" onClick={() => taskModal()}>
            Add my first task
          </button>
        </div>
      )}
    </section>
  );
}
