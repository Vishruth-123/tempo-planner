import PlannerDialogs from "./components/PlannerDialogs.jsx";
import Sidebar from "./components/Sidebar.jsx";
import CalendarView from "./components/CalendarView.jsx";
import TaskList from "./components/TaskList.jsx";
import GoalsView from "./components/GoalsView.jsx";
import GoalHighlights from "./components/GoalHighlights.jsx";
import TodoPanel from "./components/TodoPanel.jsx";
import { apiFetch as fetch } from "./services/api.js";
import { useAuth } from "./context/AuthContext.jsx";

import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  Plus,
  Target,
  X,
  CheckCheck,
  Bell,
} from "lucide-react";
import { blank, dateKey, findSlot, eventConflicts } from "./data/planner";
import AssistantPanel from "./components/AssistantPanel";
import { taskSchema } from "./data/tasks";
import ScheduleImport from "./components/ScheduleImport";
import { occursOn } from "./data/schedule";
import { friendly, uid } from "./data/display.js";
export default function App() {
  const { user, authReady, signIn } = useAuth();
  const [data, setData] = useState(blank),
    [ready, setReady] = useState(false),
    [saving, setSaving] = useState(false),
    [notice, setNotice] = useState(""),
    [cloud, setCloud] = useState(true),
    [revision, setRevision] = useState(0);
  const [date, setDate] = useState(new Date()),
    [selected, setSelected] = useState(dateKey(new Date())),
    [view, setView] = useState("month"),
    [section, setSection] = useState("Calendar"),
    [modal, setModal] = useState(""),
    [edit, setEdit] = useState({}),
    [filter, setFilter] = useState("Upcoming"),
    [demo, setDemo] = useState(false),
    [reminders, setReminders] = useState(false);
  const draftSaved = useRef(null);
  const lock = useRef(false);
  const today = dateKey(new Date());
  useEffect(() => {
    if (!authReady) return;
    const controller = new AbortController();
    setReady(false);
    setCloud(false);
    fetch("/api/state", { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw Error("Sign in to save your planner.");
        const j = await r.json();
        if (controller.signal.aborted) return;
        setData(j.data ? { ...blank, ...j.data } : structuredClone(blank));
        setCloud(true);
        setDemo(false);
        setRevision(j.revision);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        setData(structuredClone(blank));
        setCloud(false);
        setNotice(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setReady(true);
      });
    return () => controller.abort();
  }, [user?.uid, authReady]);
  async function save(next) {
    if (lock.current) {
      setNotice("Please wait for the current save.");
      return false;
    }
    if (demo) {
      setData(next);
      return true;
    }
    if (!cloud) {
      setNotice(
        "Sign in before saving your own planner. You can explore the demo.",
      );
      return false;
    }
    lock.current = true;
    setSaving(true);
    try {
      const r = await fetch("/api/state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: next, revision }),
      });
      const j = await r.json();
      if (!r.ok) throw Error(j.error || "Could not save. Please try again.");
      setData(next);
      setRevision(j.revision);
      return true;
    } catch (e) {
      setNotice(e.message);
      return false;
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }
  useEffect(() => {
    if (!ready || demo) return;
    const key = "tempo-checkin-" + dateKey(new Date());
    if (
      data.tasks.some(
        (t) =>
          t.kind !== "event" &&
          !t.done &&
          (+new Date(t.date + "T" + t.time) - Date.now()) / 86400000 <= 7,
      ) &&
      !localStorage.getItem(key)
    ) {
      setReminders(true);
      localStorage.setItem(key, "seen");
    }
  }, [ready, data.tasks, demo]);
  const upcoming = data.tasks
    .filter((t) => t.kind !== "event" && !t.done)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const due = upcoming.filter(
    (t) => (+new Date(t.date + "T" + t.time) - Date.now()) / 86400000 <= 7,
  );
  const visible =
    filter === "Completed"
      ? data.tasks.filter((t) => t.kind !== "event" && t.done)
      : filter === "Today"
        ? upcoming.filter((t) => t.date === today)
        : upcoming;
  function taskModal(t, d) {
    draftSaved.current = null;
    setEdit(
      t || {
        title: "",
        date: d || selected,
        time: "",
        minutes: 60,
        category: "violet",
        done: false,
        schedule: true,
      },
    );
    setModal("task");
  }
  async function submitTask(e) {
    e.preventDefault();
    const parsed = taskSchema.safeParse({
      ...edit,
      id: edit.id || uid(),
      minutes: Number(edit.minutes),
    });
    if (!parsed.success) {
      setNotice("Check the title, date, time, and duration.");
      return;
    }
    const t = parsed.data;
    const existing = {
      ...data,
      tasks: data.tasks.filter((x) => x.id !== t.id),
    };
    if (t.kind === "event") {
      delete t.session;
      const conflicts = eventConflicts(existing, t);
      if (conflicts.length && !edit.acceptOverlap) {
        setEdit({
          ...edit,
          conflictMessage:
            "Overlaps with " +
            conflicts.join(", ") +
            ". Confirm below to keep both.",
        });
        return;
      }
    }
    let warning = "";
    if (t.kind !== "event" && edit.schedule) {
      const slot = findSlot(
        existing,
        t.minutes,
        new Date(t.date + "T" + t.time),
      );
      if (slot) t.session = slot.toISOString();
      else {
        delete t.session;
        warning =
          "Task saved, but no work session fits before its deadline. Try changing planning hours or moving a flexible task.";
      }
    }
    if (await save({ ...data, tasks: [...existing.tasks, t] })) {
      setModal("");
      setDate(new Date(t.date + "T12:00:00"));
      setSelected(t.date);
      setSection("Calendar");
      if (warning) setNotice(warning);
      draftSaved.current?.();
      draftSaved.current = null;
    }
  }
  async function toggle(t) {
    await save({
      ...data,
      tasks: data.tasks.map((x) =>
        x.id === t.id ? { ...x, done: !x.done } : x,
      ),
    });
  }
  function loadDemo() {
    const d = structuredClone(blank);
    const now = new Date();
    d.settings.name = "Vishruth";
    d.blocks = [
      {
        id: uid(),
        title: "Computer Science",
        day: 2,
        start: "10:00",
        end: "11:15",
        category: "violet",
      },
      {
        id: uid(),
        title: "Calculus II",
        day: 4,
        start: "13:00",
        end: "14:15",
        category: "blue",
      },
      {
        id: uid(),
        title: "ACM meeting",
        day: 3,
        start: "17:00",
        end: "18:00",
        category: "green",
      },
    ];
    d.tasks = [
      ["CS homework", 2, "violet"],
      ["Extra credit assignment", 4, "peach"],
      ["Internship application", 6, "blue"],
    ].map(([title, n, category]) => {
      const day = new Date(now);
      day.setDate(day.getDate() + Number(n));
      return {
        id: uid(),
        title: String(title),
        date: dateKey(day),
        time: "23:59",
        minutes: 60,
        category: String(category),
        done: false,
      };
    });
    d.goals = [
      {
        id: uid(),
        title: "Finish my ML certification",
        step: "Complete the next lesson",
        minutes: 45,
        completed: 2,
        target: 8,
      },
    ];
    setDemo(true);
    setData(d);
    setDate(now);
    setNotice(
      "Demo workspace — changes here are not saved to your real planner.",
    );
  }
  async function exitDemo() {
    const r = await fetch("/api/state");
    if (r.ok) {
      const j = await r.json();
      setData(j.data ? { ...blank, ...j.data } : blank);
      setRevision(j.revision);
    } else setData(blank);
    setDemo(false);
  }
  function shift(n) {
    const d = new Date(date);
    if (view === "month") {
      d.setDate(1);
      d.setMonth(d.getMonth() + n);
    } else d.setDate(d.getDate() + n * 7);
    setDate(d);
  }
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const start = new Date(first);
  start.setDate(1 - first.getDay());
  if (view === "week") {
    start.setTime(date.getTime());
    start.setDate(start.getDate() - start.getDay());
  }
  const days = Array.from({ length: view === "month" ? 42 : 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
  function events(d) {
    const key = dateKey(d);
    return [
      ...data.blocks
        .filter((b) => occursOn(b, d))
        .map((b) => ({
          id: b.id,
          title: b.title,
          category: b.category,
          time: b.start,
          kind: "block",
          item: b,
        })),
      ...data.tasks
        .filter((t) => t.date === key && !t.done)
        .map((t) => ({
          id: t.id,
          title: t.title,
          category: t.category,
          time: t.time,
          kind: "task",
          item: t,
        })),
      ...data.tasks
        .filter(
          (t) =>
            t.kind !== "event" &&
            t.session &&
            dateKey(new Date(t.session)) === key &&
            !t.done,
        )
        .map((t) => ({
          id: t.id + "s",
          title: "Work · " + t.title,
          category: "green",
          time: new Date(t.session).toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          kind: "task",
          item: t,
        })),
    ].sort((a, b) => a.time.localeCompare(b.time));
  }
  async function scheduleGoal(g) {
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + 7);
    const slot = findSlot(data, g.minutes, deadline);
    if (!slot) {
      setNotice(
        "No free session this week. Adjust planning hours or move a flexible task.",
      );
      return;
    }
    const t = {
      id: uid(),
      title: g.step || g.title,
      date: dateKey(slot),
      time: new Date(+slot + g.minutes * 60000).toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      minutes: g.minutes,
      category: "green",
      done: false,
      session: slot.toISOString(),
    };
    if (await save({ ...data, tasks: [...data.tasks, t] }))
      setNotice("Goal session scheduled for " + friendly(dateKey(slot)) + ".");
  }
  const icon = (n) =>
    n === "Calendar" ? (
      <CalendarDays size={19} />
    ) : n === "Tasks" ? (
      <CheckCheck size={19} />
    ) : (
      <Target size={19} />
    );
  return (
    <div className="app">
      <Sidebar
        data={data}
        section={section}
        setSection={setSection}
        setModal={setModal}
        setEdit={setEdit}
        upcoming={upcoming}
        icon={icon}
      />
      <main>
        <header>
          <div className="breadcrumb">
            Workspace <span>/</span> {section}
          </div>
          <div className="header-right">
            <span className="sync">
              {demo
                ? "Demo mode"
                : saving
                  ? "Saving…"
                  : ready && cloud
                    ? "Saved to your account"
                    : "Sign in to save"}
            </span>
            {!cloud && (
              <a
                href="#"
                onClick={async (e) => {
                  e.preventDefault();
                  try {
                    await signIn();
                  } catch (error) {
                    setNotice(error.message);
                  }
                }}
              >
                Sign in
              </a>
            )}
            <button
              className="iconbutton"
              aria-label="Reminders"
              onClick={() => setReminders(!reminders)}
            >
              <Bell size={19} />
              {due.length > 0 && <i />}
            </button>
          </div>
        </header>
        <div className="pageheading">
          <div>
            <div className="eyebrow">A LITTLE MORE INTENTION, EVERY DAY</div>
            <h1>
              {section === "Calendar"
                ? "Make room for what matters."
                : section === "Tasks"
                  ? "Less in your head. More done."
                  : "Keep the bigger picture close."}
            </h1>
            <p>
              {section === "Calendar"
                ? "Your classes, deadlines, and next big thing. All in a good place."
                : section === "Tasks"
                  ? "A work session is a start. Mark it done when you’ve actually finished."
                  : "Turn “one day” into a little time this week."}
            </p>
          </div>
          <button className="primary" onClick={() => taskModal()}>
            <Plus size={17} />
            New task
          </button>
        </div>
        {notice && (
          <div className="notice" role="status">
            {notice}
            <button aria-label="Dismiss" onClick={() => setNotice("")}>
              <X size={16} />
            </button>
          </div>
        )}
        {demo && (
          <div className="demo-banner">
            You’re exploring a sample week. Nothing here is your real schedule.
            <button onClick={exitDemo}>Back to my planner</button>
          </div>
        )}
        {reminders && (
          <div className="reminderbox">
            <h3>Your deadline check-in</h3>
            <p>In-app reminders only. Nothing is sent when Tempo is closed.</p>
            {due.length ? (
              due.map((t) => (
                <button key={t.id} onClick={() => taskModal(t)}>
                  {t.title}
                  <span>
                    {t.date < today ? "Overdue" : friendly(t.date)} · {t.time}
                  </span>
                </button>
              ))
            ) : (
              <p>You have no deadlines in the next seven days.</p>
            )}
          </div>
        )}
        <div className="contentgrid">
          <div className="maincolumn">
            {section === "Calendar" && (
              <CalendarView
                date={date}
                setDate={setDate}
                selected={selected}
                setSelected={setSelected}
                view={view}
                setView={setView}
                section={section}
                setModal={setModal}
                setEdit={setEdit}
                today={today}
                taskModal={taskModal}
                shift={shift}
                days={days}
                events={events}
              />
            )}
            {section === "Tasks" && (
              <TaskList
                data={data}
                date={date}
                section={section}
                filter={filter}
                today={today}
                taskModal={taskModal}
                toggle={toggle}
              />
            )}
            {section === "Goals" && (
              <GoalsView
                data={data}
                section={section}
                setModal={setModal}
                setEdit={setEdit}
                save={save}
                scheduleGoal={scheduleGoal}
              />
            )}
            {section === "Calendar" && (
              <GoalHighlights
                data={data}
                section={section}
                setModal={setModal}
                setEdit={setEdit}
                scheduleGoal={scheduleGoal}
              />
            )}
            {!data.tasks.length && !data.blocks.length && !demo && (
              <div className="firststeps">
                <span>New here? Start with one class and one deadline.</span>
                <button onClick={loadDemo}>Explore a sample planner</button>
              </div>
            )}
          </div>
          <aside className="rightcolumn">
            <TodoPanel
              date={date}
              section={section}
              filter={filter}
              setFilter={setFilter}
              today={today}
              upcoming={upcoming}
              visible={visible}
              taskModal={taskModal}
              toggle={toggle}
            />
            <AssistantPanel
              data={data}
              demo={demo}
              onReview={(draft, saved) => {
                draftSaved.current = saved;
                setEdit({
                  ...draft,
                  minutes: draft.minutes ?? "",
                  category: draft.kind === "event" ? "blue" : "violet",
                  done: false,
                  schedule: false,
                });
                setModal("task");
              }}
            />
          </aside>
        </div>
        <footer>
          Make progress. Leave room to breathe.
          <span>Tempo · Your time, thoughtfully.</span>
        </footer>
      </main>
      <PlannerDialogs
        data={data}
        saving={saving}
        setNotice={setNotice}
        date={date}
        setDate={setDate}
        setSelected={setSelected}
        section={section}
        setSection={setSection}
        modal={modal}
        setModal={setModal}
        edit={edit}
        setEdit={setEdit}
        filter={filter}
        save={save}
        submitTask={submitTask}
        days={days}
        events={events}
      />
    </div>
  );
}
