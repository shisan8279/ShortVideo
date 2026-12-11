import { useState } from "react";
import { compressImage, isSafeImage } from "../lib/text";
import { orderedShots } from "../lib/time";
import { useStudio } from "../store";
import type { FrameKind, FrameRef, Shot } from "../types";
import { ShotStill } from "./visuals";

export function ReferencePanel() {
  const { project, pinnedShot, inspectFrameId, dispatch } = useStudio();
  if (!pinnedShot) {
    return (
      <div className="panel-scroll">
        <h2>图片参考</h2>
        <p className="muted">先选一个镜头，再管理它的首帧、尾帧和参考图。</p>
      </div>
    );
  }
  const shot = pinnedShot;
  const first = shot.frames.find((frame) => frame.kind === "first") ?? null;
  const last = shot.frames.find((frame) => frame.kind === "last") ?? null;
  const refs = shot.frames.filter((frame) => frame.kind === "reference");

  async function take(file: File, kind: FrameKind) {
    if (!file.type.startsWith("image/")) {
      dispatch({ type: "toast", text: "请上传图片" });
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      dispatch({ type: "toast", text: "图片请小于 12MB" });
      return;
    }
    try {
      const dataUrl = await compressImage(file);
      dispatch({ type: "add-frame", shotId: shot.id, kind, dataUrl });
    } catch {
      dispatch({ type: "toast", text: "这张图处理失败" });
    }
  }

  return (
    <>
      <header className="panel-hd">
        <div>
          <h2>图片参考</h2>
          <small>首帧、尾帧、参考图都跟当前镜头走</small>
        </div>
      </header>
      <div className="panel-scroll">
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
        <FrameBlock title="首帧" hint="视频从这里开始" frame={first} kind="first" shot={shot} activeId={inspectFrameId} onFile={(file) => void take(file, "first")} />
        <FrameBlock title="尾帧" hint="动作落到这里" frame={last} kind="last" shot={shot} activeId={inspectFrameId} onFile={(file) => void take(file, "last")} />
        <div className="section-label">
          <span>参考图 · {refs.length}/6</span>
          <span className="muted">服装、道具、色板</span>
        </div>
        <div className="stack">
          {refs.map((frame) => (
            <FrameCard key={frame.id} frame={frame} shot={shot} active={inspectFrameId === frame.id} />
          ))}
        </div>
        {refs.length < 6 && <DropZone label="添加参考图" onFile={(file) => void take(file, "reference")} />}
        {!first && shot.status !== "idle" && <p className="callout">这一镜还没有首帧。生成视频时通常要靠它定构图。</p>}
        <p className="muted">图片压成较小的 JPEG 后，保存在这台浏览器里。</p>
      </div>
    </>
  );
}

function FrameBlock({
  title,
  hint,
  frame,
  kind,
  shot,
  activeId,
  onFile,
}: {
  title: string;
  hint: string;
  frame: FrameRef | null;
  kind: FrameKind;
  shot: Shot;
  activeId: string | null;
  onFile: (file: File) => void;
}) {
  const { dispatch } = useStudio();
  return (
    <section className="frame-block">
      <div className="section-label">
        <span>{title}</span>
        <span className="muted">{hint}</span>
      </div>
      {frame ? (
        <FrameCard frame={frame} shot={shot} active={activeId === frame.id} />
      ) : (
        <div className="stack">
          <DropZone label={`上传${title}`} onFile={onFile} />
          <button type="button" className="btn btn-tiny" onClick={() => dispatch({ type: "add-frame", shotId: shot.id, kind, label: title })}>
            先记一条占位
          </button>
        </div>
      )}
    </section>
  );
}

function FrameCard({ frame, shot, active }: { frame: FrameRef; shot: Shot; active: boolean }) {
  const { dispatch } = useStudio();
  const image = isSafeImage(frame.dataUrl) ? frame.dataUrl : "";
  return (
    <article className={active ? "frame-card on" : "frame-card"}>
      <button type="button" className="frame-thumb" onClick={() => dispatch({ type: "inspect-frame", id: frame.id })}>
        {image ? <img src={image} alt={frame.label} /> : <ShotStill palette={shot.palette} />}
      </button>
      <div className="stack">
        <input aria-label="名称" value={frame.label} onChange={(event) => dispatch({ type: "patch-frame", shotId: shot.id, frameId: frame.id, patch: { label: event.target.value } })} />
        <textarea
          rows={2}
          aria-label="备注"
          placeholder="这张图要锁住什么"
          value={frame.note}
          onChange={(event) => dispatch({ type: "patch-frame", shotId: shot.id, frameId: frame.id, patch: { note: event.target.value } })}
        />
        <div className="row">
          <label className="btn btn-tiny file-btn">
            {image ? "替换图片" : "上传图片"}
            <input
              hidden
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                void compressImage(file)
                  .then((dataUrl) => dispatch({ type: "patch-frame", shotId: shot.id, frameId: frame.id, patch: { dataUrl } }))
                  .catch(() => dispatch({ type: "toast", text: "这张图处理失败" }));
              }}
            />
          </label>
          <button type="button" className="btn btn-tiny" onClick={() => dispatch({ type: "delete-frame", shotId: shot.id, frameId: frame.id })}>
            移除
          </button>
        </div>
      </div>
    </article>
  );
}

function DropZone({ label, onFile }: { label: string; onFile: (file: File) => void }) {
  const [over, setOver] = useState(false);
  return (
    <label
      className={over ? "drop over" : "drop"}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        const file = event.dataTransfer.files?.[0];
        if (file) onFile(file);
      }}
    >
      {label}
      <input
        hidden
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
    </label>
  );
}
