import { CalendarDays, Clock, MapPin, UserRound } from "lucide-react";
import { weekdays } from "../data/schedule.js";
import { friendly } from "../data/display.js";
export default function ClassDetails({ edit, setModal }) {
  return (
    <div className="class-details">
      <span className="badge violet">
        {edit.courseCode || "Weekly commitment"}
      </span>
      <h3>{edit.title}</h3>
      <dl>
        <div>
          <dt>
            <Clock size={17} />
            When
          </dt>
          <dd>
            {weekdays[edit.day]} · {edit.start}–{edit.end}
            <small>{Intl.DateTimeFormat().resolvedOptions().timeZone}</small>
          </dd>
        </div>
        <div>
          <dt>
            <CalendarDays size={17} />
            Dates
          </dt>
          <dd>
            {edit.startDate && edit.endDate
              ? `${friendly(edit.startDate)}, ${edit.startDate.slice(0, 4)} – ${friendly(edit.endDate)}, ${edit.endDate.slice(0, 4)}`
              : "Repeats every week"}
          </dd>
        </div>
        <div>
          <dt>
            <MapPin size={17} />
            Where
          </dt>
          <dd>{edit.location || "Location not provided"}</dd>
        </div>
        <div>
          <dt>
            <UserRound size={17} />
            Professor
          </dt>
          <dd>{edit.professor || "Professor not provided"}</dd>
        </div>
      </dl>
      <button className="primary" onClick={() => setModal("block")}>
        Edit this weekly meeting
      </button>
    </div>
  );
}
