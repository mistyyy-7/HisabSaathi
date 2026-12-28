import LedgerSculpture from "./LedgerSculpture";
import { workspaceStorage as localStorage } from "./workspaceStorage";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Dexie, { liveQuery } from "dexie";
import {
  LayoutDashboard,
  BookOpen,
  Users,
  FileClock,
  Settings,
  ChevronRight,
  ArrowUpRight,
  ArrowRight,
  Mic,
  Camera,
  PenLine,
  CalendarDays,
  Globe2,
  Wallet,
  ShoppingBag,
  HandCoins,
  Play,
  X,
  Menu,
  Search,
  Download,
  MessageCircle,
  Copy,
  Trash2,
  Store,
  AudioLines,
  ChevronDown,
  ChartNoAxesColumn,
} from "lucide-react";
import { EntryFlow, type Lang } from "./EntryFlow";
import {
  db,
  isLocalLedger,
  balance,
  localDate,
  money,
  newDraft,
  totals,
  reminder,
  type Customer,
  type Entry,
  type Draft,
} from "./ledger";
import { readableError } from "./messages";
import { dataUrl, retryQueue } from "./processing";
type Page =
  | "Dashboard"
  | "Khata entries"
  | "Customers"
  | "Drafts"
  | "Settings"
  | "Reports";
const navigation = [
  { name: "Dashboard", hi: "डैशबोर्ड", icon: LayoutDashboard },
  { name: "Khata entries", hi: "खाता एंट्री", icon: BookOpen },
  { name: "Customers", hi: "ग्राहक", icon: Users },
  { name: "Drafts", hi: "ड्राफ़्ट", icon: FileClock },
  { name: "Settings", hi: "सेटिंग्स", icon: Settings },
  { name: "Reports", hi: "रिपोर्ट", icon: ChartNoAxesColumn },
] as const;
function SalesChart({ entries, days }: { entries: Entry[]; days: number }) {
  const values = Array.from({ length: days }, (_, i) => {
    const day = new Date();
    day.setDate(day.getDate() - days + 1 + i);
    const date = localDate(day);
    return {
      date,
      value: entries
        .filter((e) => e.date === date)
        .reduce((s, e) => s + e.total, 0),
    };
  });
  const max = Math.max(100, ...values.map((v) => v.value));
  const sales = values.reduce((s, v) => s + v.value, 0);
  return (
    <section className="sales-chart">
      <h2>
        Sales <small>(last {days} days)</small>
      </h2>
      <p>
        Total sales <strong>{money(sales)}</strong>
      </p>
      <div
        className="chart-bars"
        role="img"
        aria-label={`Daily sales for the last ${days} days. Total ${money(sales)}`}
      >
        {values.map((v) => (
          <div key={v.date} title={`${v.date}: ${money(v.value)}`}>
            <span
              style={{ height: `${Math.max(1, (v.value / max) * 100)}%` }}
            />
            <small>
              {days <= 7
                ? new Date(v.date + "T12:00:00").toLocaleDateString("en-IN", {
                    weekday: "short",
                  })
                : v.date.slice(8)}
            </small>
          </div>
        ))}
      </div>
    </section>
  );
}
function Modal({
  children,
  close,
  title,
}: {
  children: ReactNode;
  close: () => void;
  title: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <button aria-label="Close" className="x" onClick={close}>
        <X size={20} />
      </button>
      {children}
    </dialog>
  );
}
function Wave() {
  return (
    <div className="wave" aria-hidden="true">
      {Array.from({ length: 67 }, (_, i) => {
        const x = i / 66;
        const shape =
          Math.exp(-Math.pow((x - 0.23) / 0.12, 2)) * 0.8 +
          Math.exp(-Math.pow((x - 0.66) / 0.13, 2)) * 0.94 +
          Math.exp(-Math.pow((x - 0.9) / 0.07, 2)) * 0.4;
        return (
          <i
            key={i}
            style={{
              height: 4 + shape * (86 + 30 * Math.sin(i * 0.91)) + "%",
              background: i % 9 === 0 ? "#b5dba8" : undefined,
            }}
          />
        );
      })}
    </div>
  );
}
async function downloadData(kind: "csv" | "json") {
  const [customers, entries, drafts, edits] = await db.transaction(
    "r",
    db.tables,
    () =>
      Promise.all([
        db.customers.toArray(),
        db.entries.toArray(),
        db.drafts.toArray(),
        db.edits.toArray(),
      ]),
  );
  let content: string;
  if (kind === "json")
    content = JSON.stringify(
      {
        schemaVersion: 1,
        customers,
        entries,
        edits,
        drafts: await Promise.all(
          drafts.map(async (d) => ({
            ...d,
            media: d.media ? await dataUrl(d.media) : undefined,
          })),
        ),
      },
      null,
      2,
    );
  else {
    const rows = [
      [
        "id",
        "date",
        "created",
        "type",
        "customer_id",
        "customer",
        "label",
        "items",
        "total_INR",
        "received_INR",
        "due_change_INR",
        "source",
      ],
      ...entries.map((e) => {
        const c = customers.find((c) => c.id === e.customerId);
        return [
          e.id,
          e.date,
          new Date(e.created).toISOString(),
          e.type,
          e.customerId,
          c?.name || "",
          c?.label || "",
          e.items,
          e.total / 100,
          e.received / 100,
          (e.total - e.received) / 100,
          e.source,
        ];
      }),
    ];
    content =
      "\uFEFF" +
      rows
        .map((row) =>
          row
            .map(
              (v) =>
                '"' +
                (typeof v === "string" && /^[=+@\-\t\r]/.test(v) ? "'" : "") +
                String(v).replaceAll('"', '""') +
                '"',
            )
            .join(","),
        )
        .join("\r\n");
  }
  const url = URL.createObjectURL(
    new Blob([content], {
      type: kind === "csv" ? "text/csv;charset=utf-8" : "application/json",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "hisabsaathi-" + localDate() + "." + kind;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function App() {
  const [savedWorkspaces, setSavedWorkspaces] = useState<string[]>([]);
  useEffect(() => {
    void Dexie.getDatabaseNames()
      .then((names) =>
        setSavedWorkspaces([
          ...new Set([db.name, ...names.filter(isLocalLedger)]),
        ]),
      )
      .catch(() => {});
  }, []);

  const [reportDays, setReportDays] = useState(7);
  const [entryFilter, setEntryFilter] = useState("all");
  const [shopName, setShopName] = useState(
    () => localStorage.getItem("hs-shop-name") || "My business",
  );
  const [category, setCategory] = useState(
    () => localStorage.getItem("hs-category") || "Textiles",
  );
  const [page, pageSet] = useState<Page>("Dashboard"),
    [hi, lang] = useState(() => {
      try {
        return localStorage.getItem("hs-lang") === "hi";
      } catch {
        return false;
      }
    }),
    [menu, showMenu] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]),
    [customers, setCustomers] = useState<Customer[]>([]),
    [drafts, setDrafts] = useState<Draft[]>([]);
  const [flow, setFlow] = useState<{
      d: Draft;
      stage: "capture" | "edit" | "review" | "clarify";
    } | null>(null),
    [selected, select] = useState(""),
    [query, search] = useState("");
  const [msg, notice] = useState(""),
    [storageErr, storage] = useState(""),
    [online, net] = useState(navigator.onLine),
    [date, setDate] = useState(localDate());
  const [rem, setRem] = useState<string | null>(null),
    [del, deleteAsk] = useState(false);
  const t: Lang = (en, hn) => (hi ? hn : en);
  useEffect(() => {
    const sub = liveQuery(() =>
      db.transaction("r", db.tables, () =>
        Promise.all([
          db.entries.toArray(),
          db.customers.toArray(),
          db.drafts.filter((d) => d.state !== "posted").toArray(),
        ]),
      ),
    ).subscribe({
      next: ([e, c, d]) => {
        setEntries(
          e.sort(
            (a, b) => b.date.localeCompare(a.date) || b.created - a.created,
          ),
        );
        setCustomers(c.sort((a, b) => a.name.localeCompare(b.name)));
        setDrafts(d.sort((a, b) => b.created - a.created));
        storage("");
      },
      error: () =>
        storage(
          "Local storage unavailable. Enable browser storage and reload to open your khata.",
        ),
    });
    const sync = () => {
      net(navigator.onLine);
      if (navigator.onLine)
        void retryQueue(notice).catch(() =>
          notice("Could not read pending drafts. Check browser storage."),
        );
    };
    const offlineError = () =>
      notice("Offline setup failed. Reload while online.");
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    window.addEventListener("offline-unavailable", offlineError);
    sync();
    const interval = setInterval(() => setDate(localDate()), 10000);
    return () => {
      sub.unsubscribe();
      clearInterval(interval);
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
      window.removeEventListener("offline-unavailable", offlineError);
    };
  }, []);
  useEffect(() => {
    if (msg) {
      const id = setTimeout(() => notice(""), 6500);
      return () => clearTimeout(id);
    }
  }, [msg]);
  useEffect(() => {
    document.documentElement.lang = hi ? "hi" : "en";
  }, [hi]);
  const navigate = (p: Page) => {
    pageSet(p);
    showMenu(false);
    select("");
    search("");
    window.scrollTo(0, 0);
  };
  const open = (source: string) => {
    const d = newDraft(source);
    if (source === "voice") {
      try {
        const language = localStorage.getItem("hs-speech-language");
        if (language === "hi" || language === "en") d.speechLanguage = language;
      } catch {
        // Recording also works without a saved preference.
      }
    }
    setFlow({
      d,
      stage: source === "manual" ? "edit" : "capture",
    });
    showMenu(false);
  };
  const changeLang = () => {
    try {
      localStorage.setItem("hs-lang", hi ? "en" : "hi");
      lang(!hi);
    } catch {
      notice("Could not save language. Check device storage.");
    }
  };
  const sum = totals(entries, date),
    c = customers.find((x) => x.id === selected),
    due = c ? balance(entries, c.id) : 0;
  useEffect(() => {
    setRem((current) =>
      current === null || !c || due <= 0 ? null : reminder(c, due, hi),
    );
  }, [selected, due, hi]);
  const prettyDate = new Date(date + "T12:00:00").toLocaleDateString(
    hi ? "hi-IN" : "en-IN",
    { weekday: "short", day: "numeric", month: "short", year: "numeric" },
  );
  function edit(e: Entry) {
    const d = newDraft(e.source);
    d.editId = e.id;
    d.before = e;
    d.form = {
      ...d.form,
      type: e.type,
      customerId: e.customerId,
      total: String(e.total / 100),
      received: String(e.received / 100),
      date: e.date,
      items: e.items,
    };
    setFlow({ d, stage: "edit" });
  }
  const activity = (rows: Entry[]) =>
    rows.length ? (
      <div>
        {rows.map((e) => (
          <button className="row" key={e.id} onClick={() => edit(e)}>
            <span className={"tile " + (e.type === "sale" ? "sage" : "peach")}>
              {e.type === "sale" ? <ShoppingBag /> : <Wallet />}
            </span>
            <span className="grow">
              <b>
                {customers.find((c) => c.id === e.customerId)?.name ||
                  t("Walk-in customer", "नकद ग्राहक")}
              </b>
              <small>
                {e.type === "sale"
                  ? t("Sale", "बिक्री")
                  : t("Customer payment", "ग्राहक भुगतान")}{" "}
                · {e.items ? e.items + " · " : ""}
                {e.date}
              </small>
            </span>
            <b>{money(e.type === "sale" ? e.total : e.received)}</b>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
    ) : (
      <div className="empty">
        <div className="emptyicon">
          <BookOpen size={25} />
        </div>
        <b>{t("Your khata starts here", "यहाँ से खाता शुरू करें")}</b>
        <small>
          {t(
            "Add your first entry to see it here.",
            "पहली एंट्री जोड़ें और यहाँ देखें।",
          )}
        </small>
      </div>
    );
  const demoButton = (
    <button className="demobutton" onClick={() => open("demo")}>
      <span className="play">
        <Play size={16} />
      </span>
      <span>{t("Try a demo", "डेमो आज़माएँ")}</span>
      <ChevronRight size={16} />
    </button>
  );
  const title =
    page === "Dashboard"
      ? t("Today’s khata", "आज का खाता")
      : page === "Customers" && c
        ? c.name
        : t(page, navigation.find((x) => x.name === page)!.hi);
  return (
    <div className="shell reference-theme">
      <div className="reference-header">
        <button
          className="reference-brand"
          onClick={() => navigate("Dashboard")}
        >
          <BookOpen />{" "}
          <span>
            Hisab<strong>Saathi</strong>
          </span>
        </button>
        <button onClick={() => navigate("Settings")}>
          {shopName} <ChevronDown />
          <span className="avatar">
            <Store />
          </span>
        </button>
      </div>
      <nav className="bottom-nav" aria-label="Main navigation">
        {(["Dashboard", "Khata entries", "Customers", "Reports"] as Page[]).map(
          (p) => {
            const Icon = navigation.find((n) => n.name === p)!.icon;
            return (
              <button
                key={p}
                aria-label={p}
                aria-current={page === p ? "page" : undefined}
                className={page === p ? "active" : ""}
                onClick={() => navigate(p)}
              >
                <Icon />
                <span>
                  {p === "Dashboard"
                    ? t("Today", "आज")
                    : p === "Khata entries"
                      ? t("Ledger", "खाता")
                      : t(p, navigation.find((n) => n.name === p)!.hi)}
                </span>
              </button>
            );
          },
        )}
      </nav>
      {menu && (
        <button
          className="scrim"
          aria-label="Close menu"
          onClick={() => showMenu(false)}
        />
      )}
      <aside className={menu ? "shown" : ""}>
        <div className="brand">
          <BookOpen className="brandmark" aria-hidden="true" />
          <div>
            <strong>HisabSaathi</strong>
            <small>Bolo. Hisaab ho gaya.</small>
          </div>
        </div>
        <div className="navlabel">{t("WORKSPACE", "कार्यस्थान")}</div>
        <nav>
          {navigation.map(({ name, hi: h, icon: Icon }) => (
            <button
              className={
                (page === name ? "active " : "") +
                (name === "Settings" ? "settingsnav" : "")
              }
              key={name}
              aria-current={page === name ? "page" : undefined}
              onClick={() => navigate(name)}
            >
              <Icon />
              {t(name, h)}
              {name === "Drafts" && (
                <span className="count">{drafts.length}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebottom">
          {demoButton}
          <div className="profile">
            <span className="shopicon">
              <Store />
            </span>
            <div>
              <b>{t("My business", "मेरा व्यवसाय")}</b>
              <small>{t("Local workspace", "स्थानीय खाता")}</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="main">
        <header>
          <div className="crumb">
            <button
              className="mobilemenu"
              aria-label="Open navigation"
              onClick={() => showMenu(true)}
            >
              <Menu />
            </button>
            <BookOpen size={17} />
            <span>{t("Workspace", "कार्यस्थान")}</span>
            <ChevronRight size={14} />
            <strong>
              {t(page, navigation.find((n) => n.name === page)!.hi)}
            </strong>
          </div>
          <div className="headeractions">
            <button onClick={() => navigate("Drafts")}>
              Drafts ({drafts.length})
            </button>
            <button onClick={() => navigate("Settings")}>Settings</button>
            <span className={"status" + (online ? "" : " is-offline")}>
              <i />
              {online ? t("Online", "ऑनलाइन") : t("Offline", "ऑफ़लाइन")}
            </span>
            <button className="language" onClick={changeLang}>
              <Globe2 size={15} />
              {hi ? "हिन्दी" : "English"}
              <ChevronDown size={13} />
            </button>
          </div>
        </header>
        <main
          className={
            page === "Dashboard"
              ? "dashboard"
              : "reference-page page-" + page.toLowerCase().replaceAll(" ", "-")
          }
        >
          {page !== "Dashboard" && page !== "Settings" && (
            <LedgerSculpture compact variant={page} />
          )}
          <div className="pagetitle">
            <div>
              <h1>{title}</h1>
              <p>
                {page === "Dashboard"
                  ? t(
                      "Your sales, collections and dues at a glance.",
                      "बिक्री, मिले पैसे और बाकी का हिसाब।",
                    )
                  : page === "Customers" && c
                    ? c.label
                    : page === "Customers"
                      ? t(
                          "Customer balances and payment history.",
                          "ग्राहकों का बाकी और भुगतान इतिहास।",
                        )
                      : page === "Drafts"
                        ? t(
                            "Entries saved on this phone, waiting for confirmation.",
                            "फ़ोन पर सहेजी एंट्री, पुष्टि का इंतज़ार।",
                          )
                        : page === "Khata entries"
                          ? t(
                              "Your confirmed sales and payments.",
                              "आपकी पक्की बिक्री और भुगतान।",
                            )
                          : t(
                              "Language, exports and device storage.",
                              "भाषा, एक्सपोर्ट और फ़ोन स्टोरेज।",
                            )}
              </p>
            </div>
            {page === "Dashboard" && (
              <span className="date">
                <CalendarDays size={16} />
                {prettyDate}
              </span>
            )}
          </div>
          {storageErr && (
            <p role="alert" className="error">
              {storageErr}
            </p>
          )}
          {page === "Dashboard" && (
            <>
              <div className="today-layout">
                <section className="today-totals stats">
                  <article>
                    <strong>{money(sum.sales)}</strong>
                    <span>{t("Sales today", "आज की बिक्री")}</span>
                  </article>
                  <div className="today-secondary">
                    <article>
                      <strong>{money(sum.received)}</strong>
                      <span>{t("Received", "मिले पैसे")}</span>
                    </article>
                    <article>
                      <strong>{money(sum.due)}</strong>
                      <span>{t("Udhaar", "उधार")}</span>
                    </article>
                  </div>
                </section>
                <section className="today-capture">
                  <LedgerSculpture />
                  <p className="record-ready">
                    <Mic />
                    {t("Ready to record", "रिकॉर्ड करने के लिए तैयार")}
                  </p>
                  <div className="capture-actions">
                    <button
                      aria-label="Add bill photo"
                      onClick={() => open("photo")}
                    >
                      <Camera />
                      {t("Scan bill", "बिल स्कैन करें")}
                    </button>
                    <button
                      className="primary"
                      aria-label="Start speaking"
                      onClick={() => open("voice")}
                    >
                      <Mic />
                      {t("Speak an entry", "बोलकर जोड़ें")}
                    </button>
                    <button
                      aria-label="Manual entry"
                      onClick={() => open("manual")}
                    >
                      <PenLine />
                      {t("Type entry", "हाथ से जोड़ें")}
                    </button>
                  </div>
                </section>
              </div>
              <SalesChart entries={entries} days={7} />
              <div className="sectionhead">
                <h2>{t("Recent activity", "हाल की एंट्री")}</h2>
                <button
                  className="link"
                  onClick={() => navigate("Khata entries")}
                >
                  {t("View entries", "सभी एंट्री")}
                  <ArrowRight size={15} />
                </button>
              </div>
              <div className="card">{activity(entries.slice(0, 4))}</div>
              {demoButton}
              <button className="draftline" onClick={() => navigate("Drafts")}>
                <FileClock size={18} />
                {drafts.length} {t("pending drafts", "लंबित ड्राफ़्ट")}
                <ChevronRight size={16} />
              </button>
            </>
          )}
          {page === "Khata entries" && (
            <>
              <button className="primary" onClick={() => open("manual")}>
                <PenLine />
                {t("Add entry", "एंट्री जोड़ें")}
              </button>
              <label className="search">
                <Search />
                <input
                  aria-label="Search entries"
                  placeholder="Search by customer, note or amount"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                <select
                  aria-label="Filter entries"
                  value={entryFilter}
                  onChange={(e) => setEntryFilter(e.target.value)}
                >
                  <option value="all">All entries</option>
                  <option value="sale">Sales</option>
                  <option value="payment">Payments</option>
                  <option value="unpaid">Outstanding</option>
                </select>
              </label>
              <div className="ledger-table">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Customer</th>
                      <th>Type</th>
                      <th>Total (₹)</th>
                      <th>Payment status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {entries
                      .filter(
                        (e) =>
                          (entryFilter === "all" ||
                            entryFilter === e.type ||
                            (entryFilter === "unpaid" &&
                              e.total > e.received)) &&
                          `${customers.find((c) => c.id === e.customerId)?.name || "Walk-in customer"} ${e.items} ${money(e.type === "sale" ? e.total : e.received)}`
                            .toLowerCase()
                            .includes(query.toLowerCase()),
                      )
                      .map((e) => (
                        <tr key={e.id}>
                          <td>{e.date}</td>
                          <td>
                            {customers.find((c) => c.id === e.customerId)
                              ?.name || "Walk-in customer"}
                          </td>
                          <td>{e.type === "sale" ? "Sale" : "Payment"}</td>
                          <td>
                            {money(e.type === "sale" ? e.total : e.received)}
                          </td>
                          <td>
                            <span
                              className={
                                "payment-badge " +
                                (e.total > e.received ? "pending" : "paid")
                              }
                            >
                              {e.total <= e.received
                                ? "Paid"
                                : e.received
                                  ? "Partially paid"
                                  : "Unpaid"}
                            </span>
                          </td>
                          <td>
                            <button
                              aria-label={"Edit entry " + e.date}
                              onClick={() => edit(e)}
                            >
                              <PenLine />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                {!entries.length && activity([])}
              </div>
            </>
          )}
          {page === "Drafts" && (
            <div className="card">
              {drafts.length ? (
                drafts.map((d) => (
                  <button
                    key={d.id}
                    className="row"
                    onClick={() =>
                      setFlow({
                        d,
                        stage:
                          d.state === "waiting"
                            ? "capture"
                            : d.state === "unfinished" ||
                                d.source === "manual" ||
                                d.editId
                              ? "edit"
                              : "clarify",
                      })
                    }
                  >
                    <span className="tile sage">
                      <FileClock />
                    </span>
                    <span className="grow">
                      <b>{d.form.name || d.form.items || d.source}</b>
                      <small>
                        {d.state === "waiting"
                          ? t(
                              "Saved on this phone · Pending processing",
                              "फ़ोन पर सहेजा · प्रोसेस बाकी",
                            )
                          : d.state === "unfinished"
                            ? t("Unfinished entry", "अधूरी एंट्री")
                            : t("Ready for review", "जाँच के लिए तैयार")}
                      </small>
                    </span>
                    <ChevronRight size={18} />
                  </button>
                ))
              ) : (
                <div className="empty">
                  <FileClock />
                  <b>{t("No pending drafts", "कोई ड्राफ़्ट नहीं")}</b>
                </div>
              )}
            </div>
          )}
          {page === "Customers" &&
            (!c ? (
              <>
                <label className="search">
                  <Search size={18} />
                  <input
                    aria-label="Search customers"
                    placeholder={t("Search customers", "ग्राहक खोजें")}
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
                <div className="card">
                  {customers
                    .filter((c) =>
                      (c.name + " " + c.label)
                        .toLowerCase()
                        .includes(query.toLowerCase()),
                    )
                    .map((c) => (
                      <button
                        className="row"
                        key={c.id}
                        onClick={() => select(c.id)}
                      >
                        <span className="tile sage">{c.name[0]}</span>
                        <span className="grow">
                          <b>{c.name}</b>
                          <small>{c.label || c.id.slice(-6)}</small>
                        </span>
                        <b>{money(balance(entries, c.id))}</b>
                        <ChevronRight size={16} />
                      </button>
                    ))}
                  {!customers.some((c) =>
                    (c.name + " " + c.label)
                      .toLowerCase()
                      .includes(query.toLowerCase()),
                  ) && (
                    <div className="empty">
                      <Users />
                      <b>
                        {query
                          ? t("No matches", "ग्राहक नहीं मिला")
                          : t("No customers yet", "अभी कोई ग्राहक नहीं")}
                      </b>
                      <small>
                        {t(
                          "Choose New customer when recording a sale.",
                          "बिक्री जोड़ते समय नया ग्राहक चुनें।",
                        )}
                      </small>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <button className="link" onClick={() => select("")}>
                  ← {t("All customers", "सभी ग्राहक")}
                </button>
                <div className="card padded">
                  <small>{t("Outstanding balance", "कुल बाकी")}</small>
                  <h2>{money(due)}</h2>
                  {due > 0 && (
                    <div className="actions">
                      <button
                        className="primary"
                        onClick={() => {
                          const d = newDraft();
                          d.form.type = "payment";
                          d.form.customerId = c.id;
                          setFlow({ d, stage: "edit" });
                        }}
                      >
                        <Wallet />
                        {t("Record payment", "भुगतान जोड़ें")}
                      </button>
                      <button onClick={() => setRem(reminder(c, due, hi))}>
                        <MessageCircle />
                        {t("Prepare reminder", "रिमाइंडर बनाएँ")}
                      </button>
                    </div>
                  )}
                </div>
                <h3>{t("Customer history", "ग्राहक इतिहास")}</h3>
                <div className="card">
                  {activity(entries.filter((e) => e.customerId === c.id))}
                </div>
              </>
            ))}
          {page === "Reports" && (
            <section className="reports">
              <label className="search">
                <CalendarDays />
                <select
                  aria-label="Report period"
                  value={reportDays}
                  onChange={(e) => setReportDays(Number(e.target.value))}
                >
                  <option value={7}>Last 7 days</option>
                  <option value={30}>Last 30 days</option>
                  <option value={90}>Last 90 days</option>
                </select>
              </label>
              <SalesChart entries={entries} days={reportDays} />
              <button
                className="primary"
                onClick={() =>
                  downloadData("csv").catch(() => notice("Export failed."))
                }
              >
                <Download />
                Export entries (CSV)
              </button>
            </section>
          )}
          {page === "Settings" && (
            <div className="card padded flow">
              {savedWorkspaces.length > 1 && (
                <label>
                  Saved workspace
                  <select
                    aria-label="Saved workspace"
                    value={db.name}
                    onChange={(e) => {
                      window.localStorage.setItem(
                        "hs-active-ledger",
                        e.target.value,
                      );
                      window.location.reload();
                    }}
                  >
                    {savedWorkspaces.map((name, index) => (
                      <option key={name} value={name}>
                        {name === "HisabSaathi"
                          ? "Original local workspace"
                          : `Saved workspace ${index + 1}`}
                      </option>
                    ))}
                  </select>
                  <small>
                    Switch between ledgers saved in this browser. Records are
                    kept separately.
                  </small>
                </label>
              )}
              <label>
                Shop name
                <input
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  maxLength={80}
                />
              </label>
              <label>
                Business category
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option>Textiles</option>
                  <option>Groceries</option>
                  <option>Services</option>
                  <option>Other</option>
                </select>
              </label>
              <button
                className="primary"
                onClick={() => {
                  try {
                    if (!shopName.trim()) throw Error("Enter your shop name.");
                    localStorage.setItem("hs-shop-name", shopName.trim());
                    localStorage.setItem("hs-category", category);
                    notice("Shop settings saved.");
                  } catch (e) {
                    notice(readableError(e, hi));
                  }
                }}
              >
                Save changes
              </button>
              <h3>{t("Interface language", "ऐप की भाषा")}</h3>
              <button onClick={changeLang}>
                <Globe2 />
                {hi ? "English में बदलें" : "Switch to हिन्दी"}
              </button>
              <h3>{t("Your business data", "आपका डेटा")}</h3>
              <p>
                {t(
                  "Your ledger, drafts and media are stored in this browser on this device. Live voice and bill processing sends the selected recording, transcript or image to the configured service.",
                  "खाता, ड्राफ़्ट और मीडिया इसी फ़ोन के ब्राउज़र में रहते हैं। लाइव प्रोसेसिंग में चुनी रिकॉर्डिंग, विवरण या फोटो सेवा को भेजी जाती है।",
                )}
              </p>
              <div className="actions">
                {(["csv", "json"] as const).map((k) => (
                  <button
                    key={k}
                    onClick={() =>
                      downloadData(k).catch(() =>
                        notice(
                          "Export failed. Check device storage and retry.",
                        ),
                      )
                    }
                  >
                    <Download />
                    {k === "csv"
                      ? t("Export entries (CSV)", "एंट्री निर्यात (CSV)")
                      : t("Full backup (JSON)", "पूरा बैकअप (JSON)")}
                  </button>
                ))}
              </div>
              <button className="danger" onClick={() => deleteAsk(true)}>
                <Trash2 />
                {t("Delete local business data", "स्थानीय डेटा हटाएँ")}
              </button>
            </div>
          )}
        </main>
      </div>
      {flow && (
        <Modal title={t("Entry", "एंट्री")} close={() => setFlow(null)}>
          <EntryFlow
            initial={flow.d}
            stage={flow.stage}
            customers={customers}
            entries={entries}
            t={t}
            close={() => setFlow(null)}
            notice={notice}
          />
        </Modal>
      )}
      {rem !== null && c && due > 0 && (
        <Modal title="Reminder" close={() => setRem(null)}>
          <div className="flow">
            <h2>{t("Payment reminder", "भुगतान रिमाइंडर")}</h2>
            <label>
              {t("Edit your message", "संदेश बदलें")}
              <textarea
                rows={6}
                value={rem}
                onChange={(e) => setRem(e.target.value)}
              />
            </label>
            <div className="actions">
              <button
                onClick={() =>
                  (navigator.clipboard
                    ? navigator.clipboard.writeText(rem)
                    : Promise.reject()
                  )
                    .then(() => notice(t("Copied", "कॉपी हुआ")))
                    .catch(() =>
                      notice("Select and copy the message manually."),
                    )
                }
              >
                <Copy />
                {t("Copy", "कॉपी")}
              </button>
              <a
                className="primary"
                target="_blank"
                rel="noreferrer"
                href={
                  "https://wa.me/" +
                  c.phone.replace(/\D/g, "") +
                  "?text=" +
                  encodeURIComponent(rem)
                }
              >
                {t("Open WhatsApp", "WhatsApp खोलें")}
                <ArrowUpRight size={18} />
              </a>
            </div>
          </div>
        </Modal>
      )}
      {del && (
        <Modal title="Delete local data" close={() => deleteAsk(false)}>
          <div className="flow">
            <h2>{t("Delete this khata?", "यह खाता हटाएँ?")}</h2>
            <p>
              {t(
                "All entries, customers, history, drafts, photos and recordings on this device will be permanently removed.",
                "इस फ़ोन की सभी एंट्री, ग्राहक, इतिहास, ड्राफ़्ट, फोटो और रिकॉर्डिंग हमेशा के लिए हट जाएँगी।",
              )}
            </p>
            <div className="actions">
              <button onClick={() => deleteAsk(false)}>
                {t("Cancel", "रद्द करें")}
              </button>
              <button
                className="danger"
                onClick={async () => {
                  try {
                    await db.transaction("rw", db.tables, () =>
                      Promise.all(db.tables.map((table) => table.clear())),
                    );
                    deleteAsk(false);
                    notice(
                      t("Local business data deleted", "स्थानीय डेटा हट गया"),
                    );
                  } catch {
                    notice("Deletion failed. Retry.");
                  }
                }}
              >
                {t("Yes, delete all data", "हाँ, सभी डेटा हटाएँ")}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {msg && (
        <div role="status" className="toast">
          {readableError(msg, hi)}
          <button aria-label="Dismiss" onClick={() => notice("")}>
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
