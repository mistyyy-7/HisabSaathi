"""Transcribe one recording. Input and output stay in pipes, never on disk."""
import io
import json
import os
from pathlib import Path
import sys
from faster_whisper import WhisperModel
from faster_whisper.audio import decode_audio

model_path = Path(sys.argv[1])
audio = decode_audio(io.BytesIO(sys.stdin.buffer.read()), sampling_rate=16000)
if len(audio) > 16000 * 120:
    sys.exit(3)
model = WhisperModel(str(model_path), device="cpu", compute_type="int8",
                     cpu_threads=min(4, os.cpu_count() or 1), local_files_only=True)
language = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != "auto" else None
segments, _ = model.transcribe(audio, language=language, task="transcribe", beam_size=5,
                               vad_filter=True, condition_on_previous_text=False)
text = " ".join(segment.text.strip() for segment in segments).strip()
print(json.dumps({"text": text}))
