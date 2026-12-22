"use client";
import { useEffect, useId, useRef, useState } from "react";
import { motion, useInView, useReducedMotion, AnimatePresence } from "motion/react";
import {
  Menu,
  X,
  Download,
  ChevronDown,
  Github,
  Star,
} from "lucide-react";
import {
  Button,
  Logo,
  Accordion,
} from "@/components/ui";
import { BRAND, DOWNLOAD_URL } from "@/lib/brand";
import { motionValues, readMotionMs } from "@/components/ui/motion";
import WorkflowShowcase from "@/components/landing/WorkflowShowcase";
import FeatureWorkflow from "@/components/landing/FeatureWorkflow";

const GITHUB_URL = "https://github.com/saksham-rathore/Duo-Studio";
const HAS_INSTALLER_URL = DOWNLOAD_URL !== "#download";
const WINDOWS_DOWNLOAD_URL = HAS_INSTALLER_URL ? "/api/download/windows" : undefined;

function DownloadMenu({ variant = "black" }) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const id = useId();
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const DownloadOption = HAS_INSTALLER_URL ? "a" : "button";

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
            transition={{ duration: reduce ? 0 : motionValues.fast, ease: motionValues.smoothOut }}
          >
            <DownloadOption
              href={WINDOWS_DOWNLOAD_URL}
              type={HAS_INSTALLER_URL ? undefined : "button"}
              disabled={!HAS_INSTALLER_URL}
              className="download-option"
              onClick={() => setOpen(false)}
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
                  Download for Windows
                </strong>
                <small>
                  {HAS_INSTALLER_URL ? "Windows 10 or later" : "Installer not published yet"}
                </small>
              </span>
              <Download size={17} aria-hidden="true" />
            </DownloadOption>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const reveal = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: motionValues.slow, ease: motionValues.smoothOut },
};
const heroWords = ["call", "share", "record"];
function Navbar() {
  const [open, setOpen] = useState(false);
  return (
    <nav className="landing-nav container" aria-label="Main navigation">
      <div className="nav-leading">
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
      </div>
      <div className="nav-actions">
        <a
          href={GITHUB_URL}
          className="github-star-link"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Github size={15} aria-hidden="true" /> GitHub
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
function Hero() {
  const headingRef = useRef(null);
  const headingVisible = useInView(headingRef, { amount: "some" });
  const reduce = useReducedMotion();
  const [wordIndex, setWordIndex] = useState(0);

  useEffect(() => {
    if (!headingVisible || reduce) return;
    const timer = setInterval(() => setWordIndex((index) => (index + 1) % heroWords.length), readMotionMs("--duration-slow", 400) * 7);
    return () => clearInterval(timer);
  }, [headingVisible, reduce]);

  const activeWord = heroWords[wordIndex];

  return (
    <section className="hero container">
      <motion.div {...reveal}>
        <span className="eyebrow">ONE ROOM · TWO PEOPLE · EVERY TOOL</span>
        <h1 className="hero-animated-heading" ref={headingRef} aria-label="Together, we call, share, and record.">
          <motion.span className="hero-heading-lead" aria-hidden="true" layout="position" transition={{ layout: { duration: reduce ? 0 : motionValues.fast, ease: motionValues.smoothOut } }}>Together, we</motion.span>
          <motion.span className="hero-word-shell" aria-hidden="true" layout="position" transition={{ layout: { duration: reduce ? 0 : motionValues.fast, ease: motionValues.smoothOut } }}>
            <span className="hero-word-measure">{activeWord}.</span>
            <AnimatePresence mode="sync" initial={false}>
              <motion.span
                key={activeWord}
                className="hero-word"
                initial={reduce ? false : { opacity: 0, y: "45%" }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? {} : { opacity: 0, y: "-45%" }}
                transition={{ duration: reduce ? 0 : motionValues.fast, ease: motionValues.smoothOut }}
              >
                {activeWord}<span className="hero-word-stop">.</span>
              </motion.span>
            </AnimatePresence>
          </motion.span>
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
      <WorkflowShowcase />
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
    <section className="section container faq-section" id="faq" aria-labelledby="faq-heading">
      <div className="faq-intro">
        <span className="eyebrow">GOOD TO KNOW</span>
        <h2 id="faq-heading">Frequently Asked</h2>
        <p>Everything you need to know before starting a room together.</p>
      </div>
      <Accordion items={faqs} />
      <p className="faq-contact">Still curious? <a href={`${GITHUB_URL}/issues`} target="_blank" rel="noopener noreferrer">Ask on GitHub</a></p>
    </section>
  );
}
function Footer() {
  return (
    <footer className="footer" id="download">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Logo />
            <p>One room. Two people. Call, share, and record together.</p>
            <Button
              href={WINDOWS_DOWNLOAD_URL}
              disabled={!HAS_INSTALLER_URL}
              icon={Download}
              className="footer-download"
            >
              Download for Windows
            </Button>
            <span className="footer-version">VERSION 1.0.0 · WINDOWS 10+</span>
            {!HAS_INSTALLER_URL && <span className="footer-availability">Installer not published yet</span>}
          </div>
          <div>
            <strong>Product</strong>
            <a href="/studio/">Open in browser</a>
            <a href="/dashboard/">Dashboard</a>
            <a href="#features">Features</a>
          </div>
          <div>
            <strong>Resources</strong>
            <a href="#faq">FAQ</a>
            <a href="#privacy">Privacy</a>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">Source code</a>
          </div>
          <div>
            <strong>Project</strong>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub ↗
            </a>
            <a href="/studio/">Start a room</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 {BRAND}. All rights reserved.</span>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" aria-label="Duo Studio on GitHub">
            <Github size={18} aria-hidden="true" />
          </a>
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
        <FeatureWorkflow />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
