import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const model = path.resolve(
  root,
  ".voice/536b0662742c02347bc0e980a01041f333bce120",
);
const python = path.resolve(
  root,
  process.platform === "win32"
    ? ".venv/Scripts/python.exe"
    : ".venv/bin/python",
);
export const localVoiceReady = () =>
  existsSync(python) && existsSync(path.join(model, "model.bin"));
export class VoiceError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
let active = false;
export async function localTranscription(audio: Buffer, language?: "hi" | "en"): Promise<string> {
  if (!localVoiceReady())
    throw new VoiceError(
      503,
      "Local speech recognition needs setup. Run npm run voice:setup on the server, then retry this recording.",
    );
  if (active)
    throw new VoiceError(
      429,
      "Another recording is being transcribed. Retry in a moment.",
    );
  active = true;
  try {
    return await new Promise<string>((resolve, reject) => {
      const child = spawn(
        python,
        [path.resolve(root, "backend/transcribe_local.py"), model, language ?? "auto"],
        {
          stdio: ["pipe", "pipe", "ignore"],
          timeout: 120000,
          killSignal: "SIGKILL",
        },
      );
      let output = "";
      child.stdout.setEncoding("utf8").on("data", (chunk) => {
        output += chunk;
      });
      child.once("error", () =>
        reject(
          new VoiceError(
            503,
            "Local speech recognition could not start. Run npm run voice:setup and retry.",
          ),
        ),
      );
      child.stdin.on("error", () => {}); // Early exits are reported through the close event.
      child.once("close", (code, signal) => {
        if (code === 3)
          return reject(
            new VoiceError(422, "Record an entry shorter than two minutes."),
          );
        if (code !== 0)
          return reject(
            new VoiceError(
              422,
              signal
                ? "Transcription timed out. Try a shorter recording."
                : "Could not read this recording. Record again or type the statement.",
            ),
          );
        try {
          const result = JSON.parse(output);
          if (typeof result.text !== "string" || !result.text.trim())
            throw Error();
          resolve(result.text.trim());
        } catch {
          reject(
            new VoiceError(
              422,
              "No speech was detected. Check your microphone and record again.",
            ),
          );
        }
      });
      child.stdin.end(audio);
    });
  } finally {
    active = false;
  }
}
