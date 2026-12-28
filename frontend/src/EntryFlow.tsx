import { workspaceStorage as localStorage } from "./workspaceStorage";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Mic,
  Square,
  Upload,
  Camera,
  Volume2,
  Pencil,
  Bookmark,
  Trash2,
} from "lucide-react";
import {
  saleText,
  paymentText,
  billText,
  fixture,
} from "../../shared/proposal";
import {
  candidate,
  validateTimeline,
  db,
  applyProposal,
  saveDraft,
  post,
  balanceBefore,
  money,
  type Draft,
  type Customer,
  type Entry,
} from "./ledger";
import { liveQuery } from "dexie";
import { readableError } from "./messages";
import { processDraft } from "./processing";
export type Lang = (en: string, hi: string) => string;
type Props = {
  initial: Draft;
  stage: "capture" | "edit" | "review" | "clarify";
  customers: Customer[];
  entries: Entry[];
  close: () => void;
  notice: (s: string) => void;
  t: Lang;
};
export function EntryFlow({
  initial,
  stage,
  customers,
  entries,
  close,
  notice,
  t,
}: Props) {
  const [d, set] = useState(initial),
    [step, go] = useState(stage),
    [error, err] = useState(""),
    [busy, lock] = useState(false),
    [recording, rec] = useState(false),
    [url, setUrl] = useState(""),
    [speechMsg, speech] = useState("");
  const recorder = useRef<MediaRecorder | null>(null),
    alive = useRef(true),
    saved = useRef(initial),
    pending = useRef(false);
  useEffect(() => {
    if (step !== "capture" || !initial.id) return;
    const sub = liveQuery(() => db.drafts.get(initial.id)).subscribe(
      (current) => {
        if (
          !current ||
          pending.current ||
          current.version <= saved.current.version
        )
          return;
        saved.current = current;
        set(current);
        if (current.state === "ready") {
          go("clarify");
          err("");
        }
      },
    );
    return () => sub.unsubscribe();
  }, [initial.id, step]);
  const f = d.form,
    update = (key: keyof typeof f, value: string) => {
      const form = { ...f, [key]: value };
      if (key === "customerId" && !value) form.name = "";
      if (
        key === "total" &&
        form.type === "sale" &&
        d.extracted?.received === null &&
        d.extracted.due !== null &&
        value !== ""
      ) {
        const remaining =
          Math.round(Number(value) * 100) - Math.round(d.extracted.due * 100);
        if (remaining >= 0) form.received = String(remaining / 100);
      }
      set({ ...d, form });
      err("");
    };
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (recorder.current?.state === "recording") recorder.current.stop();
      recorder.current?.stream.getTracks().forEach((s) => s.stop());
      window.speechSynthesis?.cancel();
    };
  }, []);
  useEffect(() => {
    if (!d.media) {
      setUrl("");
      return;
    }
    const u = URL.createObjectURL(d.media);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [d.media]);
  async function task(fn: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    lock(true);
    err("");
    try {
      await fn();
    } catch (e) {
      err(readableError(e, t("en", "hi") === "hi"));
    } finally {
      pending.current = false;
      lock(false);
    }
  }
  async function persist(next: Draft) {
    set(next);
    const stored = await saveDraft({ ...next, version: saved.current.version });
    saved.current = stored;
    set(stored);
    return stored;
  }
  async function process(next: Draft) {
    const stored = await persist({ ...next, state: "waiting" });
    if (!navigator.onLine) {
      notice(
        t(
          "Saved on this phone · Waiting for internet.",
          "फ़ोन पर सहेजा · इंटरनेट का इंतज़ार।",
        ),
      );
      return;
    }
    try {
      const result = await processDraft(stored);
      saved.current = result;
      set(result);
      go("clarify");
    } catch (e) {
      const latest = await db.drafts.get(stored.id);
      if (latest) {
        set(latest);
        saved.current = latest;
      }
      throw e;
    }
  }
  async function start() {
    if (!window.isSecureContext)
      throw Error(
        t(
          "Open the app over HTTPS on your phone, or localhost on the server computer, to allow microphone access.",
          "माइक के लिए फ़ोन पर HTTPS या सर्वर कंप्यूटर पर localhost से ऐप खोलें।",
        ),
      );
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
      throw Error(
        t(
          "Microphone unavailable. Use HTTPS or enter the details manually.",
          "माइक उपलब्ध नहीं। मैन्युअल एंट्री करें।",
        ),
      );
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: { ideal: 1 },
          noiseSuppression: true,
          echoCancellation: true,
          autoGainControl: true,
        },
      });
    } catch {
      throw Error(
        t(
          "Microphone access was denied or unavailable. Allow it in browser settings or type your entry.",
          "माइक की अनुमति दें या एंट्री लिखें।",
        ),
      );
    }
    if (!alive.current) {
      stream.getTracks().forEach((tr) => tr.stop());
      return;
    }
    const chunks: Blob[] = [];
    let r: MediaRecorder;
    try {
      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ].find((type) => MediaRecorder.isTypeSupported(type));
      r = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    } catch {
      stream.getTracks().forEach((tr) => tr.stop());
      throw Error(
        t(
          "This browser cannot record audio. Try another browser or type the statement.",
          "यह ब्राउज़र आवाज़ रिकॉर्ड नहीं कर सकता। दूसरा ब्राउज़र आज़माएँ या लिखें।",
        ),
      );
    }

    recorder.current = r;
    r.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    r.onstop = () => {
      stream.getTracks().forEach((tr) => tr.stop());
      if (alive.current) {
        rec(false);
        void task(async () => {
          const audio = new Blob(chunks, {
            type: r.mimeType || chunks[0]?.type || "audio/webm",
          });
          if (!audio.size)
            throw Error(
              t(
                "No audio was recorded. Speak for a moment and stop again.",
                "रिकॉर्डिंग खाली है। कुछ बोलकर फिर रोकें।",
              ),
            );
          await process({
            ...d,
            media: audio,
            transcript: "",
            state: "waiting",
          });
        });
      }
    };
    try {
      r.start();
    } catch (e) {
      stream.getTracks().forEach((tr) => tr.stop());
      throw e;
    }
    rec(true);
  }
  const customer = customers.find((c) => c.id === f.customerId);
  const who = customer?.name || f.name || t("Walk-in customer", "नकद ग्राहक");
  const before = balanceBefore(entries, {
    id: d.editId ?? d.id,
    customerId: f.customerId,
    date: f.date,
    created: d.before?.created ?? d.created,
  });
  const total = Math.round(Number(f.total) * 100),
    received = Math.round(Number(f.received) * 100);
  const summary =
    f.type === "payment"
      ? t(
          `${who} paid ${money(received)}. Remaining balance ${money(before - received)}.`,
          `${who} से ${money(received)} मिले। अब ${money(before - received)} बाकी।`,
        )
      : t(
          `${who}. ${f.items}. Sale ${money(total)}. Received ${money(received)}. Due ${money(total - received)}.`,
          `${who}। ${f.items}। बिक्री ${money(total)}। पैसे मिले ${money(received)}। बाकी ${money(total - received)}।`,
        );
  function speak() {
    const engine = window.speechSynthesis,
      lang = t("en-IN", "hi-IN");
    const voice = engine
      ?.getVoices()
      .find((v) => v.lang.startsWith(lang.slice(0, 2)));
    if (
      !engine ||
      !window.SpeechSynthesisUtterance ||
      (engine.getVoices().length > 0 && !voice)
    ) {
      speech(
        t(
          "Voice playback unavailable in this language. Read the amounts below.",
          "इस भाषा में आवाज़ उपलब्ध नहीं। नीचे रकम जाँचें।",
        ),
      );
      return;
    }
    engine.cancel();
    const utter = new SpeechSynthesisUtterance(summary);
    utter.lang = lang;
    if (voice) utter.voice = voice;
    speech("");
    utter.onerror = () =>
      speech(
        t(
          "Playback unavailable. Check the amounts below.",
          "आवाज़ उपलब्ध नहीं। रकम जाँचें।",
        ),
      );
    engine.speak(utter);
  }
  useEffect(() => {
    if (step === "review") speak();
    return () => window.speechSynthesis?.cancel();
  }, [step, summary]);
  const demo = d.source.startsWith("demo");
  const [question, setQuestion] = useState(""),
    [changedText, setChangedText] = useState(false);
  function missing(next: Draft) {
    const f = next.form;
    if (!f.type) return "type";
    if (f.type === "sale" && !f.total) return "total";
    if (!f.received) return "received";
    if (
      !f.customerId &&
      (f.name || f.type === "payment" || Number(f.total) > Number(f.received))
    )
      return "customer";
    return "";
  }
  useEffect(() => {
    if (step === "clarify") setQuestion(missing(d));
  }, [step]);
  async function nextQuestion() {
    const next = missing(d);
    if (next && next !== question) {
      setQuestion(next);
      return;
    }
    await review();
  }
  function input(label: string, key: keyof typeof f, type = "text") {
    return (
      <label>
        {label}
        <input
          type={type}
          value={f[key]}
          onChange={(e) => update(key, e.target.value)}
          {...(type === "number" ? { step: ".01", min: 0 } : {})}
        />
      </label>
    );
  }
  async function review() {
    if (changedText)
      throw Error(
        t(
          "Read the corrected statement first, or keep the amounts you entered manually.",
          "बदला विवरण फिर पढ़ें या हाथ से भरी रकम रखें।",
        ),
      );
    const entry = candidate(d, customers);
    validateTimeline(entries, entry);
    await persist({ ...d, state: "ready" });
    go("review");
  }
  const photo = d.source === "photo",
    voice = d.source === "voice";
  return (
    <section className="flow">
      <div className="eyebrow">
        {demo ? t("GUIDED DEMO", "डेमो") : t("KHATA ENTRY", "खाता एंट्री")}
      </div>
      <h2>
        {step === "review"
          ? t("Review your entry", "एंट्री जाँचें")
          : step === "clarify"
            ? t("Check the details", "विवरण जाँचें")
            : step === "edit"
              ? t("Entry details", "एंट्री विवरण")
              : demo
                ? t("Try a sample entry", "नमूना एंट्री आज़माएँ")
                : photo
                  ? t("Add bill photo", "बिल की फोटो")
                  : t("Speak an entry", "बोलकर जोड़ें")}
      </h2>
      {f.type === "payment" && step !== "capture" && step !== "review" && (
        <div className="notice" aria-live="polite">
          <b>
            {t("Outstanding before this payment", "इस भुगतान से पहले बाकी")}:{" "}
            {money(before)}
          </b>
          <p>
            {t(
              `For ${who} on ${f.date}. Only confirmed entries before this payment count.`,
              `${who} के लिए ${f.date} को। इस भुगतान से पहले की पक्की एंट्री ही गिनी जाती हैं।`,
            )}
          </p>
          {before === 0 && (
            <p>
              {t(
                "Check the customer and date. If this payment is for a new sale, record the sale first, including any money already received.",
                "ग्राहक और तारीख जाँचें। नई बिक्री का भुगतान है तो पहले बिक्री और मिले पैसे दर्ज करें।",
              )}
            </p>
          )}
          {Number.isFinite(received) && received > before && (
            <p>
              {t(
                `The payment of ${money(received)} exceeds the available balance by ${money(received - before)}. Check the amount, customer and date.`,
                `${money(received)} का भुगतान बाकी से ${money(received - before)} अधिक है। रकम, ग्राहक और तारीख जाँचें।`,
              )}
            </p>
          )}
        </div>
      )}
      {step === "capture" && (
        <>
          {demo ? (
            <>
              <p>
                {t(
                  "Choose a sample to review and add to your khata.",
                  "नमूना चुनें, जाँचें और खाते में जोड़ें।",
                )}
              </p>
              {[saleText, paymentText, billText].map((s, i) => (
                <button
                  className="sample"
                  key={s}
                  onClick={() => {
                    set(
                      applyProposal(
                        {
                          ...d,
                          source: i === 2 ? "demo-bill" : "demo-voice",
                          transcript: s,
                        },
                        fixture(s)!,
                      ),
                    );
                    go("clarify");
                  }}
                >
                  <b>
                    {
                      [
                        t("Sample sale", "नमूना बिक्री"),
                        t("Sample payment", "नमूना भुगतान"),
                        t("Sample bill", "नमूना बिल"),
                      ][i]
                    }
                  </b>
                  <span>{s}</span>
                </button>
              ))}
            </>
          ) : (
            <>
              <p>
                {t(
                  voice
                    ? "Stop when you finish speaking. Your app server transcribes the recording locally or with its configured provider."
                    : "Your selected input is sent to the configured service for processing.",
                  voice
                    ? "बोलने के बाद रोकें। आपका ऐप सर्वर रिकॉर्डिंग को खुद या अपनी चुनी सेवा से पढ़ेगा।"
                    : "चुना हुआ इनपुट प्रोसेस करने के लिए सेवा को भेजा जाएगा।",
                )}
              </p>
              {voice && (
                <label>
                  {t("Spoken language", "बोलने की भाषा")}
                  <select
                    value={d.speechLanguage ?? ""}
                    disabled={busy || recording}
                    onChange={(e) => {
                      const language = e.target.value;
                      try {
                        localStorage.setItem("hs-speech-language", language);
                      } catch {
                        // Use the selection for this draft when storage is unavailable.
                      }
                      set({
                        ...d,
                        speechLanguage:
                          language === "hi" || language === "en"
                            ? language
                            : undefined,
                      });
                    }}
                  >
                    <option value="">
                      {t("Detect automatically", "अपने आप पहचानें")}
                    </option>
                    <option value="hi">
                      {t("Hindi / Hinglish", "हिंदी / हिंग्लिश")}
                    </option>
                    <option value="en">{t("English", "अंग्रेज़ी")}</option>
                  </select>
                </label>
              )}
              {voice && (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    recording ? recorder.current?.stop() : void task(start)
                  }
                >
                  {recording ? <Square /> : <Mic />}
                  {recording
                    ? t("Stop recording", "रिकॉर्डिंग रोकें")
                    : t("Start recording", "रिकॉर्डिंग शुरू करें")}
                </button>
              )}
              {photo && (
                <div className="actions">
                  {[true, false].map((camera) => (
                    <label key={String(camera)} className="upload">
                      {camera ? <Camera /> : <Upload />}
                      {camera
                        ? t("Take photo", "फोटो लें")
                        : t("Upload image", "फोटो चुनें")}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        capture={camera ? "environment" : undefined}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file)
                            void task(async () => {
                              if (file.size > 12 * 1024 * 1024)
                                throw Error(
                                  "Choose an image smaller than 12 MB.",
                                );
                              await persist({
                                ...d,
                                media: file,
                                transcript: "",
                                state: "waiting",
                              });
                            });
                        }}
                      />
                    </label>
                  ))}
                </div>
              )}
              {url &&
                (photo ? (
                  <img
                    className="bill"
                    src={url}
                    alt={t("Selected bill", "चुना बिल")}
                  />
                ) : (
                  <audio controls src={url} />
                ))}
              {voice && (
                <label>
                  {t("Transcript or typed statement", "बोली या लिखी बात")}
                  <textarea
                    value={d.transcript}
                    onChange={(e) => set({ ...d, transcript: e.target.value })}
                  />
                </label>
              )}
              {busy && voice && d.media && (
                <p role="status">
                  {t("Reading your recording…", "आपकी रिकॉर्डिंग पढ़ी जा रही है…")}
                </p>
              )}
              {d.version > 0 && (
                <small>
                  {navigator.onLine
                    ? t("Draft saved on this phone", "ड्राफ़्ट फ़ोन पर सहेजा गया")
                    : t(
                        "Saved on this phone · Waiting for internet",
                        "फ़ोन पर सहेजा · इंटरनेट का इंतज़ार",
                      )}
                </small>
              )}
              <div className="actions">
                <button
                  disabled={busy || recording || (!d.media && !d.transcript)}
                  className="primary"
                  onClick={() => void task(() => process(d))}
                >
                  {busy
                    ? t("Processing…", "प्रोसेस हो रहा है…")
                    : t("Process / Retry", "प्रोसेस / फिर कोशिश")}
                </button>
                <button
                  disabled={busy || recording}
                  onClick={() => {
                    go("edit");
                    err("");
                  }}
                >
                  {t("Enter manually", "हाथ से लिखें")}
                </button>
              </div>
            </>
          )}
        </>
      )}
      {photo && d.extracted && step !== "capture" && (
        <details>
          <summary>
            {t("Details read from the bill", "बिल से पढ़े गए विवरण")}
          </summary>
          <div className="reviewrows">
            {[
              [t("Customer", "ग्राहक"), d.extracted.customer],
              [t("Items", "सामान"), d.extracted.items],
              [t("Sale total", "कुल बिक्री"), d.extracted.total],
              [t("Received", "पैसे मिले"), d.extracted.received],
              [t("Due", "बाकी"), d.extracted.due],
              [t("Entry date", "तारीख"), d.extracted.date],
            ].map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                <b>
                  {typeof value === "number"
                    ? money(Math.round(value * 100))
                    : (value ??
                      t("Missing or unreadable", "नहीं मिला या अस्पष्ट"))}
                </b>
              </div>
            ))}
          </div>
        </details>
      )}
      {step === "clarify" && (
        <>
          {d.source === "demo-bill" && (
            <img
              className="bill"
              src="/sample-bill.png"
              alt="Sample cash memo"
            />
          )}
          {photo && url && (
            <img className="bill" src={url} alt="Bill preview" />
          )}
          {voice && url && (
            <audio
              controls
              src={url}
              aria-label={t("Replay recording", "रिकॉर्डिंग सुनें")}
            />
          )}
          {d.transcript && <blockquote>{d.transcript}</blockquote>}
          {d.notes.length > 0 && (
            <p className="notice">
              {d.notes
                .map((n) => readableError(n, t("en", "hi") === "hi"))
                .join(" · ")}
            </p>
          )}
          {question === "type" && (
            <label>
              {t("Sale or customer payment?", "बिक्री या ग्राहक भुगतान?")}
              <select
                value={f.type}
                onChange={(e) => update("type", e.target.value)}
              >
                <option value="">—</option>
                <option value="sale">{t("Sale", "बिक्री")}</option>
                <option value="payment">{t("Payment", "भुगतान")}</option>
              </select>
            </label>
          )}
          {question === "total" &&
            input(
              t("What was the sale total? (₹)", "कुल बिक्री कितनी थी? (₹)"),
              "total",
              "number",
            )}
          {question === "received" &&
            input(
              t("How much was received? (₹)", "कितने पैसे मिले? (₹)"),
              "received",
              "number",
            )}
          {question === "customer" && (
            <>
              <label>
                {t("Which customer is this for?", "यह कौन सा ग्राहक है?")}
                <select
                  value={f.customerId}
                  onChange={(e) => update("customerId", e.target.value)}
                >
                  <option value="">{t("Choose customer", "ग्राहक चुनें")}</option>
                  {customers.map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.name} · {c.label || c.id.slice(-6)}
                    </option>
                  ))}
                  <option value="new">
                    {t("New customer", "नया ग्राहक")}
                    {f.name ? " · " + f.name : ""}
                  </option>
                </select>
              </label>
              {f.customerId === "new" && (
                <>
                  {input(t("Customer name", "ग्राहक का नाम"), "name")}
                  {input(
                    t("Identifying label (optional)", "पहचान (वैकल्पिक)"),
                    "label",
                  )}
                </>
              )}
            </>
          )}
          {!question && (
            <p>
              {t(
                "Check the extracted details before adding this entry.",
                "एंट्री जोड़ने से पहले पढ़े गए विवरण जाँचें।",
              )}
            </p>
          )}
          <div className="actions">
            <button
              className="primary"
              disabled={busy || (!!missing(d) && missing(d) === question)}
              onClick={() => void task(nextQuestion)}
            >
              {missing(d)
                ? t("Continue", "आगे बढ़ें")
                : t("Review entry", "एंट्री जाँचें")}
            </button>
            <button onClick={() => go("edit")}>
              <Pencil />
              {t("Edit details", "विवरण बदलें")}
            </button>
          </div>
        </>
      )}
      {step === "edit" && (
        <>
          {d.source === "demo-bill" && (
            <img
              className="bill"
              src="/sample-bill.png"
              alt={t(
                "Sample cash memo for two cotton bags",
                "दो बैग का नमूना बिल",
              )}
            />
          )}
          {d.transcript && (
            <details open>
              <summary>
                {d.source === "demo-bill"
                  ? t("Sample cash memo", "नमूना बिल")
                  : t("Original statement", "मूल विवरण")}
              </summary>
              <textarea
                aria-label="Statement"
                value={d.transcript}
                onChange={(e) => {
                  set({ ...d, transcript: e.target.value });
                  setChangedText(true);
                }}
              />
              <button
                onClick={() =>
                  void task(async () => {
                    const known = demo && fixture(d.transcript);
                    if (known) set(applyProposal(d, known));
                    else await process(d);
                    setChangedText(false);
                  })
                }
              >
                {t("Read corrected details", "सुधारे विवरण पढ़ें")}
              </button>
              {changedText && (
                <button onClick={() => setChangedText(false)}>
                  {t("Keep manually entered amounts", "हाथ से भरी रकम रखें")}
                </button>
              )}
            </details>
          )}
          {photo && url && (
            <img className="bill" src={url} alt="Bill preview" />
          )}
          {d.notes.length > 0 && (
            <p className="notice">
              {d.notes
                .map((n) => readableError(n, t("en", "hi") === "hi"))
                .join(" · ")}
            </p>
          )}
          <label>
            {t("Entry type", "एंट्री प्रकार")}
            <select
              value={f.type}
              onChange={(e) => update("type", e.target.value)}
            >
              <option value="">{t("Choose type", "प्रकार चुनें")}</option>
              <option value="sale">{t("Sale", "बिक्री")}</option>
              <option value="payment">
                {t("Customer payment", "ग्राहक भुगतान")}
              </option>
            </select>
          </label>
          <label>
            {f.name && !f.customerId
              ? t("Which customer is this for?", "यह कौन सा ग्राहक है?")
              : t("Customer", "ग्राहक")}
            <select
              value={f.customerId}
              onChange={(e) => update("customerId", e.target.value)}
            >
              <option value="">
                {f.name
                  ? f.name + " — " + t("choose identity", "ग्राहक चुनें")
                  : t("Select customer / walk-in", "ग्राहक चुनें / नकद बिक्री")}
              </option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.label || c.id.slice(-6)}
                </option>
              ))}
              <option value="new">
                + {t("New customer", "नया ग्राहक")}
                {f.name ? " · " + f.name : ""}
              </option>
            </select>
          </label>
          {f.customerId === "new" && (
            <>
              {input(t("Customer name", "ग्राहक का नाम"), "name")}
              {input(
                t("Identifying label (optional)", "पहचान (वैकल्पिक)"),
                "label",
              )}
              {input(
                t(
                  "WhatsApp number with country code (optional)",
                  "देश कोड सहित फ़ोन (वैकल्पिक)",
                ),
                "phone",
                "tel",
              )}
            </>
          )}
          {f.type === "sale" && (
            <>
              {input(t("Items and quantities", "सामान और मात्रा"), "items")}
              {input(t("Sale total (₹)", "कुल बिक्री (₹)"), "total", "number")}
            </>
          )}
          {input(
            f.type === "payment"
              ? t("Payment amount (₹)", "भुगतान राशि (₹)")
              : t("How much was received? (₹)", "कितने पैसे मिले? (₹)"),
            "received",
            "number",
          )}
          {input(t("Entry date", "एंट्री की तारीख"), "date", "date")}
          <div className="actions">
            <button
              className="primary"
              disabled={busy}
              onClick={() => void task(review)}
            >
              {t("Review entry", "एंट्री जाँचें")}
            </button>
            <button
              disabled={busy}
              onClick={() =>
                void task(async () => {
                  await persist({ ...d, state: "unfinished" });
                  notice(
                    t("Draft saved on this phone", "ड्राफ़्ट फ़ोन पर सहेजा गया"),
                  );
                  close();
                })
              }
            >
              <Bookmark />
              {t("Save draft", "ड्राफ़्ट सहेजें")}
            </button>
          </div>
        </>
      )}
      {step === "review" && (
        <>
          <p>
            {who}
            {customer?.label ? " · " + customer.label : ""} · {f.date}
          </p>
          {f.items && <h3>{f.items}</h3>}
          <div className="reviewrows">
            {(f.type === "sale"
              ? [
                  [t("Sale total", "कुल बिक्री"), total],
                  [t("Money received", "पैसे मिले"), received],
                  [t("Amount due", "बाकी"), total - received],
                ]
              : [
                  [t("Balance before", "पहले बाकी"), before],
                  [t("Payment received", "पैसे मिले"), received],
                  [t("Remaining balance", "अब बाकी"), before - received],
                ]
            ).map(([k, v]) => (
              <div key={k}>
                <span>{k}</span>
                <b>{money(Number(v))}</b>
              </div>
            ))}
          </div>
          <small>{speechMsg}</small>
          <div className="actions">
            <button onClick={speak}>
              <Volume2 />
              {t("Replay", "फिर सुनें")}
            </button>
            <button onClick={() => go("edit")}>
              <Pencil />
              {t("Edit", "बदलें")}
            </button>
          </div>
          <button
            className="primary wide"
            disabled={busy}
            onClick={() =>
              void task(async () => {
                await post(d);
                notice(t("Entry added to your khata", "एंट्री खाते में जुड़ गई"));
                close();
              })
            }
          >
            <Check />
            {t("Confirm entry", "पुष्टि करें")}
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button
        className="plain"
        disabled={busy || recording}
        onClick={() =>
          void task(async () => {
            if (d.version)
              await db.drafts
                .where("id")
                .equals(d.id)
                .and((x) => x.state !== "posted")
                .delete();
            close();
          })
        }
      >
        {step === "capture" ? <Trash2 /> : <ArrowLeft />}
        {step === "capture"
          ? t("Discard and close", "हटाएँ और बंद करें")
          : t("Cancel entry", "एंट्री रद्द करें")}
      </button>
    </section>
  );
}
