#!/usr/bin/env python3
"""Build videos/day-01-wukong.mp4 from six Seedream stills.

The Agent Plan video models named in the task were rejected, so this script
generates one base portrait and five image-to-image frames that keep that
face, then crossfades them into a 35s 1080x1920 H.264/AAC preview with two
synthesized metal hits. The API key is read from the environment and is never
printed. Signed media URLs are reduced to their host.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FRAMES = ROOT / "render" / "frames"
OUT = ROOT / "videos" / "day-01-wukong.mp4"
IMAGE_URL = "https://ark.cn-beijing.volces.com/api/plan/v3/images/generations"
MODEL = "doubao-seedream-5.0-pro"
SIZE = "1080x1920"

# Six holds of 7.0s with five 1.4s crossfades: 6*7 - 5*1.4 = 35.0s.
HOLD = 7.0
XFADE = 1.4
FPS = 30
WIDTH = 1080
HEIGHT = 1920

FACE = (
    "只有一个原创年轻东亚男性，虚构普通人，约二十二三岁，短黑发，瘦削，"
    "不是任何名人，不是周星驰，不是明星脸。保持同一个人。画面禁止任何文字、"
    "字幕、标题、logo、水印、招牌可读字。"
)

PROMPTS = [
    (
        FACE
        + "竖屏全身。他驼背站在狭窄黑暗的小巷中央，穿一件皱巴巴的灰色衬衫，"
        "双眼灰暗无神，两根手指间捏着一根细细的一次性木筷子。写实电影光，"
        "潮湿砖墙，没有其他人。"
    ),
    (
        "编辑这张照片，不要换人，五官、发型、年龄保持完全一致。"
        + FACE
        + "他开始把驼着的背挺直，手中的细木筷正在变长变粗并泛出金色，"
        "棍子已经长过他的头顶，但仍未超出画面。狭窄黑暗小巷，没有其他人。"
    ),
    (
        "编辑这张照片，不要换人，五官保持完全一致。"
        + FACE
        + "他站直。手中的棍子已经变成比他躯干更粗的金色金箍棒，向上冲出画面顶端，"
        "向下冲出画面底端。灰色衬衫还在。狭窄小巷几乎被这根巨棒填满。没有其他人。"
    ),
    (
        "编辑这张照片，不要换人，五官保持完全一致。"
        + FACE
        + "灰色衬衫完全消失，不要再出现衬衫。他全身穿银色锁子甲。"
        "头上只有一顶凤凰翅膀形状的金色王冠。脚下升起白色云雾。"
        "他只握着一根金色金箍棒，禁止画成两根柱子或建筑。"
        "这根金箍棒比他的躯干更粗，向上冲出画面顶端，向下冲出画面底端，把狭窄小巷塞满。"
        "眼睛仍然灰暗无神，不要发光。没有其他人。"
    ),
    (
        "编辑这张照片，脸还是同一个人，服装要换成铠甲。"
        + FACE
        + "灰色衬衫完全消失。他全身是银色锁子甲，头戴凤凰翅膀金色王冠，脚下有云。"
        "他猛地睁开眼睛：虹膜金黄，眼眶赤红，火眼金睛。一道金色闪光充满整条小巷。"
        "身侧只有一根比躯干更粗的金色金箍棒，像巨柱立着，冲出画面顶部和底部。"
        "不要两根柱子，不要衬衫，没有其他人。"
    ),
    (
        "编辑这张照片，脸还是同一个人。这是变身完成后的定格。"
        + FACE
        + "灰色衬衫完全消失。全身银色锁子甲，凤凰翅膀金色王冠，脚下云雾。"
        "金色虹膜，红色眼眶。只有一根比他躯干更粗的金色金箍棒像巨柱立在身侧，"
        "冲出画面顶部和底部，小巷因此更窄。金光余韵，不要文字，没有其他人。"
    ),
]


def key_from_env() -> tuple[str, str]:
    for name in ("ARK_AGENT_PLAN_API_KEY", "AGENT_API_KEY", "ARK_API_KEY"):
        value = os.environ.get(name)
        if value:
            return name, value
    sys.exit("no api key in environment")


def host_of(url: str) -> str:
    try:
        return urllib.parse.urlparse(url).netloc or "unknown-host"
    except Exception:
        return "unknown-host"


def sanitize(text: str, secret: str) -> str:
    text = text.replace(secret, "[REDACTED]")
    out: list[str] = []
    i = 0
    while i < len(text):
        if text.startswith("http://", i) or text.startswith("https://", i):
            j = i
            while j < len(text) and text[j] not in " \n\t\"'<>)":
                j += 1
            out.append(f"<url host={host_of(text[i:j])}>")
            i = j
        else:
            out.append(text[i])
            i += 1
    return "".join(out)


def post_json(secret: str, payload: dict, timeout: int = 180) -> tuple[int, dict]:
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        IMAGE_URL,
        data=data,
        headers={
            "Authorization": f"Bearer {secret}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = resp.read().decode("utf-8", errors="replace")
            status = resp.status
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")
        status = exc.code
    try:
        parsed = json.loads(body)
    except json.JSONDecodeError:
        parsed = {"raw": body[:800]}
    return status, parsed


def image_url_from(parsed: dict) -> str | None:
    data = parsed.get("data")
    if isinstance(data, list) and data and isinstance(data[0], dict):
        url = data[0].get("url")
        if isinstance(url, str) and url.startswith("http"):
            return url
    return None


def download(url: str, dest: Path) -> str:
    req = urllib.request.Request(url, method="GET")
    with urllib.request.urlopen(req, timeout=180) as resp:
        dest.write_bytes(resp.read())
        return host_of(resp.geturl())


def generate_frames(secret: str) -> None:
    FRAMES.mkdir(parents=True, exist_ok=True)
    ready = [
        FRAMES / f"frame-{i:02d}.jpg"
        for i in range(1, 7)
        if (FRAMES / f"frame-{i:02d}.jpg").exists()
        and (FRAMES / f"frame-{i:02d}.jpg").stat().st_size > 10000
    ]
    if len(ready) == 6:
        print("ALL_FRAMES_CACHED")
        return
    # Signed URL stays outside the repo and is never printed.
    url_cache = Path("/tmp/wukong-base.url")
    base_url = url_cache.read_text(encoding="utf-8").strip() if url_cache.exists() else ""
    if base_url and not base_url.startswith("http"):
        base_url = ""
    for index, prompt in enumerate(PROMPTS, start=1):
        dest = FRAMES / f"frame-{index:02d}.jpg"
        if dest.exists() and dest.stat().st_size > 10000:
            need_base = index == 1 and not base_url and any(
                not (FRAMES / f"frame-{i:02d}.jpg").exists()
                or (FRAMES / f"frame-{i:02d}.jpg").stat().st_size <= 10000
                for i in range(2, 7)
            )
            if not need_base:
                print(f"FRAME {index} cached bytes={dest.stat().st_size}")
                continue
            print("FRAME 1 cached but base url missing; regenerating")
        payload: dict = {
            "model": MODEL,
            "prompt": prompt,
            "size": SIZE,
            "watermark": False,
            "response_format": "url",
            "output_format": "jpeg",
        }
        if index > 1:
            if not base_url:
                raise SystemExit("missing base portrait url for image-to-image")
            payload["image"] = base_url
        status, parsed = post_json(secret, payload)
        url = image_url_from(parsed)
        size = None
        data = parsed.get("data")
        if isinstance(data, list) and data and isinstance(data[0], dict):
            size = data[0].get("size")
        err = parsed.get("error")
        print(
            f"IMAGE {index} http={status} size={size} "
            f"host={host_of(url) if url else '-'} "
            f"error={sanitize(json.dumps(err, ensure_ascii=False), secret)[:400]}"
        )
        if not url:
            print(sanitize(json.dumps(parsed, ensure_ascii=False)[:1500], secret))
            raise SystemExit(f"image {index} failed")
        if index == 1:
            base_url = url
            url_cache.write_text(url, encoding="utf-8")
            url_cache.chmod(0o600)
        host = download(url, dest)
        print(f"SAVED frame={index} bytes={dest.stat().st_size} download_host={host}")


def hit_source(partials: str) -> str:
    return (
        "aevalsrc="
        f"'{partials}'"
        ":s=48000:d=0.5,aformat=sample_fmts=fltp:channel_layouts=stereo"
    )


def render_video() -> None:
    frames = [FRAMES / f"frame-{i:02d}.jpg" for i in range(1, 7)]
    missing = [str(p) for p in frames if not p.exists()]
    if missing:
        raise SystemExit("missing frames: " + ", ".join(missing))
    OUT.parent.mkdir(parents=True, exist_ok=True)

    # Inharmonic decaying partials. No sampled or copyrighted music.
    grow = hit_source(
        "0.50*sin(2*PI*196*t)*exp(-6*t)"
        "+0.34*sin(2*PI*523*t)*exp(-8*t)"
        "+0.20*sin(2*PI*990*t)*exp(-10*t)"
        "+0.10*sin(2*PI*1780*t)*exp(-13*t)"
    )
    eyes = hit_source(
        "0.55*sin(2*PI*247*t)*exp(-5*t)"
        "+0.32*sin(2*PI*740*t)*exp(-8*t)"
        "+0.22*sin(2*PI*1480*t)*exp(-11*t)"
        "+0.12*sin(2*PI*2210*t)*exp(-14*t)"
    )

    filters: list[str] = []
    for i in range(6):
        filters.append(
            f"[{i}:v]scale={WIDTH}:{HEIGHT}:force_original_aspect_ratio=increase,"
            f"crop={WIDTH}:{HEIGHT},setsar=1,fps={FPS},format=yuv420p,"
            f"setpts=PTS-STARTPTS[v{i}]"
        )
    prev = "v0"
    step = HOLD - XFADE
    for i in range(1, 6):
        offset = step * i
        out = f"x{i}" if i < 5 else "vcat"
        filters.append(
            f"[{prev}][v{i}]xfade=transition=fade:duration={XFADE}:offset={offset:.3f}[{out}]"
        )
        prev = out
    # Stick grows as frame 2 appears (first crossfade at HOLD-XFADE).
    # Eyes open as frame 5 appears (fourth crossfade).
    grow_ms = int(round((HOLD - XFADE) * 1000))
    eyes_ms = int(round((HOLD - XFADE) * 4 * 1000))
    filters.append(
        f"[6:a]adelay={grow_ms}|{grow_ms},volume=1.5[h1];"
        f"[7:a]adelay={eyes_ms}|{eyes_ms},volume=1.6[h2];"
        f"[8:a][h1][h2]amix=inputs=3:duration=first:dropout_transition=0:normalize=0[a]"
    )
    cmd = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
    ]
    for frame in frames:
        cmd += ["-framerate", str(FPS), "-loop", "1", "-t", str(HOLD), "-i", str(frame)]
    cmd += [
        "-f",
        "lavfi",
        "-i",
        grow,
        "-f",
        "lavfi",
        "-i",
        eyes,
        "-f",
        "lavfi",
        "-i",
        "anullsrc=r=48000:cl=stereo:d=35",
        "-filter_complex",
        ";".join(filters),
        "-map",
        "[vcat]",
        "-map",
        "[a]",
        "-t",
        "35",
        "-r",
        str(FPS),
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-profile:v",
        "high",
        "-crf",
        "18",
        "-preset",
        "medium",
        "-c:a",
        "aac",
        "-b:a",
        "160k",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-movflags",
        "+faststart",
        str(OUT),
    ]
    print(f"METAL grow_ms={grow_ms} eyes_ms={eyes_ms}")
    subprocess.run(cmd, check=True)
    print(f"VIDEO {OUT}")


def main() -> None:
    name, secret = key_from_env()
    print(f"KEY_NAME={name} KEY_LEN={len(secret)}")
    generate_frames(secret)
    render_video()


if __name__ == "__main__":
    main()
