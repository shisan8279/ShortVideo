import { useStudio } from "../store";
import type { Mode } from "../types";
import { Icon } from "./ui";

const ITEMS: { id: Mode; label: string; icon: string }[] = [
  { id: "script", label: "剧本", icon: "script" },
  { id: "board", label: "分镜", icon: "board" },
  { id: "prompt", label: "提示词", icon: "prompt" },
  { id: "cast", label: "角色", icon: "cast" },
  { id: "refs", label: "参考图", icon: "refs" },
  { id: "progress", label: "进度", icon: "progress" },
  { id: "cut", label: "剪辑", icon: "cut" },
];

export function Rail() {
  const { mode, dispatch } = useStudio();
  return (
    <nav className="rail" aria-label="制作功能">
      {ITEMS.map((item) => (
        <button
          key={item.id}
          type="button"
          className={mode === item.id ? "rail-btn on" : "rail-btn"}
          aria-current={mode === item.id ? "page" : undefined}
          onClick={() => dispatch({ type: "set-mode", mode: item.id })}
        >
          <Icon name={item.icon} />
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
