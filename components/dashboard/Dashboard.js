"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  ChartNoAxesColumn,
  Clapperboard,
  Settings,
  ArrowUpRight,
  Camera,
  Mic,
  Wifi,
  Info,
  FolderOpen,
  Trash2,
  Download,
  Menu,
  X,
} from "lucide-react";
import { Logo, Button, Segmented, Toast } from "@/components/ui";
import { SelectMenu } from "@/components/ui/Dropdown";
import { historyStore } from "@/lib/historyStore";
import { api } from "@/lib/client/duoClient";
import { DOWNLOAD_URL } from "@/lib/brand";
import { readMotionMs } from "@/components/ui/motion";
const empty = {
  totalSeconds: 0,
  sessions: 0,
  filesShared: 0,
  recordedBytes: 0,
  perDay: [],
};
const labelDate = (ms) =>
  new Date(ms).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const hours = (s) => (s / 3600).toFixed(1);
const bytes = (b) => (b / 1024 / 1024).toFixed(1);
function useSettings() {
  const [settings, setSettings] = useState({
    displayName: "",
    cameraId: "",
    micId: "",
  });
  useEffect(() => {
    if (window.duo?.settings) window.duo.settings.get().then(setSettings);
    else setSettings(JSON.parse(localStorage.getItem("duo-settings") || "{}"));
  }, []);
  async function save(key, value) {
    const next = { ...settings, [key]: value };
    setSettings(next);
    if (window.duo?.settings) await window.duo.settings.set(key, value);
    else localStorage.setItem("duo-settings", JSON.stringify(next));
  }
  return [settings, save];
}
export function Shell({ children, pageClass = "" }) {
  const path = usePathname();
  const [navOpen, setNavOpen] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const links = [
    [LayoutDashboard, "Overview", "/dashboard/"],
    [ChartNoAxesColumn, "Usage", "/dashboard/usage/"],
    [Clapperboard, "Recordings", "/dashboard/recordings/"],
    [Settings, "Settings", "/dashboard/settings/"],
  ];
  const activeIndex = Math.max(0, links.findIndex(([, , href]) => path === href || path === href.slice(0, -1)));
  useEffect(() => {
    if (!navOpen) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navOpen]);
  return (
    <div className={`dashboard-shell ${pageClass}`}>
      <aside className={`dashboard-sidebar ${navOpen ? "nav-open" : ""}`}>
        <div className="sidebar-top">
          <a href="/dashboard/">
            <Logo />
          </a>
          <span className="mono">STUDIO</span>
          <button className="dash-nav-trigger" type="button" aria-label="Open dashboard navigation" aria-expanded={navOpen} onClick={() => setNavOpen(true)}><Menu size={20} /></button>
        </div>
        <button className="dash-nav-overlay" type="button" aria-label="Close dashboard navigation" onClick={() => setNavOpen(false)} />
        <nav aria-label="Dashboard navigation" style={{ "--nav-index": hoveredIndex ?? activeIndex }} onMouseLeave={() => setHoveredIndex(null)}>
          <button className="dash-nav-close" type="button" aria-label="Close dashboard navigation" onClick={() => setNavOpen(false)}><X size={19} /></button>
          <span className="mono sidebar-label">WORKSPACE</span>
          <div className="dash-nav-links">
          <span className="dash-nav-indicator" aria-hidden="true" />
          {links.map(([Icon, title, href], index) => (
            <Link
              key={title}
              className={
                path === href || path === href.slice(0, -1) ? "active" : ""
              }
              href={href}
              onPointerEnter={() => setHoveredIndex(index)}
              onFocus={() => setHoveredIndex(index)}
              onClick={() => setNavOpen(false)}
              aria-current={index === activeIndex ? "page" : undefined}
            >
              <Icon size={18} />
              {title}
            </Link>
          ))}
          </div>
        </nav>
        <div className="sidebar-start card">
          <span className="mono">READY TO CONNECT?</span>
          <h3>A room for two.</h3>
          <Button href="/studio/" icon={ArrowUpRight}>
            Start a room
          </Button>
        </div>
      </aside>
      <main className="dashboard-main">{children}</main>
    </div>
  );
}
function Heading({ title, sub }) {
  return (
    <header className="dash-heading">
      <h1>{title}</h1>
      <p>{sub}</p>
    </header>
  );
}
function SessionList({ rows, emptyText = "Your sessions show up here." }) {
  return rows.length ? (
    <div className="session-list">
      {rows.map((r) => (
        <div key={r.id}>
          <div>
            <strong>{r.peerName || "Guest"}</strong>
            <span>
              {r.role === "host" ? "Hosted" : "Joined"} ·{" "}
              {labelDate(r.startedAt)}
            </span>
          </div>
          <span>{Math.round(r.durationSec / 60)} min</span>
        </div>
      ))}
    </div>
  ) : (
    <div className="dash-empty">
      <span>{emptyText}</span>
    </div>
  );
}
export function Overview() {
  const [settings] = useSettings(),
    [summary, setSummary] = useState(empty),
    [rows, setRows] = useState([]),
    [ice, setIce] = useState("Checking…"),
    [version, setVersion] = useState("1.0.0"),
    [devices, setDevices] = useState([]);
  useEffect(() => {
    historyStore.summary(30).then(setSummary);
    historyStore.list(5).then(setRows);
    api
      .ice()
      .then((r) =>
        setIce(
          r.iceServers?.some((s) => JSON.stringify(s.urls).includes("turn:"))
            ? "Relay available"
            : "Direct only",
        ),
      )
      .catch(() => setIce("Unavailable"));
    window.duo?.version?.().then(setVersion);
    navigator.mediaDevices
      ?.enumerateDevices?.()
      .then(setDevices)
      .catch(() => {});
  }, []);
  const camera =
      devices.find((d) => d.deviceId === settings.cameraId)?.label ||
      "Default camera",
    mic =
      devices.find((d) => d.deviceId === settings.micId)?.label ||
      "Default microphone";
  return (
    <Shell pageClass="overview-page">
      <Heading
        title={`Welcome back, ${settings.displayName || "there"}.`}
        sub="Your space for conversations, files and recordings."
      />
      <div className="overview-grid">
        <div className="card setup-card">
          <span className="mono">YOUR SETUP</span>
          <h2>Ready to connect.</h2>
          <div className="setup-lines">
            <span>
              <Camera size={16} />
              {camera}
            </span>
            <span>
              <Mic size={16} />
              {mic}
            </span>
            <span>
              <Wifi size={16} />
              {ice}
            </span>
            <span>
              <Info size={16} />
              App version {version}
            </span>
          </div>
          <div className="setup-actions">
            <Button href="/studio/" variant="yellow">
              Start a room
            </Button>
            <Button href="/dashboard/usage/" variant="white">
              See usage
            </Button>
          </div>
        </div>
        <div className="card dark-card last-card">
          <span className="mono">LAST 30 DAYS</span>
          <div className="last-card-metrics">
            <div><strong>{hours(summary.totalSeconds)}</strong><span>hours live</span></div>
            <div><strong>{summary.sessions}</strong><span>sessions</span></div>
            <div><strong>{summary.filesShared}</strong><span>files shared</span></div>
          </div>
          <div className="last-card-baseline" aria-hidden="true" />
        </div>
      </div>
      <div className="dash-subhead">
        <h2>Recent sessions</h2>
        <a href="/dashboard/usage/">View all</a>
      </div>
      <SessionList rows={rows} emptyText="Your recent sessions will appear here." />
    </Shell>
  );
}
export function Usage() {
  const [days, setDays] = useState(30),
    [data, setData] = useState(empty),
    [rows, setRows] = useState([]),
    [tip, setTip] = useState(-1);
  useEffect(() => {
    historyStore.summary(days).then(setData);
    historyStore.list(200).then(setRows);
  }, [days]);
  const max = Math.max(1, ...data.perDay.map((x) => x.hours));
  const periodStart = new Date();
  periodStart.setHours(0, 0, 0, 0);
  periodStart.setDate(periodStart.getDate() - days + 1);
  const periodRows = rows.filter((row) => row.startedAt >= periodStart.getTime());
  const firstDay = data.perDay[0]?.date;
  const firstDayLabel = firstDay
    ? new Date(`${firstDay}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })
    : "";
  return (
    <Shell pageClass="usage-page">
      <div className="usage-top">
        <Heading title="Usage." sub="How much time you spent together on this device." />
        <Segmented
          yellow
          options={[7, 30, 90].map((n) => ({ label: `${n} days`, value: n }))}
          value={days}
          onChange={setDays}
        />
      </div>
      <div className="stats-grid">
        {[
          ["Hours live", hours(data.totalSeconds), data.sessions ? `${data.sessions} sessions` : "No sessions yet"],
          ["Sessions", data.sessions, `${hours(data.sessions ? data.totalSeconds / data.sessions : 0)} h avg each`],
          ["Files shared", data.filesShared, "Sent and received"],
          ["Recorded", `${Math.round(data.recordedBytes / 1024 / 1024)} MB`, "Saved on this device"],
        ].map(([t, v, detail]) => (
          <div className="card stat-card" key={t}>
            <span>{t}</span>
            <strong>{v}</strong>
            <small>{detail}</small>
          </div>
        ))}
      </div>
      <div className="card dark-card chart-card">
        <div className="chart-head">
          <h2>Hours live per day</h2>
          <span>Hover a bar for details</span>
        </div>
        <div className="bar-chart" role="group" aria-label="Hours live per day">
          {data.perDay.map((d, i) => (
              <button
                key={d.date}
                type="button"
                aria-label={`${d.date}: ${d.hours.toFixed(2)} hours`}
                disabled={!d.hours}
                onFocus={() => setTip(i)}
                onBlur={() => setTip(-1)}
                onMouseEnter={() => setTip(i)}
                onMouseLeave={() => setTip(-1)}
              >
                <span
                  style={{ height: d.hours ? `${Math.max(2, (d.hours / max) * 100)}%` : 0 }}
                />
                {tip === i && (
                  <small>
                    {d.date}
                    <br />
                    {d.hours.toFixed(2)} h
                  </small>
                )}
              </button>
          ))}
        </div>
        <div className="chart-axis"><span>{firstDayLabel}</span><span>Today</span></div>
      </div>
      <div className="card limits-card">
        <div className="limits-head"><h2>Room limits · Duo Studio</h2><a href="/studio/">Start a room <ArrowUpRight size={14} /></a></div>
        <div className="limit-row"><div><span>Guests per room</span><span>1 guest</span></div><progress value="1" max="1" /></div>
        <div className="limit-row"><div><span>Maximum file size</span><span>500 MB browser · 2 GB app</span></div><progress value="1" max="1" /></div>
      </div>
      <div className="dash-subhead">
        <h2>Sessions</h2>
      </div>
      {periodRows.length ? <SessionList rows={periodRows} /> : (
        <div className="usage-sessions-empty">No sessions in this period. Start a room and your sessions will appear here.</div>
      )}
    </Shell>
  );
}
export function Recordings() {
  const [rows, setRows] = useState(null),
    [thumbs, setThumbs] = useState({});
  useEffect(() => {
    if (window.duo?.recordings)
      window.duo.recordings.list().then((items) => {
        setRows(items);
        items.forEach((x) =>
          window.duo.recordings
            .thumbnail(x.id)
            .then((t) => setThumbs((v) => ({ ...v, [x.id]: t })))
            .catch(() => {}),
        );
      });
  }, []);
  async function remove(id) {
    if (!confirm("Move this recording to the Recycle Bin?")) return;
    await window.duo.recordings.delete(id);
    setRows(rows.filter((x) => x.id !== id));
  }
  return (
    <Shell>
      <Heading
        title="Recordings."
        sub="Your exported videos, stored on this device."
      />
      {!rows ? (
        <div className="card recordings-browser">
          <div className="recordings-browser-icon" aria-hidden="true">
            <Clapperboard size={28} />
          </div>
          <div className="recordings-browser-body">
            <h2>Recordings live in the Windows app.</h2>
            <p>
              Browser recordings download directly as WebM files. Your MP4 library
              is available in the Windows app.
            </p>
            <div className="recordings-browser-actions">
              <Button href={DOWNLOAD_URL !== "#download" ? DOWNLOAD_URL : undefined} disabled={DOWNLOAD_URL === "#download"} icon={Download}>
                Download for Windows
              </Button>
              {DOWNLOAD_URL === "#download" && <span>Windows installer not published yet.</span>}
            </div>
          </div>
        </div>
      ) : rows.length ? (
        <div className="recording-grid">
          {rows.map((r) => (
            <div className="card" key={r.id}>
              {thumbs[r.id] ? (
                <img src={thumbs[r.id]} alt="Recording preview" />
              ) : (
                <div className="record-placeholder">
                  <Clapperboard />
                </div>
              )}
              <h3>Duo recording</h3>
              <p>
                {labelDate(r.createdAt)} · {Math.round(r.durationSec / 60)} min
                · {bytes(r.size)} MB
              </p>
              <div>
                <button onClick={() => window.duo.recordings.open(r.id)}>
                  Open
                </button>
                <button onClick={() => window.duo.recordings.reveal(r.id)}>
                  Show in folder
                </button>
                <button
                  onClick={() => remove(r.id)}
                  aria-label="Delete recording"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="dash-empty">
          <Clapperboard size={22} aria-hidden="true" />
          <span>Your MP4 exports show up here.</span>
        </div>
      )}
    </Shell>
  );
}
export function Preferences() {
  const [settings, save] = useSettings(),
    [devices, setDevices] = useState([]),
    [cleared, setCleared] = useState(false);
  useEffect(() => {
    navigator.mediaDevices
      ?.enumerateDevices?.()
      .then(setDevices)
      .catch(() => {});
  }, []);
  async function clear() {
    if (!confirm("Clear session history on this device?")) return;
    await historyStore.clear();
    setCleared(true);
    setTimeout(() => setCleared(false), readMotionMs("--toast-hold", 2200));
  }
  return (
    <Shell>
      <Heading title="Settings." sub="Your preferences stay on this device." />
      <div className="card settings-card">
        <h2>Profile and devices</h2>
        <label>
          Display name
          <input
            value={settings.displayName || ""}
            onChange={(e) => save("displayName", e.target.value.slice(0, 24))}
            maxLength={24}
          />
        </label>
        <div className="device-field">
          <span>Default camera</span>
          <SelectMenu
            label="Default camera"
            value={settings.cameraId || ""}
            onChange={(value) => save("cameraId", value)}
            options={[{ value: "", label: "System default" }, ...devices
              .filter((d) => d.kind === "videoinput")
              .map((d) => ({ value: d.deviceId, label: d.label || "Camera" }))]}
          />
        </div>
        <div className="device-field">
          <span>Default microphone</span>
          <SelectMenu
            label="Default microphone"
            align="right"
            value={settings.micId || ""}
            onChange={(value) => save("micId", value)}
            options={[{ value: "", label: "System default" }, ...devices
              .filter((d) => d.kind === "audioinput")
              .map((d) => ({ value: d.deviceId, label: d.label || "Microphone" }))]}
          />
        </div>
      </div>
      <div className="card settings-card">
        <h2>Session history</h2>
        <p>
          Remove local call history and usage totals. This does not delete
          downloaded files or recordings.
        </p>
        <Button variant="white" onClick={clear} icon={Trash2}>
          Clear history
        </Button>
      </div>
      <Toast open={cleared}>History cleared.</Toast>
    </Shell>
  );
}
