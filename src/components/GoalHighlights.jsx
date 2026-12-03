import { CalendarDays, Plus, Sparkles } from "lucide-react";

export default function GoalHighlights({
  data,
  section,
  setModal,
  setEdit,
  scheduleGoal,
}) {
  return (
    <div className="bottomgrid">
      <section className="focuscard">
        <div className="focusicon">
          <Sparkles size={22} />
        </div>
        <div>
          <span className="eyebrow">YOUR NEXT SMALL WIN</span>
          <h3>
            {data.goals[0]?.title || "Big goals start with a small slot."}
          </h3>
          <p>
            {data.goals[0]
              ? data.goals[0].step
              : "That course. That side project. Make it part of your week."}
          </p>
        </div>
        <button
          onClick={() => {
            if (data.goals[0]) scheduleGoal(data.goals[0]);
            else {
              setEdit({
                title: "",
                step: "",
                minutes: 45,
                target: 8,
                completed: 0,
              });
              setModal("goal");
            }
          }}
        >
          {data.goals[0] ? "Find time" : "Add a goal"}
          <Plus size={15} />
        </button>
      </section>
      <button
        className="setupcard"
        onClick={() => {
          setEdit({
            title: "",
            day: 1,
            start: "09:00",
            end: "10:00",
            category: "violet",
          });
          setModal("block");
        }}
      >
        <CalendarDays size={23} />
        <strong>Build your weekly rhythm</strong>
        <span>Add classes & fixed commitments</span>
      </button>
    </div>
  );
}
