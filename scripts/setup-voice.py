"""Install the optional CPU-only voice engine under the project directory."""
import os
from pathlib import Path
import subprocess
import sys
from urllib.request import urlopen
import shutil
import venv

root = Path(__file__).resolve().parents[1]
env = root / ".venv"
python = env / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
if not python.exists():
    venv.create(env, with_pip=True)
subprocess.run([str(python), "-m", "pip", "install", "faster-whisper==1.2.1", "av==15.1.0"], check=True)

revision = "536b0662742c02347bc0e980a01041f333bce120"
directory = root / ".voice" / revision
directory.mkdir(parents=True, exist_ok=True)
for name in ("config.json", "tokenizer.json", "vocabulary.txt", "model.bin"):
    output = directory / name
    if output.exists():
        continue
    print(f"Downloading {name}...", flush=True)
    part = output.with_suffix(".part")
    url = f"https://huggingface.co/Systran/faster-whisper-small/resolve/{revision}/{name}"
    with urlopen(url, timeout=120) as source, part.open("wb") as dest:
        shutil.copyfileobj(source, dest)
    part.replace(output)
print("Local voice recognition is ready.")
