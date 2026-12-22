"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "motion/react";
import {
  ArrowRight,
  Check,
  CircleDot,
  Copy,
  FileVideo,
  Link2,
  MessageCircle,
  Mic,
  MicOff,
  MonitorUp,
  RotateCcw,
  Video,
  VideoOff,
} from "lucide-react";
import { motionValues, readMotionMs } from "@/components/ui/motion";

const steps = [
  { id: "room", label: "Room", icon: Link2, title: "Make a room", detail: "Start a room and get a six-character code." },
  { id: "invite", label: "Invite", icon: Copy, title: "Invite one guest", detail: "Share the code. You approve the person who joins." },
  { id: "call", label: "Call", icon: Video, title: "Talk face to face", detail: "Two people, up to 720p video, with mic and camera controls." },
  { id: "share", label: "Share", icon: MonitorUp, title: "Show your screen", detail: "Share a screen or window while you stay on the call." },
  { id: "chat", label: "Chat", icon: MessageCircle, title: "Keep talking", detail: "Send messages alongside your call." },
  { id: "files", label: "Files", icon: FileVideo, title: "Send a file", detail: "Share pictures and videos in the room chat." },
  { id: "record", label: "Record", icon: CircleDot, title: "Keep the moment", detail: "Save a WebM in your browser or export MP4 in the Windows app." },
];

function PersonTile({ name, image, tone, cameraOn = true, speaking = false, compact = false }) {
  return (
    <div className={`showcase-person-tile ${tone} ${speaking ? "is-speaking" : ""} ${compact ? "is-compact" : ""}`}>
      {cameraOn ? <img className="showcase-character" src={image} alt={`Illustration of ${name}`} /> : <span className="showcase-camera-off"><VideoOff size={19} /> Camera off</span>}
      <span className="showcase-person-name">{name}</span>
      {speaking && <span className="showcase-speaking-label">Speaking</span>}
    </div>
  );
}

function SharedScreen() {
  return (
    <div className="showcase-shared-screen" aria-label="Illustration of a shared screen">
      <div className="showcase-screen-header"><span className="showcase-screen-dots"><i /><i /><i /></span><span>Project notes</span></div>
      <div className="showcase-screen-content">
        <span className="showcase-screen-kicker">TODAY'S IDEAS</span>
        <strong>Let’s make this together.</strong>
        <div className="showcase-note-grid"><span /><span /><span /><span /></div>
        <div className="showcase-note-lines"><i /><i /><i /></div>
      </div>
      <span className="showcase-screen-tag"><MonitorUp size={13} /> Screen sharing</span>
    </div>
  );
}

export default function WorkflowShowcase() {
  const rootRef = useRef(null);
  const visible = useInView(rootRef, { amount: "some" });
  const { scrollYProgress } = useScroll({ target: rootRef, offset: ["start start", "end end"] });
  const smoothScrollProgress = useSpring(scrollYProgress, { stiffness: 55, damping: 28, mass: 1 });
  const reduce = useReducedMotion();
  const [step, setStep] = useState("room");
  const [mode, setMode] = useState("scroll");
  const [layout, setLayout] = useState("side");
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);
  const [fileProgress, setFileProgress] = useState(0);

  useEffect(() => {
    if (!reduce) return;
    setMode("manual");
    setStep("call");
  }, [reduce]);

  useMotionValueEvent(smoothScrollProgress, "change", (progress) => {
    if (mode !== "scroll" || reduce) return;
    const index = Math.max(0, Math.min(steps.length - 1, Math.floor(progress * steps.length)));
    setStep((current) => current === steps[index].id ? current : steps[index].id);
  });

  useEffect(() => {
    if (!visible || mode !== "replay" || reduce) return;
    const index = steps.findIndex((item) => item.id === step);
    if (index === steps.length - 1) {
      setMode("manual");
      return;
    }
    const timer = setTimeout(() => setStep(steps[index + 1].id), readMotionMs("--duration-slow", 400) * 4);
    return () => clearTimeout(timer);
  }, [visible, mode, reduce, step]);

  useEffect(() => {
    if (step !== "files") return;
    if (reduce) {
      setFileProgress(100);
      return;
    }
    setFileProgress(0);
    const beat = readMotionMs("--showcase-transfer-beat", 650);
    const timers = [25, 62, 100].map((value, index) => setTimeout(() => setFileProgress(value), beat * (index + 1)));
    return () => timers.forEach(clearTimeout);
  }, [step, reduce]);

  const active = steps.find((item) => item.id === step);
  const connected = !["room", "invite"].includes(step);
  const select = (id) => {
    setMode("manual");
    setStep(id);
  };
  const replay = () => {
    setStep("room");
    setMode(reduce ? "manual" : "replay");
  };
  const sceneMotion = {
    initial: reduce ? false : { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    exit: reduce ? { opacity: 0 } : { opacity: 0, y: -8 },
    transition: { duration: reduce ? 0 : motionValues.slow, ease: motionValues.smoothOut },
  };

  return (
    <div className="workflow-showcase" id="how" ref={rootRef} data-visible={visible} data-mode={mode} data-reduced-motion={!!reduce}>
      <div className="showcase-sticky">
      <div className="showcase-frame" role="group" aria-label="Interactive preview of a two-person Duo Studio room. Choose a feature in the sidebar to explore it.">
        <div className="showcase-window-bar">
          <span className="showcase-traffic" aria-hidden="true"><i /><i /><i /></span>
          <span className="showcase-window-title">DUO STUDIO <span>·</span> ROOM K7M2XP</span>
          <span className="showcase-preview-label">INTERACTIVE PREVIEW</span>
        </div>
        <div className="showcase-workspace">
          <div className="showcase-main">
            <div className="showcase-stage-header">
              <span className={`showcase-status ${connected ? "connected" : ""}`}><i />{connected ? "In the room" : step === "invite" ? "Waiting for approval" : "Room ready"}</span>
              <span>{active.title}</span>
            </div>

            <div className="showcase-stage">
              <AnimatePresence mode="wait">
                {step === "room" ? (
                  <motion.div key="room" className="showcase-scene showcase-room-scene" {...sceneMotion}>
                    <PersonTile name="Alex" image="/landing/alex.svg" tone="warm" compact />
                    <div className="showcase-room-card">
                      <span className="showcase-overline">YOUR ROOM IS READY</span>
                      <strong>K7M2XP</strong>
                      <p>One code for your one guest.</p>
                      <button type="button" onClick={() => select("invite")}>See the invite <ArrowRight size={14} /></button>
                    </div>
                    <div className="showcase-empty-guest"><span>+</span><small>Waiting for a guest</small></div>
                  </motion.div>
                ) : step === "invite" ? (
                  <motion.div key="invite" className="showcase-scene showcase-invite-scene" {...sceneMotion}>
                    <PersonTile name="Alex" image="/landing/alex.svg" tone="warm" />
                    <div className="showcase-invite-card"><span className="showcase-invite-icon"><Link2 size={17} /></span><strong>Jamie wants to join</strong><small>Room K7M2XP</small><button type="button" onClick={() => select("call")}>Accept <Check size={14} /></button></div>
                    <PersonTile name="Jamie" image="/landing/jamie.svg" tone="cool" />
                  </motion.div>
                ) : (
                  <motion.div key={`${step}-${layout}`} className={`showcase-scene showcase-call-scene ${layout === "pip" && step !== "share" ? "is-pip" : ""} ${step === "share" ? "is-sharing" : ""}`} {...sceneMotion}>
                    {step === "share" ? <SharedScreen /> : <PersonTile name="Alex · You" image="/landing/alex.svg" tone="warm" cameraOn={cameraOn} speaking={micOn && (step === "call" || step === "record")} />}
                    <PersonTile name="Jamie" image="/landing/jamie.svg" tone="cool" compact={step === "share"} speaking={step === "chat"} />
                    {step === "record" && <span className="showcase-record-badge"><i /> REC · saved locally</span>}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="showcase-bottom">
              <div className="showcase-call-controls" aria-label="Preview call controls">
                <button type="button" aria-label={micOn ? "Mute preview microphone" : "Unmute preview microphone"} aria-pressed={!micOn} onClick={() => setMicOn((value) => !value)}>{micOn ? <Mic size={17} /> : <MicOff size={17} />}</button>
                <button type="button" aria-label={cameraOn ? "Turn preview camera off" : "Turn preview camera on"} aria-pressed={!cameraOn} onClick={() => setCameraOn((value) => !value)}>{cameraOn ? <Video size={17} /> : <VideoOff size={17} />}</button>
                <button type="button" aria-label="Preview screen sharing" aria-pressed={step === "share"} onClick={() => select("share")}><MonitorUp size={17} /></button>
                <button type="button" aria-label="Preview chat" aria-pressed={step === "chat"} onClick={() => select("chat")}><MessageCircle size={17} /></button>
                <button type="button" aria-label="Preview recording" aria-pressed={step === "record"} onClick={() => select("record")}><CircleDot size={17} /></button>
              </div>
              <div className="showcase-layouts" role="group" aria-label="Preview call layout">
                <span>LAYOUT</span>
                <button type="button" className={layout === "side" ? "active" : ""} aria-pressed={layout === "side"} onClick={() => { setLayout("side"); select("call"); }}><span className="layout-thumb side" />Side by side</button>
                <button type="button" className={layout === "pip" ? "active" : ""} aria-pressed={layout === "pip"} onClick={() => { setLayout("pip"); select("call"); }}><span className="layout-thumb pip" />Picture in picture</button>
              </div>
            </div>
          </div>

          <div className="showcase-detail" aria-live={mode === "manual" ? "polite" : "off"}>
            <div className="showcase-detail-head"><span className="showcase-overline">INSIDE DUO STUDIO</span><strong>{active.title}</strong><p>{active.detail}</p></div>
            {step === "room" && <div className="showcase-detail-body"><div className="showcase-detail-note"><CircleDot size={17} /><strong>Start a room</strong><small>No account needed.</small></div><div className="showcase-detail-note"><Copy size={17} /><strong>Share the code</strong><small>Invite exactly one guest.</small></div></div>}
            {step === "invite" && <div className="showcase-detail-body"><div className="showcase-chat-bubble outgoing">Join my room: K7M2XP</div><div className="showcase-chat-bubble incoming">I’m here! Let me in?</div><div className="showcase-detail-hint"><Check size={14} /> The host approves the guest.</div></div>}
            {step === "call" && <div className="showcase-detail-body"><div className="showcase-detail-note"><Video size={18} /><strong>Up to 720p video</strong><small>See and hear each other.</small></div><div className="showcase-detail-note"><Mic size={18} /><strong>Mic and camera controls</strong><small>Change them during the call.</small></div></div>}
            {step === "share" && <div className="showcase-detail-body"><div className="showcase-share-tile"><MonitorUp size={23} /><strong>Screen sharing</strong><small>Show a screen or window.</small></div><p className="showcase-detail-muted">Your guest stays in the room while you share.</p></div>}
            {step === "chat" && <div className="showcase-detail-body"><span className="showcase-chat-day">ROOM CHAT</span><div className="showcase-chat-bubble incoming">Can you send that clip?</div><div className="showcase-chat-bubble outgoing">Of course. Sending it now.</div><span className="showcase-chat-compose">Write a message… <ArrowRight size={14} /></span></div>}
            {step === "files" && <div className="showcase-detail-body"><div className="showcase-chat-bubble incoming">Can you send that clip?</div><div className="showcase-file-card"><FileVideo size={20} /><div><strong>studio-clip.mp4</strong><small>{fileProgress === 100 ? "Sent" : `Sending · ${fileProgress}%`}</small></div>{fileProgress === 100 && <Check size={16} />}</div><div className="showcase-file-progress" role="progressbar" aria-label="Preview file transfer" aria-valuemin={0} aria-valuemax={100} aria-valuenow={fileProgress}><span style={{ "--preview-progress": fileProgress / 100 }} /></div></div>}
            {step === "record" && <div className="showcase-detail-body"><div className="showcase-record-card"><CircleDot size={22} /><strong>Record your call</strong><small>Saved on your device.</small></div><div className="showcase-format"><span>Browser</span><strong>WebM</strong></div><div className="showcase-format"><span>Windows app</span><strong>MP4</strong></div></div>}
            <div className="showcase-detail-footer"><span><i />{connected ? "Two people in the room" : "One guest per room"}</span></div>
          </div>

          <nav className="showcase-sidebar" aria-label="Explore Duo Studio features">
            {steps.map(({ id, label, icon: Icon }) => (
              <motion.button type="button" key={id} initial={reduce ? false : { opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: reduce ? 0 : motionValues.fast, delay: reduce ? 0 : steps.findIndex((item) => item.id === id) * motionValues.quick, ease: motionValues.smoothOut }} className={step === id ? "active" : ""} aria-pressed={step === id} onClick={() => select(id)}><Icon size={20} strokeWidth={1.7} /><span>{label}</span></motion.button>
            ))}
          </nav>
        </div>
      </div>

      <div className="showcase-caption"><span><i /> Scroll or choose a feature · demo preview</span><button type="button" onClick={replay}><RotateCcw size={14} /> Replay tour</button></div>
      </div>
    </div>
  );
}
