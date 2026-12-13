"""Thay 2 câu dẫn đầu Part 1 (`Number X.` + `Look at the picture marked number X in your test book.`)
bằng giọng chậm chuẩn ETS (`en-US-ChristopherNeural`, rate=-18%, pitch=-4Hz) cho toàn bộ 180 file Part 1.
"""
import asyncio
from concurrent.futures import ThreadPoolExecutor, as_completed
import os
import re
import subprocess
import sys
import tempfile
import edge_tts

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tighten_audio_pauses import LISTENING_DIR, TESTS_DIR, detect_speech_segments, probe_duration

VOICE = "en-US-ChristopherNeural"
RATE = "-18%"
PITCH = "-4Hz"
P1_RE = re.compile(r"^p1-q00([1-6])\.mp3$", re.I)


async def build_intro_clips(tmp_dir):
    clips = {}
    for q in range(1, 7):
        pair = []
        for tag, text in (
            ("num", f"Number {q}."),
            ("look", f"Look at the picture marked number {q} in your test book."),
        ):
            raw = os.path.join(tmp_dir, f"{tag}_{q}.raw.mp3")
            out = os.path.join(tmp_dir, f"{tag}_{q}.mp3")
            await edge_tts.Communicate(text, voice=VOICE, rate=RATE, pitch=PITCH).save(raw)
            subprocess.run(
                [
                    "ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", raw,
                    "-af", "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-40dB,areverse,"
                           "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-40dB,areverse",
                    "-ar", "24000", "-ac", "1", "-c:a", "libmp3lame", "-q:a", "5", out,
                ],
                check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
            os.remove(raw)
            pair.append(out)
        clips[q] = tuple(pair)
    print(
        f"Intro clips Q1 durations: num={probe_duration(clips[1][0]):.2f}s, "
        f"look={probe_duration(clips[1][1]):.2f}s",
        flush=True,
    )
    return clips


def collect_part1_files():
    targets = []
    for base in (TESTS_DIR, LISTENING_DIR):
        if not os.path.isdir(base):
            continue
        for root, _, files in os.walk(base):
            for fname in sorted(files):
                m = P1_RE.match(fname)
                if m:
                    targets.append((int(m.group(1)), os.path.join(root, fname)))
    return targets


def patch_file(qnum, path, num_clip, look_clip):
    total_dur, raw_segs = detect_speech_segments(path)
    if len(raw_segs) < 3:
        raise RuntimeError(f"Expected >= 3 speech segments in {path}, got {len(raw_segs)}")

    tail_start = max(0.0, raw_segs[2][0] - 0.03)
    tail_end = total_dur
    fc = (
        "anullsrc=r=24000:cl=mono:d=0.15[lead];"
        "[0:a]aresample=24000,aformat=sample_fmts=fltp:channel_layouts=mono[num];"
        "anullsrc=r=24000:cl=mono:d=0.60[p1];"
        "[1:a]aresample=24000,aformat=sample_fmts=fltp:channel_layouts=mono[look];"
        "anullsrc=r=24000:cl=mono:d=1.37[p2];"
        f"[2:a]atrim=start={tail_start:.3f}:end={tail_end:.3f},asetpts=PTS-STARTPTS,"
        "aresample=24000,aformat=sample_fmts=fltp:channel_layouts=mono[tail];"
        "[lead][num][p1][look][p2][tail]concat=n=6:v=0:a=1[out]"
    )
    tmp_path = path + ".intro.tmp.mp3"
    try:
        subprocess.run(
            [
                "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                "-i", num_clip, "-i", look_clip, "-i", path,
                "-filter_complex", fc, "-map", "[out]",
                "-ar", "24000", "-ac", "1", "-c:a", "libmp3lame", "-q:a", "5", tmp_path,
            ],
            check=True, capture_output=True, text=True,
        )
        if not os.path.exists(tmp_path) or os.path.getsize(tmp_path) < 1000:
            raise RuntimeError("Output MP3 too small or missing")
        os.replace(tmp_path, path)
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


def main():
    files = collect_part1_files()
    print(f"Found {len(files)} Part 1 MP3 files.", flush=True)
    with tempfile.TemporaryDirectory() as tmp_dir:
        clips = asyncio.run(build_intro_clips(tmp_dir))
        updated, errors = 0, 0
        with ThreadPoolExecutor(max_workers=8) as pool:
            futs = {
                pool.submit(patch_file, qnum, path, clips[qnum][0], clips[qnum][1]): path
                for qnum, path in files
            }
            for idx, fut in enumerate(as_completed(futs), 1):
                p = futs[fut]
                try:
                    fut.result()
                    updated += 1
                except Exception as exc:
                    errors += 1
                    print(f"ERR {p}: {exc}", file=sys.stderr, flush=True)
                if idx % 60 == 0 or idx == len(files):
                    print(f"Progress {idx}/{len(files)} -> updated={updated}, error={errors}", flush=True)
        if errors > 0:
            sys.exit(1)


if __name__ == "__main__":
    main()
