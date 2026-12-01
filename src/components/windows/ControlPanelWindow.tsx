import { programs } from "../desktop/programs";

type Setting = "display" | "power-management";

export default function ControlPanelWindow({
  onOpen,
}: {
  onOpen: (setting: Setting) => void;
}) {
  return (
    <div className="explorer">
      <div className="explorer-files">
        <div className="files-icons">
          {(["display", "power-management"] as const).map((setting) => {
            const { title, icon: Icon } = programs[setting];
            return (
              <button
                key={setting}
                type="button"
                className="projects-explorer-icon"
                onClick={() => onOpen(setting)}
              >
                <Icon variant="32x32_4" aria-hidden="true" />
                <span className="projects-explorer-icon__label">{title}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="window-status-bar">2 object(s)</div>
    </div>
  );
}
