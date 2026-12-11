import { uid } from "../lib/id";
import { downloadText } from "../lib/text";
import { cloneProject, normalizeProject, slugFile } from "../model";
import { useStudio } from "../store";
import { ConfirmButton, Field } from "./ui";

export function SettingsView() {
  const { project, projects, dispatch } = useStudio();
  return (
    <section className="settings">
      <header className="panel-hd">
        <div>
          <h2>故事设置</h2>
          <small>风格句会在重写提示词时附在最后。</small>
        </div>
      </header>
      <div className="settings-grid">
        <Field label="故事名">
          <input value={project.title} onChange={(event) => dispatch({ type: "patch-project", patch: { title: event.target.value } })} />
        </Field>
        <Field label="类型">
          <input value={project.genre} onChange={(event) => dispatch({ type: "patch-project", patch: { genre: event.target.value } })} />
        </Field>
        <Field label="一句话故事">
          <textarea rows={3} value={project.logline} onChange={(event) => dispatch({ type: "patch-project", patch: { logline: event.target.value } })} />
        </Field>
        <Field label="中文风格">
          <textarea rows={3} value={project.styleZh} onChange={(event) => dispatch({ type: "patch-project", patch: { styleZh: event.target.value } })} />
        </Field>
        <Field label="英文风格">
          <textarea rows={3} value={project.styleEn} onChange={(event) => dispatch({ type: "patch-project", patch: { styleEn: event.target.value } })} />
        </Field>
        <div className="stack">
          <h3>故事列表</h3>
          {projects.map((item) => (
            <div key={item.id} className={item.id === project.id ? "project-row on" : "project-row"}>
              <button type="button" onClick={() => dispatch({ type: "switch-project", id: item.id })}>
                <b>{item.title}</b>
                <small>
                  {item.scenes.length} 场 · {item.shots.length} 镜 · {item.characters.length} 人
                </small>
              </button>
              <button type="button" className="btn btn-tiny" onClick={() => dispatch({ type: "duplicate-project", id: item.id })}>
                复制
              </button>
              <ConfirmButton label="删除" confirmLabel="确认" onConfirm={() => dispatch({ type: "delete-project", id: item.id })} />
            </div>
          ))}
          <div className="row wrap">
            <button type="button" className="btn btn-primary" onClick={() => dispatch({ type: "add-project" })}>
              新故事
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => downloadText(`${slugFile(project.title)}.json`, JSON.stringify(project, null, 2), "application/json")}>
              导出当前故事
            </button>
            <label className="btn btn-ghost file-btn">
              导入
              <input
                hidden
                type="file"
                accept="application/json,.json"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  void file.text().then((text) => {
                    try {
                      const parsed = normalizeProject(JSON.parse(text));
                      const copy = parsed && cloneProject(parsed, `${parsed.title} 导入`);
                      if (!copy) {
                        dispatch({ type: "toast", text: "这个文件不是故事工程" });
                        return;
                      }
                      copy.id = uid("pj");
                      dispatch({ type: "import-project", project: copy });
                    } catch {
                      dispatch({ type: "toast", text: "文件读不出来" });
                    }
                  });
                }}
              />
            </label>
            <ConfirmButton label="恢复示例《星门回响》" confirmLabel="确认覆盖示例" onConfirm={() => dispatch({ type: "restore-sample" })} />
          </div>
        </div>
      </div>
    </section>
  );
}
