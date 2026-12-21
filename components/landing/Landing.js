"use client";
import { useEffect, useId, useRef, useState } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  AnimatePresence,
} from "motion/react";
import {
  ArrowUpRight,
  Video,
  MonitorUp,
  MessageCircle,
  CircleDot,
  LockKeyhole,
  ShieldCheck,
  Menu,
  X,
  Download,
  Copy,
  Play,
  RotateCcw,
  Mic2,
  Image,
  CircleHelp,
  ArrowRight,
  ChevronDown,
  Star,
} from "lucide-react";
import {
  Button,
  Logo,
  Badge,
  SectionHeading,
  Accordion,
  IconChip,
} from "@/components/ui";
import { BRAND, DOWNLOAD_URL } from "@/lib/brand";

const GITHUB_URL = "https://github.com/saksham-rathore/Duo-Studio";
const HAS_INSTALLER_URL = DOWNLOAD_URL !== "#download";
const WINDOWS_DOWNLOAD_URL = HAS_INSTALLER_URL
  ? DOWNLOAD_URL
  : `${GITHUB_URL}/releases`;

function DownloadMenu({ variant = "black" }) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const id = useId();
  const rootRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div className="download-menu" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`button button-${variant} download-toggle`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
      >
        <Download size={17} aria-hidden="true" />
        Download
        <ChevronDown
          size={15}
          className={`download-chevron ${open ? "open" : ""}`}
          aria-hidden="true"
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={id}
            className="download-popover"
            initial={reduce ? false : { opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? {} : { opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: reduce ? 0 : 0.2 }}
          >
            <a
              href={WINDOWS_DOWNLOAD_URL}
              className="download-option"
              onClick={() => setOpen(false)}
              target={HAS_INSTALLER_URL ? undefined : "_blank"}
              rel={HAS_INSTALLER_URL ? undefined : "noopener noreferrer"}
            >
              <span className="download-platform-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <rect x="2" y="2" width="9" height="9" />
                  <rect x="13" y="2" width="9" height="9" />
                  <rect x="2" y="13" width="9" height="9" />
                  <rect x="13" y="13" width="9" height="9" />
                </svg>
              </span>
              <span className="download-option-copy">
                <strong>
                  {HAS_INSTALLER_URL ? "Download for Windows" : "View Windows releases"}
                </strong>
                <small>
                  {HAS_INSTALLER_URL ? "Windows 10 or later" : "No installer published yet"}
                </small>
              </span>
              {HAS_INSTALLER_URL ? (
                <Download size={17} aria-hidden="true" />
              ) : (
                <ArrowUpRight size={17} aria-hidden="true" />
              )}
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function useLoop(count, ms) {
  const ref = useRef(null),
    visible = useInView(ref, { amount: 0.2 }),
    reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!visible || reduce) return;
    const timer = setInterval(() => setStep((s) => (s + 1) % count), ms);
    return () => clearInterval(timer);
  }, [visible, reduce, count, ms]);
  return { ref, step: reduce ? count - 1 : step, visible, reduce, setStep };
}
const reveal = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
};
function Avatar({ color = "#e8b84a", second = false }) {
  return (
    <svg className="avatar" viewBox="0 0 180 180" aria-hidden="true">
      <circle cx="90" cy="90" r="87" fill={second ? "#8279a4" : "#a0b9a2"} />
      <path d="M23 168c5-41 35-60 67-60s62 19 67 60" fill={color} />
      <ellipse
        cx="90"
        cy="79"
        rx="34"
        ry="40"
        fill={second ? "#e6b8a0" : "#d7a98c"}
      />
      <path
        d={
          second
            ? "M52 75c1-39 16-47 39-47 33 0 44 21 38 48-11-20-27-21-47-24-8 12-19 19-30 23"
            : "M55 69c0-28 13-42 36-42 29 0 39 20 34 45-6-14-18-16-30-24-10 13-23 20-40 21"
        }
        fill={second ? "#2b2437" : "#35291e"}
      />
      <circle cx="78" cy="82" r="2" fill="#2b211d" />
      <circle cx="102" cy="82" r="2" fill="#2b211d" />
      <path
        d="M81 100q9 7 18 0"
        fill="none"
        stroke="#7d5446"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
function Navbar() {
  const [open, setOpen] = useState(false);
  return (
    <nav className="landing-nav container" aria-label="Main navigation">
      <a href="/" aria-label={`${BRAND} home`}>
        <Logo />
      </a>
      <div className={`nav-links ${open ? "open" : ""}`}>
        {[
          ["Features", "#features"],
          ["How it works", "#how"],
          ["FAQ", "#faq"],
          ["Privacy", "#privacy"],
        ].map(([t, h]) => (
          <a key={t} href={h} onClick={() => setOpen(false)}>
            {t}
          </a>
        ))}
      </div>
      <div className="nav-actions">
        <a
          href={GITHUB_URL}
          className="github-star-link"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Star size={15} aria-hidden="true" /> Star on GitHub
        </a>
        <DownloadMenu />
      </div>
      <button
        className="nav-menu"
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
    </nav>
  );
}
function AppMockup() {
  const { ref, step, reduce, visible } = useLoop(4, 3000);
  const status = ["Connecting", "Ready", "Live", "Live"][step];
  return (
    <div
      ref={ref}
      className="mock-window"
      data-visible={visible}
      aria-label={`Animated preview of the ${BRAND} call interface`}
    >
      <div className="window-top">
        <div className="window-dots">
          <i />
          <i />
          <i />
        </div>
        <span className="mono">{BRAND.toUpperCase()} · ROOM K7M2XP</span>
        <Badge tone={status === "Live" ? "live" : "ok"}>{status}</Badge>
      </div>
      <div className="mock-stage">
        <motion.div
          layout={!reduce}
          className={`mock-video one ${step === 2 ? "pip-base" : ""}`}
          transition={{ duration: 0.65 }}
        >
          <Avatar />
          <span className="mock-name">You (Alex)</span>
        </motion.div>
        <motion.div
          layout={!reduce}
          className={`mock-video two ${step === 2 ? "pip-small" : ""} ${step === 3 ? "screen" : ""}`}
          transition={{ duration: 0.65 }}
        >
          {step === 3 ? (
            <div className="mock-code">
              <div>const together = true;</div>
              <div>connect(peer);</div>
              <div>share(screen);</div>
              <span className="cursor">↖</span>
            </div>
          ) : (
            <Avatar second color="#bdb4d8" />
          )}
          <span className="mock-name">
            {step === 3 ? "Screen share" : "Jamie"}
          </span>
        </motion.div>
        <AnimatePresence>
          {step >= 2 && (
            <motion.div
              className="mock-chat"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              Looks great! ✨
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="mock-bottom">
        <div className="mock-control">
          <Mic2 size={16} />
          <Video size={16} />
          <MonitorUp size={16} />
          <MessageCircle size={16} />
        </div>
        <div className="layout-thumbs">
          {["▣", "▤", "▥"].map((s, i) => (
            <span className={step === i + 1 ? "selected" : ""} key={i}>
              {s}
            </span>
          ))}
        </div>
        <span className="mono mock-rec">
          <i />
          REC {step >= 2 ? "00:12" : "00:00"}
        </span>
      </div>
    </div>
  );
}
function Hero() {
  return (
    <section className="hero container">
      <motion.div {...reveal}>
        <span className="eyebrow">ONE ROOM · TWO PEOPLE · EVERY TOOL</span>
        <h1>
          Call, share{" "}
          <IconChip>
            <Video />
          </IconChip>{" "}
          and record.
          <br />
          <span className="hero-heading-secondary">Just the two of you.</span>
        </h1>
        <p>
          Drop into a room together. Talk face to face, share your screen and
          files, and keep the moments that matter.
        </p>
        <div className="hero-actions">
          <DownloadMenu />
          <Button
            href={GITHUB_URL}
            variant="gray"
            icon={Star}
            target="_blank"
            rel="noopener noreferrer"
          >
            Star on GitHub
          </Button>
        </div>
        <span className="mono hero-caption">
          FREE · NO ACCOUNT · WINDOWS 10+
        </span>
      </motion.div>
      <AppMockup />
    </section>
  );
}
function P2PDiagram() {
  const { ref, step, reduce, setStep, visible } = useLoop(3, 3600);
  const phase = reduce ? 2 : step;
  return (
    <section className="section container" id="privacy" ref={ref}>
      <SectionHeading
        eyebrow="01 · HOW WE CONNECT"
        first="Direct when"
        second="possible."
        sub="A small introducer helps your devices find each other. Your call, chat, and files then travel over a direct WebRTC connection when the network allows it."
      />
      <div className="diagram-card">
        <div className="diagram-visual">
          <svg
            viewBox="0 0 700 280"
            role="img"
            aria-label="Two devices connect through an introducer, then communicate directly"
          >
            <path
              d="M125 205L350 55L575 205"
              fill="none"
              stroke="#c9c9c9"
              strokeWidth="2"
              strokeDasharray="5 8"
            />
            <motion.path
              d="M125 205L575 205"
              fill="none"
              stroke="#111"
              strokeWidth="4"
              initial={{ pathLength: reduce ? 1 : 0 }}
              animate={{ pathLength: phase === 2 ? 1 : 0 }}
              transition={{ duration: reduce ? 0 : 1 }}
            />
            <circle
              cx="350"
              cy="55"
              r="35"
              fill={phase === 2 ? "#e8e8e8" : "#f6c343"}
            />
            <text x="350" y="61" textAnchor="middle" fontSize="12">
              INTRO
            </text>
            <rect x="67" y="167" width="116" height="75" rx="18" fill="#111" />
            <rect x="517" y="167" width="116" height="75" rx="18" fill="#111" />
            <text
              x="125"
              y="212"
              textAnchor="middle"
              fill="white"
              fontSize="14"
            >
              YOU
            </text>
            <text
              x="575"
              y="212"
              textAnchor="middle"
              fill="white"
              fontSize="14"
            >
              THEM
            </text>
            {phase < 2 ? (
              <>
                <circle cx="230" cy="135" r="9" fill="#e06c9f" />
                <circle cx="470" cy="135" r="9" fill="#7a6cf0" />
              </>
            ) : (
              <>
                <circle cx="260" cy="205" r="9" fill="#e06c9f" />
                <circle cx="350" cy="205" r="9" fill="#7a6cf0" />
                <circle cx="440" cy="205" r="9" fill="#3fd0a8" />
              </>
            )}
            {phase === 2 && visible && !reduce && (
              <>
                <motion.circle
                  cy="205"
                  r="6"
                  fill="#e06c9f"
                  animate={{ cx: [180, 520] }}
                  transition={{
                    duration: 2.5,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                />
                <motion.circle
                  cy="205"
                  r="6"
                  fill="#3fd0a8"
                  animate={{ cx: [520, 180] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                />
              </>
            )}
          </svg>
          <div className="diagram-chips">
            <span>Encrypted in transit</span>
            <span>Direct when possible</span>
            <span>No account</span>
          </div>
        </div>
        <div className="diagram-steps">
          {[
            "Share a six-character room code",
            "The introducer exchanges connection details",
            "Your devices connect directly",
          ].map((t, i) => (
            <div key={t} className={phase === i ? "active" : ""}>
              <span className="mono">0{i + 1}</span>
              <strong>{t}</strong>
            </div>
          ))}
          <button type="button" onClick={() => setStep(0)}>
            <RotateCcw size={15} /> Replay
          </button>
        </div>
      </div>
    </section>
  );
}
function ShareRecordPanels() {
  const { ref, step, visible } = useLoop(4, 2400);
  return (
    <section className="section container" ref={ref} data-visible={visible}>
      <SectionHeading
        eyebrow="02 · ALL IN ONE ROOM"
        first="Share anything."
        second="Record the moment."
        sub="Send pictures and videos in chat. Save a call as WebM in your browser or export it as MP4 in the Windows app."
      />
      <div className="share-grid">
        <div className="share-panel">
          <div className="panel-label">
            <MessageCircle size={17} /> CHAT AND FILES
          </div>
          <div className="chat-demo">
            <div className="bubble other">Can you send that clip?</div>
            <div className="bubble self">Of course — here it is.</div>
            <motion.div
              className="file-demo"
              animate={{ opacity: step > 0 ? 1 : 0, y: step > 0 ? 0 : 12 }}
            >
              <div className="file-thumb">
                <Image size={28} />
              </div>
              <div>
                <strong>studio-clip.mp4</strong>
                <small>
                  {step > 2 ? "Ready to download" : "Sending securely…"}
                </small>
              </div>
              <span>{step > 2 ? "✓" : `${Math.min(100, step * 45)}%`}</span>
            </motion.div>
          </div>
        </div>
        <div className="share-panel recording-panel">
          <div className="panel-label">
            <CircleDot size={17} /> RECORDING
          </div>
          <div className="rec-display">
            <div className="rec-dot" />
            <span className="mono">{step > 2 ? "00:12:48" : "00:00:12"}</span>
            <div className="rec-wave">
              {Array.from({ length: 21 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    height: `${15 + ((i * 13) % 34)}px`,
                    background: ["#e8b84a", "#e06c9f", "#7a6cf0", "#3fd0a8"][
                      i % 4
                    ],
                  }}
                />
              ))}
            </div>
          </div>
          <div className="export-demo">
            <strong>{step > 2 ? "MP4 ready" : "Exporting MP4"}</strong>
            <div className="progress">
              <motion.i animate={{ width: step > 2 ? "100%" : "45%" }} />
            </div>
            <small>Windows app: MP4 · Browser: WebM</small>
          </div>
        </div>
      </div>
    </section>
  );
}
const features = [
  [Video, "HD video call", "Face-to-face at up to 720p."],
  [MonitorUp, "Screen sharing", "Show exactly what you see."],
  [MessageCircle, "Chat and files", "Keep the conversation moving."],
  [CircleDot, "Record your call", "WebM in your browser; MP4 in the Windows app."],
  [LockKeyhole, "Private by design", "Peer-to-peer media and data."],
  [ShieldCheck, "No account needed", "A room code is all you need."],
  [Copy, "One guest per room", "Just you and one other person."],
  [
    ShieldCheck,
    "Recover interrupted recordings",
    "The Windows app can export saved recording chunks.",
  ],
  [
    Download,
    "Browser or Windows",
    "Join from the web or use the desktop app.",
  ],
];
function Bento() {
  return (
    <section className="section container" id="features">
      <SectionHeading
        eyebrow="03 · THE TOOLKIT"
        first="A whole studio."
        second="For two."
      />
      <div className="bento">
        <div className="bento-card bento-dark">
          <span className="big-two">2</span>
          <h3>
            people.
            <br />
            That’s the point.
          </h3>
          <p>Focused calls with room for exactly one guest.</p>
        </div>
        {features.map(([Icon, title, desc]) => (
          <motion.div
            whileHover={{ y: -2 }}
            transition={{ duration: 0.2 }}
            className="bento-card"
            key={title}
          >
            <Icon size={27} strokeWidth={1.6} />
            <h3>{title}</h3>
            <p>{desc}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
function How() {
  return (
    <section className="section container" id="how">
      <SectionHeading
        eyebrow="04 · THREE STEPS"
        first="Start in seconds."
        second="Stay for the conversation."
      />
      <div className="how-grid">
        {[
          [CircleDot, "Start a room", "Enter your name and create a room."],
          [
            Copy,
            "Share the code",
            "Send the six-character code to your guest.",
          ],
          [
            Video,
            "Make it yours",
            "Approve them, then talk, share, and record.",
          ],
        ].map(([Icon, t, d], i) => (
          <div className="how-step" key={t}>
            <span className="mono">0{i + 1}</span>
            <div className="how-icon">
              <Icon size={26} />
            </div>
            <h3>{t}</h3>
            <p>{d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
const faqs = [
  [
    "Which Windows versions are supported?",
    "The Windows app supports Windows 10 and later. You can also use a supported modern browser.",
  ],
  [
    "Does my guest need to install anything?",
    "No. Your guest can join from a browser with the room code.",
  ],
  [
    "Is it really free?",
    `Yes. ${BRAND} requires no account or payment. If you host your own deployment, free-tier limits may apply.`,
  ],
  [
    "Is my video stored anywhere?",
    "Calls travel through WebRTC. The signaling server exchanges connection details, not recordings. A recording is saved locally only when you start one. Optional TURN relays may carry encrypted media when a direct route is unavailable.",
  ],
  [
    "How many people can join?",
    "One host and one guest. Rooms are intentionally limited to two people.",
  ],
  [
    "Can I record?",
    "Yes. Browser recordings are saved as WebM files. The Windows app can export MP4 files. Let your guest know before recording.",
  ],
  [
    "Why might a call fail to connect?",
    "Some restrictive networks block direct WebRTC connections. Configure an optional TURN relay for those cases, or try another network.",
  ],
];
function Faq() {
  return (
    <section className="section container faq-section" id="faq">
      <SectionHeading
        eyebrow="05 · GOOD TO KNOW"
        first="A few answers."
        second="Before you begin."
      />
      <Accordion items={faqs} />
    </section>
  );
}
function Footer() {
  return (
    <footer className="footer" id="download">
      <div className="container">
        <div className="final-cta">
          <span className="eyebrow">READY WHEN YOU ARE</span>
          <h2>
            Make room for
            <br />
            <span className="tone">one more.</span>
          </h2>
          <Button href="/studio/" icon={ArrowRight}>
            Open in browser
          </Button>
        </div>
        <div className="footer-grid">
          <div>
            <Logo />
            <p>One room. Two people. Everything you need.</p>
          </div>
          <div>
            <span className="mono">PRODUCT</span>
            <a href="/studio/">Open in browser</a>
            <a
              href={WINDOWS_DOWNLOAD_URL}
              target={HAS_INSTALLER_URL ? undefined : "_blank"}
              rel={HAS_INSTALLER_URL ? undefined : "noopener noreferrer"}
            >
              {HAS_INSTALLER_URL ? "Download for Windows" : "Windows releases"}
            </a>
            <a href="/dashboard/">Dashboard</a>
          </div>
          <div>
            <span className="mono">RESOURCES</span>
            <a href="#features">Features</a>
            <a href="#faq">FAQ</a>
            <a href="#privacy">Privacy</a>
          </div>
          <div>
            <span className="mono">PROJECT</span>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub ↗
            </a>
            <span className="mono">VERSION 1.0.0</span>
          </div>
        </div>
        <div className="footer-word" aria-hidden="true">
          {BRAND}
        </div>
      </div>
    </footer>
  );
}
export default function Landing() {
  useEffect(() => {
    if (window.duo?.isElectron) window.location.replace("/dashboard/");
  }, []);
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <P2PDiagram />
        <ShareRecordPanels />
        <Bento />
        <How />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
