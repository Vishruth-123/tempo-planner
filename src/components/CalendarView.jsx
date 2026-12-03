import { ChevronLeft, ChevronRight, Plus, Upload } from "lucide-react";
import { dateKey } from "../data/planner.js";
import { weekdays } from "../data/schedule.js";

export default function CalendarView({
  date,
  setDate,
  selected,
  setSelected,
  view,
  setView,
  section,
  setModal,
  setEdit,
  today,
  taskModal,
  shift,
  days,
  events,
}) {
  return (
    <section className="calendar card">
      <div className="calendarbar">
        <div className="monthheading">
          <h2>
            {date.toLocaleDateString("en-US", {
              month: "long",
              year: "numeric",
            })}
          </h2>
          <button
            className="iconbutton"
            aria-label="Previous period"
            onClick={() => shift(-1)}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            className="iconbutton"
            aria-label="Next period"
            onClick={() => shift(1)}
          >
            <ChevronRight size={18} />
          </button>
          <button
            className="todaybutton"
            onClick={() => {
              setDate(new Date());
              setSelected(today);
            }}
          >
            Today
          </button>
        </div>
        <div className="segmented">
          {["month", "week"].map((v) => (
            <button
              className={view === v ? "selected" : ""}
              key={v}
              onClick={() => setView(v)}
            >
              {v === "month" ? "Month" : "Week"}
            </button>
          ))}
        </div>
      </div>
      <div className="weekdays">
        {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div className={"calendargrid " + (view === "week" ? "weekview" : "")}>
        {days.map((d) => (
          <div
            key={dateKey(d)}
            className={
              "day " +
              (d.getMonth() !== date.getMonth() ? "muted " : "") +
              (dateKey(d) === selected ? "chosen" : "")
            }
            onClick={() => setSelected(dateKey(d))}
          >
            <div className="daytop">
              <button
                className={
                  dateKey(d) === today ? "daynumber current" : "daynumber"
                }
                onClick={() => setSelected(dateKey(d))}
              >
                {d.getDate()}
              </button>
              <button
                className="dayadd"
                aria-label={"Add task on " + dateKey(d)}
                onClick={(e) => {
                  e.stopPropagation();
                  taskModal(undefined, dateKey(d));
                }}
              >
                +
              </button>
            </div>
            {events(d)
              .slice(0, view === "week" ? 15 : 3)
              .map((ev) => (
                <button
                  title={ev.title + " · " + ev.time}
                  key={ev.id}
                  className={"event " + ev.category}
                  onClick={(e) => {
                    e.stopPropagation();
                    setEdit(ev.item);
                    setModal(ev.kind === "block" ? "class-details" : "task");
                  }}
                >
                  <span>
                    {ev.kind === "task" &&
                    ("kind" in ev.item ? ev.item.kind !== "event" : true) &&
                    !ev.title.startsWith("Work")
                      ? "◦ "
                      : ""}
                    {ev.title}
                  </span>
                  {view === "week" && <small>{ev.time}</small>}
                </button>
              ))}
            {events(d).length > 3 && view === "month" && (
              <button
                className="more"
                onClick={() => {
                  setDate(d);
                  setView("week");
                }}
              >
                +{events(d).length - 3} more
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="calendarfooter">
        <div className="legend">
          <span>
            <i className="violet" />
            Academic
          </span>
          <span>
            <i className="blue" />
            Personal
          </span>
          <span>
            <i className="green" />
            Growth & focus
          </span>
          <span>
            <i className="peach" />
            Priority
          </span>
        </div>
        <div className="calendar-tools">
          <button
            className="upload-schedule"
            onClick={() => setModal("import")}
          >
            <Upload size={17} />
            Upload schedule PDF
          </button>
          <button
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
            <Plus size={14} />
            Weekly commitment
          </button>
        </div>
      </div>
    </section>
  );
}
