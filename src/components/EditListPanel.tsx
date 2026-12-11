import { copyText, downloadText } from "../lib/text";
import { formatClock, formatSeconds, orderedShots } from "../lib/time";
import { cutDuration, editItems, editListMarkdown, slugFile, statusMeta } from "../model";
import { useStudio } from "../store";

export function EditListPanel() {
  const { project, dispatch } = useStudio();
  const items = editItems(project);
  const waiting = orderedShots(project.shots).filter((shot) => !shot.inEdit);
  const total = cutDuration(project);

  function copyList() {
    void copyText(editListMarkdown(project)).then(() => dispatch({ type: "toast", text: "剪辑清单已复制" }));
  }

  return (
    <>
      <header className="panel-hd">
        <div>
          <h2>剪辑清单</h2>
          <small>
            {items.length} 条素材 · 成片 {formatClock(total)}
          </small>
        </div>
        <div className="row">
          <button type="button" className="btn btn-ghost" onClick={copyList}>
            复制
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => downloadText(`${slugFile(project.title)}-剪辑清单.md`, editListMarkdown(project), "text/markdown;charset=utf-8")}
          >
            下载
          </button>
        </div>
      </header>
      <div className="panel-scroll">
        <table className="cut-table">
          <thead>
            <tr>
              <th>序</th>
              <th>镜头</th>
              <th>素材</th>
              <th>入点</th>
              <th>出点</th>
              <th>声音</th>
              <th>状态</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((shot, index) => (
              <tr key={shot.id}>
                <td>{index + 1}</td>
                <td>
                  <button type="button" className="linkish" onClick={() => dispatch({ type: "pin-shot", id: shot.id, sceneId: shot.sceneId })}>
                    {shot.code} {shot.title}
                  </button>
                  <small>
                    可用 {formatSeconds(shot.duration)}s
                  </small>
                </td>
                <td>
                  <input aria-label="素材名" value={shot.assetName} onChange={(event) => dispatch({ type: "patch-shot", id: shot.id, patch: { assetName: event.target.value } })} />
                </td>
                <td>
                  <input
                    aria-label="入点"
                    type="number"
                    min={0}
                    max={shot.duration}
                    step={0.1}
                    value={shot.inPoint}
                    onChange={(event) => dispatch({ type: "patch-shot", id: shot.id, patch: { inPoint: event.target.valueAsNumber } })}
                  />
                </td>
                <td>
                  <input
                    aria-label="出点"
                    type="number"
                    min={0}
                    max={shot.duration}
                    step={0.1}
                    value={shot.outPoint}
                    onChange={(event) => dispatch({ type: "patch-shot", id: shot.id, patch: { outPoint: event.target.valueAsNumber } })}
                  />
                </td>
                <td>
                  <input aria-label="声音" value={shot.audioNote} onChange={(event) => dispatch({ type: "patch-shot", id: shot.id, patch: { audioNote: event.target.value } })} />
                </td>
                <td>{statusMeta(shot.status).label}</td>
                <td className="row">
                  <button type="button" className="btn btn-tiny" onClick={() => dispatch({ type: "move-edit", shotId: shot.id, dir: -1 })}>
                    上
                  </button>
                  <button type="button" className="btn btn-tiny" onClick={() => dispatch({ type: "move-edit", shotId: shot.id, dir: 1 })}>
                    下
                  </button>
                  <button type="button" className="btn btn-tiny" onClick={() => dispatch({ type: "toggle-edit", shotId: shot.id })}>
                    移出
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!items.length && <p className="muted">清单是空的。从下面把镜头加进来。</p>}
        <label className="field">
          <span>整条备注可以写在各镜头的声音和素材名里。成片时长按出点减入点相加。</span>
        </label>
        <div className="section-label">
          <span>未入选</span>
        </div>
        <div className="row wrap">
          {waiting.map((shot) => (
            <button key={shot.id} type="button" className="chip" onClick={() => dispatch({ type: "toggle-edit", shotId: shot.id })}>
              + {shot.code} {shot.title}
              <small>{statusMeta(shot.status).label}</small>
            </button>
          ))}
          {!waiting.length && <span className="muted">所有镜头都已入选。</span>}
        </div>
      </div>
    </>
  );
}
