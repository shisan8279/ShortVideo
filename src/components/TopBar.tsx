import { useState } from "react";
import { uid } from "../lib/id";
import { copyText, downloadText } from "../lib/text";
import { cloneProject, editListMarkdown, normalizeProject, slugFile } from "../model";
import { useStudio } from "../store";
import type { TopView } from "../types";
import { Icon, useDismiss } from "./ui";

const VIEWS: { id: TopView; label: string; icon: string }[] = [
  { id: "preview", label: "预览", icon: "preview" },
  { id: "videos", label: "成片", icon: "videos" },
  { id: "settings", label: "设置", icon: "settings" },
];

export function TopBar() {
  const studio = useStudio();
  const [menu, setMenu] = useState<"save" | "help" | null>(null);
  const ref = useDismiss(menu !== null, () => setMenu(null));

  async function onImport(file: File) {
    try {
      const parsed = normalizeProject(JSON.parse(await file.text()));
      const copy = parsed && cloneProject(parsed, `${parsed.title} 导入`);
      if (!copy) {
        studio.dispatch({ type: "toast", text: "这个文件不是故事工程" });
        return;
      }
      copy.id = uid("pj");
      studio.dispatch({ type: "import-project", project: copy });
      setMenu(null);
    } catch {
      studio.dispatch({ type: "toast", text: "文件读不出来" });
    }
  }

  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark">V</span>
        <div>
          <strong>VeoStudio</strong>
          <small>{studio.project.title}</small>
        </div>
      </div>
      <div className="view-switch" role="tablist">
        {VIEWS.map((view) => (
          <button
            key={view.id}
            type="button"
            role="tab"
            aria-selected={studio.view === view.id}
            className={studio.view === view.id ? "view-tab on" : "view-tab"}
            onClick={() => studio.dispatch({ type: "set-view", view: view.id })}
          >
            <Icon name={view.icon} />
            {view.label}
          </button>
        ))}
      </div>
      <div className="top-actions" ref={ref}>
        <button type="button" className="icon-btn" aria-label="功能说明" onClick={() => setMenu(menu === "help" ? null : "help")}>
          ?
        </button>
        <button type="button" className={studio.saveError ? "save-pill bad" : "save-pill"} onClick={() => setMenu(menu === "save" ? null : "save")}>
          {studio.saveError ? "未能保存" : "已保存"}
        </button>
        <span className="avatar" aria-hidden="true">
          我
        </span>
        {menu === "help" && (
          <div className="pop help-pop">
            <strong>制作台里的七件事</strong>
            <p>剧本管理故事和场次。分镜让每个镜头单独改。提示词支持中英文一键复制。</p>
            <p>角色设定会写进提示词，保证人物前后一致。参考图管理首帧、尾帧和参考图。</p>
            <p>进度跟踪每一镜的生成状态。剪辑清单汇总最终要进成片的素材。</p>
            <p className="muted">空格播放，左右方向键换镜头。工程保存在这台浏览器里。</p>
          </div>
        )}
        {menu === "save" && (
          <div className="pop">
            <strong>{studio.saveError ? studio.saveError : "工程在这台浏览器里"}</strong>
            <p className="muted">换一台电脑前，先导出 JSON。</p>
            <div className="row">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => downloadText(`${slugFile(studio.project.title)}.json`, JSON.stringify(studio.project, null, 2), "application/json")}
              >
                导出故事
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  void copyText(editListMarkdown(studio.project)).then(() => studio.dispatch({ type: "toast", text: "剪辑清单已复制" }));
                }}
              >
                复制剪辑清单
              </button>
            </div>
            <label className="btn btn-primary file-btn">
              导入故事
              <input
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void onImport(file);
                }}
              />
            </label>
          </div>
        )}
      </div>
    </header>
  );
}
