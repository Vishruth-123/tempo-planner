import TaskForm from "./TaskForm.jsx";
import ClassDetails from "./ClassDetails.jsx";
import WeeklyCommitmentForm from "./WeeklyCommitmentForm.jsx";
import GoalForm from "./GoalForm.jsx";
import PreferencesForm from "./PreferencesForm.jsx";
import { X } from "lucide-react";
import ScheduleImport from "./ScheduleImport";

export default function PlannerDialogs({
  data,
  saving,
  setNotice,
  setDate,
  setSelected,
  section,
  setSection,
  modal,
  setModal,
  edit,
  setEdit,
  filter,
  save,
  submitTask,
}) {
  return (
    <>
      {" "}
      {modal === "import" && (
        <ScheduleImport
          blocks={data.blocks}
          onSave={async (blocks) => {
            const ok = await save({ ...data, blocks });
            if (ok) {
              const first = blocks
                .filter((b) => b.source === "schedule-pdf" && b.startDate)
                .map((b) => b.startDate)
                .sort()[0];
              if (first) {
                setDate(new Date(first + "T12:00:00"));
                setSelected(first);
              }
              setSection("Calendar");
            }
            return ok;
          }}
          onClose={() => setModal("")}
        />
      )}
      {modal && modal !== "import" && (
        <div className="overlay" onClick={() => setModal("")}>
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-title">
              <h2 id="modal-title">
                {modal === "task"
                  ? edit.kind === "event"
                    ? edit.id
                      ? "Edit event"
                      : "Review event"
                    : edit.id
                      ? "Edit task"
                      : "Review task"
                  : modal === "class-details"
                    ? "Class details"
                    : modal === "block"
                      ? "Your weekly commitment"
                      : modal === "goal"
                        ? "Make room for a goal"
                        : "Your planning preferences"}
              </h2>
              <button
                className="iconbutton"
                aria-label="Close dialog"
                onClick={() => setModal("")}
              >
                <X size={20} />
              </button>
            </div>
            {modal === "task" && (
              <TaskForm
                edit={edit}
                setEdit={setEdit}
                saving={saving}
                save={save}
                data={data}
                setModal={setModal}
                submitTask={submitTask}
              />
            )}
            {modal === "class-details" && (
              <ClassDetails edit={edit} setModal={setModal} />
            )}
            {modal === "block" && (
              <WeeklyCommitmentForm
                edit={edit}
                setEdit={setEdit}
                saving={saving}
                save={save}
                data={data}
                setModal={setModal}
                setNotice={setNotice}
              />
            )}
            {modal === "goal" && (
              <GoalForm
                edit={edit}
                setEdit={setEdit}
                saving={saving}
                save={save}
                data={data}
                setModal={setModal}
              />
            )}
            {modal === "settings" && (
              <PreferencesForm
                edit={edit}
                setEdit={setEdit}
                saving={saving}
                save={save}
                data={data}
                setModal={setModal}
                setNotice={setNotice}
              />
            )}
          </section>
        </div>
      )}
    </>
  );
}
