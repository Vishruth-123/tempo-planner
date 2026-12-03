import { Settings2 } from "lucide-react";

export default function Sidebar({
  data,
  section,
  setSection,
  setModal,
  setEdit,
  upcoming,
  icon,
}) {
  return (
    <aside className="nav">
      <a className="brand" href="/">
        <span className="brandmark">t</span>tempo
        <span className="branddot">.</span>
      </a>
      <div className="workspace">YOUR WORKSPACE</div>
      <nav>
        {["Calendar", "Tasks", "Goals"].map((n) => (
          <button
            key={n}
            className={section === n ? "navitem active" : "navitem"}
            onClick={() => setSection(n)}
          >
            {icon(n)}
            {n}
            {n === "Tasks" && <span className="count">{upcoming.length}</span>}
          </button>
        ))}
      </nav>
      <div className="nav-note">
        <div className="orbit">✳</div>
        <h3>
          A little structure.
          <br />A lot more possibility.
        </h3>
        <p>Make space for the things you keep meaning to do.</p>
      </div>
      <div className="navbottom">
        <button
          className="navitem"
          onClick={() => {
            setEdit({ ...data.settings });
            setModal("settings");
          }}
        >
          <Settings2 size={18} />
          Preferences
        </button>
        <button
          className="profile"
          onClick={() => {
            setEdit({ ...data.settings });
            setModal("settings");
          }}
        >
          <span className="avatar">{data.settings.name.slice(0, 1)}</span>
          <span>
            {data.settings.name}
            <small>Personal workspace</small>
          </span>
        </button>
      </div>
    </aside>
  );
}
