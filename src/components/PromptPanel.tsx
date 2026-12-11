import { useState } from "react";
import { FRAGMENTS, consistencyBlock, linkedCharacters } from "../lib/prompt";
import { copyText } from "../lib/text";
import { useStudio } from "../store";
import { orderedShots } from "../lib/time";

export function PromptPanel() {
  const { project, pinnedShot, dispatch } = useStudio();
  const [copied, setCopied] = useState<string>("");
  const [arm, setArm] = useState(false);
  if (!pinnedShot) {
    return (
      <div className="panel-scroll">
        <h2>提示词</h2>
        <p className="muted">先在时间线上选一个镜头。</p>
      </div>
    );
  }
  const shot = pinnedShot;
  const characters = linkedCharacters(project, shot);

  async function copy(which: "zh" | "en" | "both") {
    const text = which === "zh" ? shot.promptZh : which === "en" ? shot.promptEn : `${shot.promptZh}\n\n${shot.promptEn}`;
    if (!text.trim()) {
      dispatch({ type: "toast", text: "这一侧还是空的" });
      return;
    }
    await copyText(text);
    setCopied(which);
    window.setTimeout(() => setCopied(""), 1400);
  }

  return (
    <>
      <header className="panel-hd">
        <div>
          <h2>提示词</h2>
          <small>
            {shot.code} · {shot.title}
          </small>
        </div>
        <select
          aria-label="选择镜头"
          value={shot.id}
          onChange={(event) => {
            const next = project.shots.find((item) => item.id === event.target.value);
            if (next) dispatch({ type: "pin-shot", id: next.id, sceneId: next.sceneId });
          }}
        >
          {orderedShots(project.shots).map((item) => (
            <option key={item.id} value={item.id}>
              {item.code} {item.title}
            </option>
          ))}
        </select>
      </header>
      <div className="panel-scroll">
        <div className="lock-box">
          <div className="section-label">
            <span>会写进提示词的人物锁定</span>
            <button type="button" className="btn btn-tiny" onClick={() => void copyText(consistencyBlock(characters, "zh")).then(() => dispatch({ type: "toast", text: "人物锁定已复制" }))}>
              复制
            </button>
          </div>
          <p>{consistencyBlock(characters, "zh")}</p>
        </div>
        <label className="field">
          <span>中文提示词</span>
          <textarea rows={8} value={shot.promptZh} onChange={(event) => dispatch({ type: "patch-shot", id: shot.id, patch: { promptZh: event.target.value } })} />
        </label>
        <label className="field">
          <span>英文提示词</span>
          <textarea rows={8} value={shot.promptEn} onChange={(event) => dispatch({ type: "patch-shot", id: shot.id, patch: { promptEn: event.target.value } })} />
        </label>
        <div className="row wrap">
          <button type="button" className="btn btn-primary" onClick={() => void copy("zh")}>
            {copied === "zh" ? "已复制" : "复制中文"}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => void copy("en")}>
            {copied === "en" ? "已复制" : "复制英文"}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => void copy("both")}>
            {copied === "both" ? "已复制" : "复制双语"}
          </button>
        </div>
        <div className="section-label">
          <span>补一句</span>
        </div>
        <div className="row wrap">
          {FRAGMENTS.map((fragment) => (
            <button key={fragment.id} type="button" className="chip" onClick={() => dispatch({ type: "append-fragment", shotId: shot.id, zh: fragment.zh, en: fragment.en })}>
              {fragment.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={arm ? "btn btn-danger" : "btn btn-ghost"}
          onClick={() => {
            if (!arm) {
              setArm(true);
              window.setTimeout(() => setArm(false), 2800);
              return;
            }
            setArm(false);
            dispatch({ type: "assemble", shotId: shot.id });
            dispatch({ type: "toast", text: "已按镜头和角色设定重写" });
          }}
        >
          {arm ? "确认覆盖当前提示词" : "按镜头信息重写"}
        </button>
        <p className="muted">重写会用场次、运镜、画面、绑定角色和参考图槽位拼出中英文。你改过的句子会被换掉。</p>
      </div>
    </>
  );
}
