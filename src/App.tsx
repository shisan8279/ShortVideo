import { useEffect, useRef } from "react";
import { CastPanel, CharacterModal, CharacterRail } from "./components/CharacterPanel";
import { EditListPanel } from "./components/EditListPanel";
import { Preview } from "./components/Preview";
import { ProgressPanel } from "./components/ProgressPanel";
import { PromptPanel } from "./components/PromptPanel";
import { Rail } from "./components/Rail";
import { ReferencePanel } from "./components/ReferencePanel";
import { ScriptPanel } from "./components/ScriptPanel";
import { SettingsView } from "./components/SettingsView";
import { StoryboardPanel } from "./components/StoryboardPanel";
import { Timeline } from "./components/Timeline";
import { TopBar } from "./components/TopBar";
import { VideosView } from "./components/VideosView";
import { PlayProvider, usePlay } from "./components/play";
import { StudioProvider, useStudio } from "./store";
import { orderedShots, shotStart, totalDuration } from "./lib/time";

export function App() {
  return (
    <StudioProvider>
      <Frame />
    </StudioProvider>
  );
}

function KeyHandler() {
  const studio = useStudio();
  const play = usePlay();
  const studioRef = useRef(studio);
  const playRef = useRef(play);
  studioRef.current = studio;
  playRef.current = play;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if (typing) return;
      const currentPlay = playRef.current;
      const currentStudio = studioRef.current;
      if (event.code === "Space" && !event.repeat) {
        event.preventDefault();
        currentPlay.toggle();
      }
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        const shots = orderedShots(currentStudio.project.shots);
        const current = shots.find((shot) => shot.id === currentStudio.pinnedShotId) ?? shots[0];
        const index = shots.findIndex((shot) => shot.id === current?.id);
        const next = shots[index + (event.key === "ArrowRight" ? 1 : -1)];
        if (!next) return;
        currentPlay.pause();
        currentStudio.dispatch({ type: "pin-shot", id: next.id, sceneId: next.sceneId });
        currentPlay.seek(shotStart(shots, next.id));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return null;
}

function PinSync() {
  const { pinnedShotId, project } = useStudio();
  const play = usePlay();
  const playRef = useRef(play);
  playRef.current = play;

  useEffect(() => {
    if (!pinnedShotId || playRef.current.playing) return;
    const shots = orderedShots(project.shots);
    const shot = shots.find((item) => item.id === pinnedShotId);
    if (!shot) return;
    const start = shotStart(shots, pinnedShotId);
    const head = playRef.current.playhead;
    if (head >= start && head < start + shot.duration - 0.05) return;
    playRef.current.seek(start);
  }, [pinnedShotId, project.shots]);

  return null;
}

function Frame() {
  const { project } = useStudio();
  return (
    <PlayProvider key={project.id} duration={totalDuration(project.shots)}>
      <Shell />
    </PlayProvider>
  );
}

function Shell() {
  const studio = useStudio();
  const solo = studio.mode === "progress" || studio.mode === "cut";

  return (
    <div className={studio.view === "preview" ? "app" : "app no-tl"}>
      <TopBar />
      <div className={studio.view === "preview" ? "middle" : "middle wide"}>
        {studio.view === "preview" && <Rail />}
        <div className="workspace-wrap">
          {studio.view === "videos" && <VideosView />}
          {studio.view === "settings" && <SettingsView />}
          {studio.view === "preview" && (
            <div className={`workspace ${solo ? "solo" : ""}`}>
              {solo ? (
                <section className="panel solo-panel">{studio.mode === "progress" ? <ProgressPanel /> : <EditListPanel />}</section>
              ) : (
                <>
                  <aside className="panel left">
                    {studio.mode === "script" && <ScriptPanel />}
                    {studio.mode === "board" && <StoryboardPanel />}
                    {studio.mode === "prompt" && <PromptPanel />}
                    {studio.mode === "cast" && <CastPanel />}
                    {studio.mode === "refs" && <ReferencePanel />}
                  </aside>
                  <Preview />
                  <aside className="panel right">
                    <CharacterRail />
                  </aside>
                </>
              )}
            </div>
          )}
        </div>
      </div>
      {studio.view === "preview" && <Timeline />}
      <KeyHandler />
      <PinSync />
      <div className="toasts" aria-live="polite">
        {studio.toasts.map((toast) => (
          <div className="toast" key={toast.id}>
            {toast.text}
          </div>
        ))}
      </div>
      <CharacterModal />
    </div>
  );
}
