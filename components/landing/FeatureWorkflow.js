"use client";

import { useRef } from "react";
import { useInView } from "motion/react";
import {
  Check,
  Copy,
  FileVideo,
  LockKeyhole,
  MessageCircle,
  Mic,
  MonitorUp,
  ShieldCheck,
  Video,
} from "lucide-react";

const audioLevels = [16, 24, 38, 20, 47, 30, 56, 35, 48, 25, 40, 58, 32, 46, 20, 30, 18];

export default function FeatureWorkflow() {
  const sectionRef = useRef(null);
  const visible = useInView(sectionRef, { amount: 0.08 });

  return (
    <section className="feature-workflow container" id="features" ref={sectionRef} data-visible={visible} aria-labelledby="feature-workflow-heading">
      <div className="feature-workflow-heading">
        <span className="eyebrow">FEATURES</span>
        <h2 id="feature-workflow-heading">A whole studio.<br /><span>For just the two of you.</span></h2>
      </div>

      <div className="feature-workflow-grid">
        <article className="fw-card fw-room">
          <div className="fw-copy"><h3>Start a room.<br />Invite one person.</h3><p>Create a room, share its six-character code, and approve your guest.</p></div>
          <div className="fw-room-flow" aria-label="Room ready, code shared, guest approved">
            <div className="fw-code-card"><span>YOUR ROOM CODE</span><strong>K7M2XP</strong><span className="fw-copy-code"><Copy size={13} /> Copy code</span></div>
            <span className="fw-flow-line" aria-hidden="true" />
            <div className="fw-guest-card"><span className="fw-guest-avatar"><img src="/landing/jamie.svg" alt="" /></span><span><strong>Jamie wants to join</strong><small>Waiting for your approval</small></span><span className="fw-accept"><Check size={13} /> Accept</span></div>
          </div>
          <div className="fw-room-footer"><strong>2</strong><span>people in one room<br /><small>No account needed.</small></span></div>
        </article>

        <article className="fw-card fw-video">
          <div className="fw-copy"><h3>Face to face.<br />Screen to screen.</h3><p>Talk on video, then show a screen or window without leaving the call.</p></div>
          <div className="fw-video-preview" aria-hidden="true"><div className="fw-preview-screen"><span><MonitorUp size={12} /> Sharing screen</span><i /><i /><i /></div><div className="fw-preview-person"><img src="/landing/alex.svg" alt="" /></div><span className="fw-preview-quality">UP TO 720P</span></div>
        </article>

        <article className="fw-card fw-guest">
          <span className="fw-card-icon"><Video size={18} /></span>
          <div className="fw-guest-visual" aria-hidden="true"><span><img src="/landing/alex.svg" alt="" /></span><span><img src="/landing/jamie.svg" alt="" /></span></div>
          <div className="fw-copy"><h3>One guest. One good call.</h3><p>Just you and one other person.</p></div>
        </article>

        <article className="fw-card fw-record">
          <span className="fw-record-pill"><i /> REC</span>
          <strong className="fw-record-format">WebM<span> / MP4</span></strong>
          <div className="fw-copy"><h3>Keep the moment.</h3><p>Save WebM in your browser or export MP4 in the Windows app.</p></div>
        </article>

        <article className="fw-card fw-chat">
          <div className="fw-copy"><h3>Chat, then send the clip.</h3><p>Keep the conversation going and share pictures or videos in room chat.</p></div>
          <div className="fw-chat-preview" aria-hidden="true"><span className="fw-message fw-message-in">Can you send that clip?</span><span className="fw-message fw-message-out">Of course. Here it is.</span><span className="fw-file"><FileVideo size={19} /><span><strong>studio-clip.mp4</strong><small>Sent</small></span><Check size={16} /></span></div>
        </article>

        <article className="fw-card fw-audio">
          <span className="fw-card-icon"><Mic size={18} /></span>
          <svg className="fw-waveform" viewBox="0 0 250 64" preserveAspectRatio="none" aria-hidden="true">
            {audioLevels.map((height, index) => <rect key={index} x={index * 15 + 2} y={(64 - height) / 2} width="10" height={height} rx="2" />)}
          </svg>
          <div className="fw-copy"><h3>Sound like you.</h3><p>Echo cancellation and noise suppression help keep your voice clear.</p></div>
        </article>

        <article className="fw-card fw-private">
          <span className="fw-card-icon"><ShieldCheck size={18} /></span>
          <div className="fw-private-preview" aria-hidden="true"><span>YOU</span><i /><LockKeyhole size={17} /><i /><span>GUEST</span></div>
          <div className="fw-copy"><h3>Direct when possible.</h3><p>WebRTC connects your devices directly when the network allows it.</p></div>
        </article>

        <article className="fw-card fw-layout">
          <div className="fw-copy"><h3>Find your view.</h3><p>Switch between side by side and picture in picture layouts.</p></div>
          <div className="fw-layout-preview" aria-hidden="true"><span className="fw-layout-side"><i /><i /></span><span className="fw-layout-pip"><i /></span><span className="fw-layout-focus" /></div>
          <div className="fw-layout-labels"><span>Side by side</span><span>Picture in picture</span></div>
        </article>

        <article className="fw-card fw-status">
          <div className="fw-copy"><h3>Know where you are.</h3><p>From a ready room to a connected call, every step has a clear status.</p></div>
          <div className="fw-status-preview" aria-label="Room ready, waiting for approval, in the room, recording"><span><i /> Room ready</span><span><i /> Waiting for approval</span><span><i /> In the room</span><span><i /> Recording</span></div>
        </article>

        <div className="fw-access"><span className="fw-card-icon"><MessageCircle size={17} /></span><div><strong>Join from a browser or the Windows app.</strong><p>One room code is all your guest needs.</p></div><span className="fw-access-tag">BROWSER + WINDOWS</span></div>
      </div>
      <p className="fw-privacy" id="privacy"><strong>Direct when possible.</strong> A small introducer helps your devices find each other. Your call, chat, and files then travel over a direct WebRTC connection when the network allows it.</p>
    </section>
  );
}
