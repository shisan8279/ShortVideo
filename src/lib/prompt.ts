import type { Character, Project, Scene, Shot } from "../types";

export const FRAGMENTS: { id: string; label: string; zh: string; en: string }[] = [
  {
    id: "anamorphic",
    label: "电影感",
    zh: "变形宽银幕，浅景深，边缘光柔和。",
    en: "Anamorphic widescreen, shallow depth of field, gentle edge light.",
  },
  {
    id: "lock",
    label: "人物锁定",
    zh: "人物五官、发型、服装与角色设定严格一致，不要换脸，不要改服装。",
    en: "Lock face, hair, and wardrobe to the character sheet. Do not redesign the person.",
  },
  {
    id: "frames",
    label: "首尾帧",
    zh: "从首帧构图出发，动作自然发展到尾帧，中间不跳轴。",
    en: "Begin on the first frame and move naturally to the last frame. Do not cross the line.",
  },
  {
    id: "camera",
    label: "运镜稳定",
    zh: "运镜稳定，无突然变焦，无多余摇晃。",
    en: "Stable camera move, no sudden zoom, no extra shake.",
  },
];

export function linkedCharacters(project: Project, shot: Shot) {
  const ids = new Set(shot.characterIds);
  return project.characters.filter((character) => ids.has(character.id));
}

export function consistencyBlock(characters: Character[], lang: "zh" | "en") {
  if (!characters.length) {
    return lang === "zh" ? "本镜没有绑定人物。" : "No characters are locked to this shot.";
  }
  return characters
    .map((character) =>
      lang === "zh"
        ? `${character.name}（${character.role || character.tag}）：${character.appearance || "外形未写"}。服装：${character.outfit || "服装未写"}。${character.promptZh}`.trim()
        : `${character.name} (${character.role || character.tag}): ${character.appearanceEn || character.appearance || "appearance unset"}. Wardrobe: ${character.outfitEn || character.outfit || "wardrobe unset"}. ${character.promptEn}`.trim(),
    )
    .join("\n");
}

export function assemblePrompt(project: Project, shot: Shot, lang: "zh" | "en") {
  const scene = project.scenes.find((item) => item.id === shot.sceneId);
  const characters = linkedCharacters(project, shot);
  const hasFirst = shot.frames.some((frame) => frame.kind === "first");
  const hasLast = shot.frames.some((frame) => frame.kind === "last");
  const refs = shot.frames.filter((frame) => frame.kind === "reference");
  if (lang === "zh") {
    return [
      scene ? `${scene.heading} - ${scene.timeOfDay}` : "",
      `镜头：${shot.camera}`,
      shot.description ? `画面：${shot.description}` : "",
      `人物锁定：\n${consistencyBlock(characters, "zh")}`,
      hasFirst ? "匹配首帧的构图和人物位置。" : "",
      hasLast ? "动作在尾帧落到指定画面。" : "",
      refs.length ? `参考图：${refs.map((frame) => frame.label).join("、")}。` : "",
      `风格：${project.styleZh}`,
    ]
      .filter(Boolean)
      .join("\n");
  }
  return [
    scene ? `${scene.heading} - ${scene.timeOfDay}` : "",
    `Camera: ${shot.cameraEn || shot.camera}`,
    shot.descriptionEn || shot.description ? `Visual: ${shot.descriptionEn || shot.description}` : "",
    `Character lock:\n${consistencyBlock(characters, "en")}`,
    hasFirst ? "Match the first-frame composition and character placement." : "",
    hasLast ? "Land the action on the last frame." : "",
    refs.length ? `Reference images: ${refs.map((frame) => frame.label).join(", ")}.` : "",
    `Style: ${project.styleEn}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function sceneSuggestions(scene: Scene) {
  const chips: { id: string; title: string; text: string }[] = [];
  const action = scene.action.trim();
  if (action) {
    chips.push({
      id: "open",
      title: "开场镜头",
      text: `缓慢推进，先建立「${scene.heading}」的空间。${action.slice(0, 90)}`,
    });
  }
  const line = scene.dialogue.find((item) => item.line.trim());
  if (line) {
    chips.push({
      id: "line",
      title: "台词特写",
      text: `切到 ${line.speaker || "说话人"} 的面部特写，说：「${line.line.trim()}」`,
    });
  }
  chips.push({
    id: "reaction",
    title: "反应镜头",
    text: "听完对白后的反应镜头，保留人物表情，环境光和服装延续上一镜。",
  });
  return chips.slice(0, 3);
}

export function unboundNames(text: string, characters: Character[], linkedIds: string[]) {
  const linked = new Set(linkedIds);
  return characters.filter((character) => character.name && !linked.has(character.id) && text.includes(character.name));
}

export function shotsMentioning(project: Project, characterId: string) {
  return orderedMention(project).filter((shot) => shot.characterIds.includes(characterId));
}

function orderedMention(project: Project) {
  return [...project.shots].sort((a, b) => a.order - b.order);
}
