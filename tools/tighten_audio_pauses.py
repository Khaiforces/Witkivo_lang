"""Chỉnh chuẩn khoảng nghỉ (silence) trực tiếp trên các file MP3 TOEIC có sẵn bằng FFmpeg.

Mặc định giữ nguyên câu lẻ `-(a|b|c|d|q).mp3`, chỉ xử lý các file ghép hoàn chỉnh
trong `en/toeic/assets/audio/tests/` và `en/toeic/listening/audio/`.

Chạy thử 1 file: python tools/tighten_audio_pauses.py --only en/toeic/assets/audio/tests/test-01/p1-q001.mp3
Chạy toàn bộ : python tools/tighten_audio_pauses.py
"""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TESTS_DIR = os.path.join(ROOT, "en", "toeic", "assets", "audio", "tests")
LISTENING_DIR = os.path.join(ROOT, "en", "toeic", "listening", "audio")

SILENCE_NOISE = "-35dB"
MIN_SILENCE_DETECT = 0.22
PAD_SEC = 0.03
LEAD_SEC = 0.15
TRAIL_SEC = 0.40

P1_EXACT_PAUSES = [0.60, 1.40, 0.60, 0.78, 0.60, 0.78, 0.60, 0.78, 0.60]
P2_EXACT_PAUSES = [0.60, 0.90, 0.60, 0.75, 0.60, 0.75, 0.60]

SIL_START_RE = re.compile(r"silence_start:\s*([0-9.]+)")
SIL_END_RE = re.compile(r"silence_end:\s*([0-9.]+)")


def probe_duration(path):
    res = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", path],
        check=True, capture_output=True, text=True
    )
    return float(res.stdout.strip())


def detect_speech_segments(path):
    total_dur = probe_duration(path)
    res = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", path,
         "-af", f"silencedetect=noise={SILENCE_NOISE}:d={MIN_SILENCE_DETECT}",
         "-f", "null", "-"],
        check=True, capture_output=True, text=True
    )
    silences = []
    cur_start = None
    for line in res.stderr.splitlines():
        ms = SIL_START_RE.search(line)
        if ms:
            cur_start = float(ms.group(1))
            continue
        me = SIL_END_RE.search(line)
        if me and cur_start is not None:
            silences.append((cur_start, float(me.group(1))))
            cur_start = None
    if cur_start is not None:
        silences.append((cur_start, total_dur))

    raw_segs = []
    pos = 0.0
    for s_start, s_end in silences:
        if s_start > pos + 0.04:
            raw_segs.append((pos, s_start))
        pos = max(pos, s_end)
    if total_dur > pos + 0.04:
        raw_segs.append((pos, total_dur))

    return total_dur, raw_segs


def compute_target_gaps(basename, raw_segs):
    n = len(raw_segs)
    if n <= 1:
        return []
    name = basename.lower()
    raw_gaps = [raw_segs[i + 1][0] - raw_segs[i][1] for i in range(n - 1)]

    if name.startswith("p1-") and n == 10:
        return list(P1_EXACT_PAUSES)
    if name.startswith("p2-") and n == 8:
        return list(P2_EXACT_PAUSES)

    gaps = []
    long_idx = 0
    for i, g in enumerate(raw_gaps):
        if g < 1.05:
            gaps.append(round(g, 3))
            continue
        prev_dur = raw_segs[i][1] - raw_segs[i][0]
        if name.startswith("p1-"):
            if long_idx == 0 and prev_dur < 1.1:
                gaps.append(0.60)
            elif long_idx == 1 and prev_dur >= 1.2:
                gaps.append(1.40)
            elif prev_dur < 0.75:
                gaps.append(0.60)
            else:
                gaps.append(0.78)
        elif name.startswith("p2-"):
            if long_idx == 0 and prev_dur < 1.1:
                gaps.append(0.60)
            elif long_idx == 1 and prev_dur >= 0.75:
                gaps.append(0.90)
            elif prev_dur < 0.75:
                gaps.append(0.60)
            else:
                gaps.append(0.75)
        else:
            gaps.append(0.75)
        long_idx += 1
    return gaps


def process_file(path, force=False):
    basename = os.path.basename(path)
    total_dur, raw_segs = detect_speech_segments(path)
    if not raw_segs:
        return "skipped"

    target_gaps = compute_target_gaps(basename, raw_segs)
    lead_orig = raw_segs[0][0]
    trail_orig = max(0.0, total_dur - raw_segs[-1][1])
    raw_gaps = [raw_segs[i + 1][0] - raw_segs[i][1] for i in range(len(raw_segs) - 1)]

    if not force:
        gaps_already_ok = all(g <= tg + 0.12 for g, tg in zip(raw_gaps, target_gaps))
        if gaps_already_ok and lead_orig <= 0.30 and trail_orig <= 0.60:
            return "skipped"

    n = len(raw_segs)
    filter_parts = [f"[0:a]asplit={n}" + "".join(f"[in{i}]" for i in range(n))]
    concat_inputs = []

    if LEAD_SEC > 0:
        filter_parts.append(f"anullsrc=r=24000:cl=mono:d={LEAD_SEC:.3f}[lead]")
        concat_inputs.append("[lead]")

    for i, (s, e) in enumerate(raw_segs):
        ps = max(0.0, s - PAD_SEC)
        pe = min(total_dur, e + PAD_SEC)
        filter_parts.append(
            f"[in{i}]atrim=start={ps:.3f}:end={pe:.3f},asetpts=PTS-STARTPTS,"
            f"aresample=24000,aformat=sample_fmts=fltp:channel_layouts=mono[seg{i}]"
        )
        concat_inputs.append(f"[seg{i}]")
        if i < n - 1 and target_gaps[i] > 0:
            gap_d = max(0.02, target_gaps[i] - 2 * PAD_SEC)
            filter_parts.append(f"anullsrc=r=24000:cl=mono:d={gap_d:.3f}[gap{i}]")
            concat_inputs.append(f"[gap{i}]")

    if TRAIL_SEC > 0:
        filter_parts.append(f"anullsrc=r=24000:cl=mono:d={TRAIL_SEC:.3f}[trail]")
        concat_inputs.append("[trail]")

    filter_complex = ";".join(filter_parts) + ";" + "".join(concat_inputs) + f"concat=n={len(concat_inputs)}:v=0:a=1[out]"
    tmp_path = path + ".tmp.mp3"
    try:
        subprocess.run(
            ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
             "-i", path, "-filter_complex", filter_complex, "-map", "[out]",
             "-ar", "24000", "-ac", "1", "-c:a", "libmp3lame", "-q:a", "5", tmp_path],
            check=True, capture_output=True, text=True
        )
        if not os.path.exists(tmp_path) or os.path.getsize(tmp_path) < 1000:
            raise RuntimeError("Output MP3 too small or missing")
        os.replace(tmp_path, path)
        return "updated"
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


def collect_target_files():
    targets = []
    for base in (TESTS_DIR, LISTENING_DIR):
        if not os.path.isdir(base):
            continue
        for root, _, files in os.walk(base):
            for fname in sorted(files):
                if not fname.endswith(".mp3"):
                    continue
                if re.search(r"-(a|b|c|d|q)\.mp3$", fname, re.I):
                    continue
                targets.append(os.path.join(root, fname))
    return targets


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", nargs="+", help="Chạy trên các file chỉ định")
    parser.add_argument("--workers", type=int, default=8)
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()

    files = [os.path.abspath(p) for p in args.only] if args.only else collect_target_files()
    print(f"Found {len(files)} target MP3 files.", flush=True)

    counts = {"updated": 0, "skipped": 0, "error": 0}
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        futs = {pool.submit(process_file, p, args.force): p for p in files}
        for idx, fut in enumerate(as_completed(futs), 1):
            p = futs[fut]
            try:
                status = fut.result()
                counts[status] += 1
            except Exception as exc:
                counts["error"] += 1
                print(f"ERR {p}: {exc}", file=sys.stderr, flush=True)
            if idx % 200 == 0 or idx == len(files):
                print(f"Progress {idx}/{len(files)} -> {counts}", flush=True)

    if counts["error"] > 0:
        sys.exit(1)


if __name__ == "__main__":
    main()
