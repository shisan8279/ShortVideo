import { describe, expect, it } from "vitest";
import { assemblePrompt } from "./lib/prompt";
import { editListMarkdown, normalizeProject, progressScore, statusMeta } from "./model";
import { sampleProject } from "./seed";
import { reducer, type StudioState } from "./store";

describe("short video desk", () => {
  it("locks character appearance into both prompts", () => {
    const project = sampleProject();
    const shot = project.shots.find((item) => item.id === "sh-zara");
    expect(shot).toBeTruthy();
    const zh = assemblePrompt(project, shot!, "zh");
    const en = assemblePrompt(project, shot!, "en");
    expect(zh).toContain("左眉有一道浅疤");
    expect(zh).toContain("右肩一条洋红识别带");
    expect(en).toContain("faint scar");
    expect(en).toContain("magenta identification stripe");
    expect(zh).toContain("首帧");
  });

  it("exports the cut with in and out points", () => {
    const project = sampleProject();
    const markdown = editListMarkdown(project);
    expect(markdown).toContain("# 星门回响 · 剪辑清单");
    expect(markdown).toContain("S01_corridor.mp4");
    expect(markdown).toContain("S03_fleet.mp4");
    expect(markdown).not.toContain("S08_gate.mp4");
    expect(markdown).toContain(statusMeta("approved").label);
  });

  it("scores a mixed board below a finished one", () => {
    const project = sampleProject();
    expect(progressScore(project.shots)).toBeGreaterThan(20);
    expect(progressScore(project.shots)).toBeLessThan(100);
    expect(progressScore([])).toBe(0);
  });

  it("rejects a file that is not a story", () => {
    expect(normalizeProject({ hello: "no" })).toBeNull();
    expect(normalizeProject(null)).toBeNull();
  });

  it("drops unsafe image urls while keeping the frame note", () => {
    const project = normalizeProject({
      ...sampleProject(),
      shots: [
        {
          ...sampleProject().shots[0],
          frames: [{ id: "fr", kind: "reference", label: "外链", note: "保留备注", dataUrl: "javascript:alert(1)" }],
        },
      ],
    });
    expect(project?.shots[0].frames[0].dataUrl).toBe("");
    expect(project?.shots[0].frames[0].note).toBe("保留备注");
  });

  it("moves a shot forward on the timeline", () => {
    const project = sampleProject();
    const state: StudioState = {
      projects: [project],
      activeProjectId: project.id,
      pinnedShotId: project.shots[0].id,
      selectedSceneId: project.scenes[0].id,
      selectedCharacterId: null,
      characterEditorId: null,
      inspectFrameId: null,
      mode: "board",
      view: "preview",
      toasts: [],
    };
    const next = reducer(state, { type: "move-shot", id: "sh-corridor", dir: 1 });
    const titles = next.projects[0].shots
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((shot) => shot.code);
    expect(titles[0]).toBe("S02");
    expect(titles[1]).toBe("S01");
  });
});
