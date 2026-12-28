import { proposal } from "../../shared/proposal";
import { applyProposal, saveDraft, db, type Draft } from "./ledger";
export const dataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () =>
      reject(Error("Could not read the file. Choose it again."));
    reader.readAsDataURL(blob);
  });
async function request(route: string, body: unknown) {
  const res = await fetch("/api/" + route, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(route === "transcribe" ? 130000 : 70000),
  });
  if (!res.ok)
    throw Error(
      (await res.json().catch(() => ({}))).error ||
        "Processing failed. Retry or use manual entry.",
    );
  return res.json();
}
const jobs = new Map<string, Promise<Draft>>();
export function processDraft(d: Draft) {
  const running = jobs.get(d.id);
  if (running) return running;
  const job = run(d).finally(() => jobs.delete(d.id));
  jobs.set(d.id, job);
  return job;
}
async function run(d: Draft) {
  if (!navigator.onLine)
    throw Error("Saved on this phone · Waiting for internet.");
  let input: { text: string } | { mime: string; data: string };
  if (d.transcript.trim()) input = { text: d.transcript };
  else if (d.media) {
    const encoded = {
      mime: d.media.type.split(";")[0],
      data: (await dataUrl(d.media)).split(",")[1],
    };
    if (d.source === "voice") {
      const { text } = await request("transcribe", {
        ...encoded,
        language: d.speechLanguage,
      });
      d = await saveDraft({ ...d, transcript: text });
      input = { text };
    } else input = encoded;
  } else throw Error("Add a recording, photo or transcript first.");
  return saveDraft(
    applyProposal(d, proposal.parse(await request("extract", input))),
  );
}
export async function retryQueue(report: (s: string) => void) {
  for (const d of await db.drafts.where("state").equals("waiting").toArray()) {
    try {
      await processDraft(d);
    } catch (e) {
      report(e instanceof Error ? e.message : "Retry from Drafts.");
    }
  }
}
