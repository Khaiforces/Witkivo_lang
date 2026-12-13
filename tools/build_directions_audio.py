"""Sinh 5 file MP3 giọng đọc Directions chuẩn phòng thi TOEIC bằng Edge TTS + FFmpeg."""
import asyncio
import os
import subprocess
import tempfile
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "en", "toeic", "assets", "audio", "directions")
VOICE = "en-US-ChristopherNeural"
RATE = "-8%"
PITCH = "-4Hz"

SCRIPTS = {
    "listening-intro.mp3": [
        ("Listening test.", 0.9),
        ("In the listening test, you will be asked to demonstrate how well you understand spoken English.", 0.7),
        ("The entire listening test will last approximately forty-five minutes.", 0.7),
        ("There are four parts, and directions are given for each part.", 0.7),
        ("You must mark your answers on the separate answer sheet.", 0.7),
        ("Do not write your answers in your test book.", 0.9),
    ],
    "part1.mp3": [
        ("Part 1.", 0.7),
        ("Directions.", 0.9),
        ("For each question in this part, you will hear four statements about a picture in your test book.", 0.65),
        ("When you hear the statements, you must select the one statement that best describes what you see in the picture.", 0.65),
        ("Then find the number of the question on your answer sheet and mark your answer.", 0.65),
        ("The statements will not be printed in your test book and will be spoken only one time.", 0.9),
    ],
    "part2.mp3": [
        ("Part 2.", 0.7),
        ("Directions.", 0.9),
        ("You will hear a question or statement and three responses spoken in English.", 0.65),
        ("They will not be printed in your test book and will be spoken only one time.", 0.65),
        ("Select the best response to the question or statement, and mark the letter A, B, or C on your answer sheet.", 0.9),
    ],
    "part3.mp3": [
        ("Part 3.", 0.7),
        ("Directions.", 0.9),
        ("You will hear some conversations between two or more people.", 0.65),
        ("You will be asked to answer three questions about what the speakers say in each conversation.", 0.65),
        ("Select the best response to each question and mark the letter A, B, C, or D on your answer sheet.", 0.65),
        ("The conversations will not be printed in your test book and will be spoken only one time.", 0.9),
    ],
    "part4.mp3": [
        ("Part 4.", 0.7),
        ("Directions.", 0.9),
        ("You will hear some talks given by a single speaker.", 0.65),
        ("You will be asked to answer three questions about what the speaker says in each talk.", 0.65),
        ("Select the best response to each question and mark the letter A, B, C, or D on your answer sheet.", 0.65),
        ("The talks will not be printed in your test book and will be spoken only one time.", 0.9),
    ],
}


async def synthesize_all():
    os.makedirs(OUT_DIR, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for filename, segments in SCRIPTS.items():
            cmd = ["ffmpeg", "-y"]
            filter_parts = []
            concat_labels = []
            input_idx = 0

            for idx, (text, pause_sec) in enumerate(segments):
                seg_path = os.path.join(tmp, f"{filename}.{idx}.mp3")
                await edge_tts.Communicate(text, voice=VOICE, rate=RATE, pitch=PITCH).save(seg_path)
                cmd.extend(["-i", seg_path])
                filter_parts.append(
                    f"[{input_idx}:a]silenceremove=start_periods=1:start_silence=0.05:start_threshold=-40dB,"
                    f"areverse,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-40dB,areverse,"
                    f"aresample=44100,aformat=sample_fmts=fltp:channel_layouts=mono[s{idx}]"
                )
                concat_labels.append(f"[s{idx}]")
                input_idx += 1

                if pause_sec > 0:
                    filter_parts.append(
                        f"anullsrc=r=44100:cl=mono:d={pause_sec:.2f}[p{idx}]"
                    )
                    concat_labels.append(f"[p{idx}]")

            filter_complex = ";".join(filter_parts) + ";" + "".join(concat_labels) + f"concat=n={len(concat_labels)}:v=0:a=1,loudnorm=I=-16:TP=-1.5:LRA=11[out]"
            out_path = os.path.join(OUT_DIR, filename)
            cmd.extend([
                "-filter_complex", filter_complex,
                "-map", "[out]",
                "-ar", "44100",
                "-ac", "1",
                "-c:a", "libmp3lame",
                "-b:a", "96k",
                out_path,
            ])
            subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            size_kb = os.path.getsize(out_path) / 1024
            print(f"OK: {filename} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    asyncio.run(synthesize_all())
