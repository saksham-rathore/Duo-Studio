"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  LayoutGrid,
  CircleDot,
  PhoneOff,
  MessageCircle,
  Send,
  Paperclip,
  Copy,
  ArrowLeft,
  Check,
  X,
  Download,
} from "lucide-react";
import {
  api,
  waitForGuest,
  waitForDecision,
  DuoConnection,
} from "@/lib/client/duoClient";
import { BRAND } from "@/lib/brand";
import { historyStore } from "@/lib/historyStore";
import {
  parseMessage,
  validateMessage,
  chunks,
  waitForBuffer,
  BROWSER_FILE_LIMIT,
  DESKTOP_FILE_LIMIT,
} from "@/lib/protocol";
import { Button, Logo, Badge, Segmented, Toast } from "@/components/ui";
import { SelectMenu } from "@/components/ui/Dropdown";
import { motionValues, readMotionMs } from "@/components/ui/motion";

const mediaConstraints = (cameraId, micId) => ({
  video: {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    frameRate: { ideal: 30 },
    ...(cameraId ? { deviceId: { exact: cameraId } } : {}),
  },
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    ...(micId ? { deviceId: { exact: micId } } : {}),
  },
});
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export default function Studio() {
  const reduce = useReducedMotion();
  const [name, setName] = useState(""),
    [code, setCode] = useState(""),
    [cameraId, setCameraId] = useState(""),
    [micId, setMicId] = useState(""),
    [devices, setDevices] = useState([]),
    [previewError, setPreviewError] = useState("");
  const [room, setRoom] = useState(null),
    [pending, setPending] = useState(""),
    [status, setStatus] = useState("Lobby"),
    [error, setError] = useState(""),
    [remote, setRemote] = useState(null),
    [peerName, setPeerName] = useState("");
  const [micOn, setMicOn] = useState(true),
    [cameraOn, setCameraOn] = useState(true),
    [sharing, setSharing] = useState(false),
    [layout, setLayout] = useState("side"),
    [chatOpen, setChatOpen] = useState(false),
    [chatMounted, setChatMounted] = useState(false),
    [messages, setMessages] = useState([]),
    [draft, setDraft] = useState(""),
    [transfers, setTransfers] = useState([]),
    [recording, setRecording] = useState(false),
    [recSeconds, setRecSeconds] = useState(0),
    [sourceList, setSourceList] = useState(null),
    [sourceClosing, setSourceClosing] = useState(false),
    [copied, setCopied] = useState(false),
    [recoverable, setRecoverable] = useState([]);
  const localVideo = useRef(null),
    remoteVideo = useRef(null),
    localStream = useRef(null),
    remoteStream = useRef(null),
    screenStream = useRef(null),
    conn = useRef(null),
    channel = useRef(null),
    abort = useRef(null),
    roomRef = useRef(null),
    layoutRef = useRef("side"),
    outgoing = useRef(null),
    incoming = useRef(null),
    recorder = useRef(null),
    chunkQueue = useRef(Promise.resolve()),
    recordCleanup = useRef(null),
    started = useRef(null),
    counts = useRef({
      sent: 0,
      received: 0,
      recorded: false,
      recordedBytes: 0,
    }),
    leaving = useRef(false),
    remoteRecord = useRef(false);
  useEffect(() => {
    setCode(location.hash.slice(1).toLowerCase());
    window.duo?.settings
      ?.get()
      .then((s) => {
        setName(s.displayName || "");
        setCameraId(s.cameraId || "");
        setMicId(s.micId || "");
      })
      .catch(() => {});
    window.duo?.rec
      ?.recoverable()
      .then(setRecoverable)
      .catch(() => {});
    return () => {
      abort.current?.abort();
      localStream.current?.getTracks().forEach((t) => t.stop());
      screenStream.current?.getTracks().forEach((t) => t.stop());
      conn.current?.close();
      recordCleanup.current?.();
    };
  }, []);
  useEffect(() => {
    if (localVideo.current && localStream.current)
      localVideo.current.srcObject = localStream.current;
  }, [room, status]);
  useEffect(() => {
    if (remoteVideo.current)
      remoteVideo.current.srcObject = remoteStream.current;
  }, [remote, layout]);
  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setRecSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [recording]);
  useEffect(() => {
    if (chatOpen) return;
    const timer = setTimeout(() => setChatMounted(false), readMotionMs("--panel-close-dur", 350));
    return () => clearTimeout(timer);
  }, [chatOpen]);
  useEffect(() => {
    if (!sourceList) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeSourceList();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sourceList]);
  function toggleChat() {
    if (chatOpen) {
      setChatOpen(false);
      return;
    }
    setChatMounted(true);
    requestAnimationFrame(() => setChatOpen(true));
  }
  function closeSourceList() {
    setSourceClosing(true);
    setTimeout(() => {
      setSourceList(null);
      setSourceClosing(false);
    }, readMotionMs("--modal-close-dur", 150));
  }
  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(`${location.origin}/studio/#${room.code}`);
      setCopied(true);
      setTimeout(() => setCopied(false), readMotionMs("--toast-hold", 2200));
    } catch {
      setError("Could not copy the invite link.");
    }
  }
  async function preview() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(
        mediaConstraints(cameraId, micId),
      );
      localStream.current?.getTracks().forEach((t) => t.stop());
      localStream.current = stream;
      setPreviewError("");
      setDevices(await navigator.mediaDevices.enumerateDevices());
      if (localVideo.current) localVideo.current.srcObject = stream;
      return stream;
    } catch (e) {
      setPreviewError(
        e.name === "NotAllowedError"
          ? "Allow camera and microphone access in your browser, then try again."
          : "Could not open your camera or microphone. Check the selected devices.",
      );
      throw e;
    }
  }
  useEffect(() => {
    preview().catch(() => {});
  }, [cameraId, micId]);
  function send(x) {
    if (channel.current?.readyState === "open" && validateMessage(x))
      channel.current.send(JSON.stringify(x));
  }
  function updateTransfer(id, patch) {
    setTransfers((rows) => {
      const i = rows.findIndex((x) => x.id === id);
      return i < 0
        ? [...rows, { id, ...patch }]
        : rows.map((x) => (x.id === id ? { ...x, ...patch } : x));
    });
  }
  async function receiveMessage(ev) {
    if (typeof ev.data !== "string") {
      const rx = incoming.current;
      if (!rx || !rx.accepted) return;
      const buf =
        ev.data instanceof ArrayBuffer ? ev.data : await ev.data.arrayBuffer();
      rx.received += buf.byteLength;
      if (buf.byteLength > 16384 || rx.received > rx.size) {
        send({ type: "file-cancel", id: rx.id });
        if (rx.writeId) window.duo.files.cancel(rx.writeId);
        incoming.current = null;
        return;
      }
      if (rx.writeId) window.duo.files.write(rx.writeId, buf);
      else rx.parts.push(buf);
      updateTransfer(rx.id, {
        progress: Math.round((rx.received / rx.size) * 100),
      });
      return;
    }
    const m = parseMessage(ev.data);
    if (!m) return;
    if (m.type === "hello") setPeerName(m.name);
    if (m.type === "chat")
      setMessages((rows) => [...rows, { ...m, own: false }]);
    if (m.type === "rec-state") {
      remoteRecord.current = m.active;
      setRecording(m.active || !!recorder.current);
    }
    if (m.type === "file-offer") {
      if (incoming.current || outgoing.current) {
        send({ type: "file-reject", id: m.id });
        return;
      }
      incoming.current = { ...m, received: 0, parts: [], accepted: false };
      updateTransfer(m.id, {
        ...m,
        direction: "incoming",
        progress: 0,
        status: "offered",
      });
    }
    if (m.type === "file-accept" && outgoing.current?.id === m.id) {
      outgoing.current.accepted = true;
      sendFile(outgoing.current).catch((e) => {
        updateTransfer(m.id, { status: e.message });
        outgoing.current = null;
      });
    }
    if (m.type === "file-reject" || m.type === "file-cancel") {
      if (outgoing.current?.id === m.id) {
        if (outgoing.current.compressedId)
          window.duo?.media
            .releaseCompressed(outgoing.current.compressedId)
            .catch(() => {});
        outgoing.current = null;
      }
      if (incoming.current?.id === m.id) {
        if (incoming.current.writeId)
          window.duo?.files.cancel(incoming.current.writeId);
        incoming.current = null;
      }
      updateTransfer(m.id, { status: "Cancelled" });
    }
    if (m.type === "file-done" && incoming.current?.id === m.id) {
      const rx = incoming.current;
      incoming.current = null;
      if (!rx.accepted || rx.received !== rx.size) {
        updateTransfer(m.id, { status: "Incomplete" });
        return;
      }
      if (rx.writeId) {
        const saved = await window.duo.files.close(rx.writeId);
        updateTransfer(m.id, {
          status: rx.risky
            ? "Saved — review before opening"
            : "Saved to Downloads/DuoStudio",
          savedPath: saved.path,
        });
      } else {
        const blob = new Blob(rx.parts, {
            type: rx.mime || "application/octet-stream",
          }),
          url = URL.createObjectURL(blob);
        updateTransfer(m.id, {
          status: "Ready to download",
          url,
          mime: rx.mime,
        });
      }
      counts.current.received++;
    }
  }
  function useChannel(ch) {
    channel.current = ch;
    ch.binaryType = "arraybuffer";
    ch.onmessage = receiveMessage;
    ch.onopen = () =>
      send({ type: "hello", name: name.trim().slice(0, 24) || "Guest" });
    ch.onclose = () => {
      channel.current = null;
    };
  }
  function connect(role, roomCode, token, stream) {
    const c = new DuoConnection({
      role,
      code: roomCode,
      token,
      stream,
      onRemoteStream: (s) => {
        remoteStream.current = s;
        setRemote(s);
      },
      onChannel: useChannel,
      onState: (s) => {
        setStatus(
          s === "connected"
            ? "Live"
            : s === "disconnected"
              ? "Reconnecting"
              : s === "failed"
                ? "Failed"
                : s === "closed"
                  ? "Closed"
                  : "Connecting",
        );
        if (s === "connected" && !started.current) started.current = Date.now();
        if (s === "disconnected")
          setTimeout(() => {
            if (c.pc?.connectionState === "disconnected")
              c.restartIce().catch(() => {});
          }, 5000);
      },
    });
    conn.current = c;
    c.start().catch((e) => setError(e.message));
  }
  async function create() {
    setError("");
    try {
      const stream = localStream.current || (await preview());
      const r = await api.createRoom();
      const next = { code: r.code, token: r.hostToken, role: "host" };
      roomRef.current = next;
      setRoom(next);
      setStatus("Ready");
      location.hash = r.code;
      abort.current = new AbortController();
      waitForGuest(r.code, r.hostToken, abort.current.signal)
        .then((n) => {
          if (n) setPending(n);
        })
        .catch((e) => setError(e.message));
    } catch (e) {
      setError(e.message);
      return false;
    }
  }
  async function join() {
    setError("");
    const c = code.trim().toLowerCase();
    if (!/^[a-z2-9]{6}$/.test(c)) {
      setError("Enter a valid six-character room code.");
      return false;
    }
    try {
      const stream = localStream.current || (await preview());
      const r = await api.join(c, name.trim() || "Guest");
      const next = { code: c, token: r.guestToken, role: "guest" };
      roomRef.current = next;
      setRoom(next);
      setStatus("Waiting for approval");
      location.hash = c;
      abort.current = new AbortController();
      const decision = await waitForDecision(
        c,
        r.guestToken,
        abort.current.signal,
      );
      if (decision === "rejected") {
        setStatus("Rejected");
        return;
      }
      if (decision === "active") connect("guest", c, r.guestToken, stream);
    } catch (e) {
      setError(
        e.status === 404 ? "Room not found. Check the code." : e.message,
      );
      setStatus("Lobby");
      return false;
    }
  }
  async function decide(accept) {
    const r = roomRef.current;
    try {
      await api.decide(r.code, r.token, accept);
      setPending("");
      if (accept) connect("host", r.code, r.token, localStream.current);
      else {
        abort.current = new AbortController();
        waitForGuest(r.code, r.token, abort.current.signal).then((n) => {
          if (n) setPending(n);
        });
      }
    } catch (e) {
      setError(e.message);
    }
  }
  async function leave() {
    if (leaving.current) return;
    leaving.current = true;
    abort.current?.abort();
    if (recorder.current) await stopRecord();
    screenStream.current?.getTracks().forEach((t) => t.stop());
    conn.current?.close();
    if (started.current) {
      const end = Date.now();
      await historyStore
        .add({
          startedAt: started.current,
          endedAt: end,
          durationSec: Math.floor((end - started.current) / 1000),
          peerName,
          role: roomRef.current.role,
          filesSent: counts.current.sent,
          filesReceived: counts.current.received,
          recorded: counts.current.recorded,
          recordedBytes: counts.current.recordedBytes,
        })
        .catch(() => {});
    }
    localStream.current?.getTracks().forEach((t) => t.stop());
    localStream.current = null;
    roomRef.current = null;
    setRoom(null);
    setRemote(null);
    setStatus("Lobby");
    setRecording(false);
    started.current = null;
    location.hash = "";
    leaving.current = false;
    preview().catch(() => {});
  }
  function toggleTrack(kind) {
    const track = localStream.current?.getTracks().find((t) => t.kind === kind);
    if (!track) return;
    track.enabled = !track.enabled;
    if (kind === "audio") setMicOn(track.enabled);
    else setCameraOn(track.enabled);
  }
  async function share(sourceId) {
    try {
      if (sourceId) window.duo.screens.select(sourceId);
      if (sourceList) closeSourceList();
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      const track = stream.getVideoTracks()[0];
      track.contentHint = "detail";
      screenStream.current = stream;
      const sender = conn.current?.pc
        ?.getSenders()
        .find((s) => s.track?.kind === "video");
      if (sender) {
        await sender.replaceTrack(track);
        const p = sender.getParameters();
        if (p.encodings?.length) {
          p.encodings[0].maxBitrate = 3000000;
          await sender.setParameters(p).catch(() => {});
        }
      }
      if (localVideo.current) localVideo.current.srcObject = stream;
      track.onended = () => stopShare();
      setSharing(true);
    } catch (e) {
      setError("Screen sharing was cancelled or unavailable.");
    }
  }
  async function stopShare() {
    const sender = conn.current?.pc
      ?.getSenders()
      .find((s) => s.track?.kind === "video");
    const camera = localStream.current?.getVideoTracks()[0];
    if (sender && camera) await sender.replaceTrack(camera).catch(() => {});
    screenStream.current?.getTracks().forEach((t) => t.stop());
    screenStream.current = null;
    if (localVideo.current) localVideo.current.srcObject = localStream.current;
    setSharing(false);
  }
  async function pickShare() {
    if (sharing) return stopShare();
    if (window.duo?.screens) {
      setSourceClosing(false);
      setSourceList(await window.duo.screens.list());
      return;
    }
    share();
  }
  function sendChat(e) {
    e.preventDefault();
    const text = draft.trim().slice(0, 4000);
    if (!text) return;
    const m = { type: "chat", id: crypto.randomUUID(), text };
    send(m);
    setMessages((rows) => [...rows, { ...m, own: true }]);
    setDraft("");
  }
  async function offerFile(file) {
    if (!file || outgoing.current) return;
    const max = window.duo?.isElectron
      ? DESKTOP_FILE_LIMIT
      : BROWSER_FILE_LIMIT;
    if (file.size > max) {
      setError("File is too large for this device.");
      return;
    }
    let compressedId = null,
      size = file.size,
      fileName = file.name,
      mime = file.type || "application/octet-stream";
    try {
      if (
        window.duo?.media?.compressForSend &&
        file.type.startsWith("video/") &&
        file.size > 50 * 1024 * 1024 &&
        confirm("Compress this video before sending?")
      ) {
        setError("Compressing video…");
        const result = await window.duo.media.compressForSend(
          window.duo.files.pathFor(file),
        );
        compressedId = result.id;
        size = result.size;
        fileName = file.name.replace(/\.[^.]+$/, "") + ".mp4";
        mime = "video/mp4";
        setError("");
      }
      const id = crypto.randomUUID();
      outgoing.current = { id, file, compressedId, size, accepted: false };
      updateTransfer(id, {
        id,
        name: fileName,
        size,
        direction: "outgoing",
        progress: 0,
        status: "Waiting for acceptance",
      });
      send({
        type: "file-offer",
        id,
        name: fileName.slice(0, 120),
        size,
        mime,
      });
    } catch (e) {
      setError("Compression failed: " + e.message);
    }
  }
  async function sendFile(job) {
    let offset = 0;
    while (offset < job.size && outgoing.current === job) {
      await waitForBuffer(channel.current);
      const data = job.compressedId
        ? await window.duo.media.readCompressed(job.compressedId, offset)
        : await job.file.slice(offset, offset + 16384).arrayBuffer();
      channel.current.send(data);
      offset += data.byteLength;
      updateTransfer(job.id, {
        progress: Math.round((offset / job.size) * 100),
        status: "Sending",
      });
    }
    if (job.compressedId)
      window.duo.media.releaseCompressed(job.compressedId).catch(() => {});
    if (outgoing.current === job) {
      send({ type: "file-done", id: job.id });
      updateTransfer(job.id, { progress: 100, status: "Sent" });
      counts.current.sent++;
      outgoing.current = null;
    }
  }
  async function acceptFile(id) {
    const rx = incoming.current;
    if (!rx || rx.id !== id) return;
    if (
      rx.size >
      (window.duo?.isElectron ? DESKTOP_FILE_LIMIT : BROWSER_FILE_LIMIT)
    ) {
      send({ type: "file-reject", id });
      incoming.current = null;
      return;
    }
    if (window.duo?.files) {
      const r = await window.duo.files.openWrite({
        name: rx.name,
        size: rx.size,
      });
      rx.writeId = r.id;
      rx.risky = r.risky;
    }
    rx.accepted = true;
    send({ type: "file-accept", id });
    updateTransfer(id, { status: "Receiving" });
  }
  function rejectFile(id) {
    send({ type: "file-reject", id });
    incoming.current = null;
    updateTransfer(id, { status: "Rejected" });
  }
  async function startRecord() {
    if (!remoteStream.current || !localStream.current) return;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d");
      const audio = new AudioContext(),
        dest = audio.createMediaStreamDestination();
      for (const stream of [localStream.current, remoteStream.current]) {
        if (stream.getAudioTracks().length)
          audio.createMediaStreamSource(stream).connect(dest);
      }
      let active = true;
      const draw = () => {
        if (!active) return;
        ctx.fillStyle = "#171717";
        ctx.fillRect(0, 0, 1280, 720);
        const v1 = localVideo.current,
          v2 = remoteVideo.current;
        if (layoutRef.current === "pip") {
          if (v2?.readyState >= 2) ctx.drawImage(v2, 0, 0, 1280, 720);
          if (v1?.readyState >= 2) ctx.drawImage(v1, 950, 520, 300, 169);
        } else {
          if (v1?.readyState >= 2) ctx.drawImage(v1, 0, 0, 635, 720);
          if (v2?.readyState >= 2) ctx.drawImage(v2, 645, 0, 635, 720);
        }
        requestAnimationFrame(draw);
      };
      draw();
      const stream = new MediaStream([
        ...canvas.captureStream(30).getVideoTracks(),
        ...dest.stream.getAudioTracks(),
      ]);
      const mime = [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
      ].find(MediaRecorder.isTypeSupported);
      const rec = new MediaRecorder(
        stream,
        mime ? { mimeType: mime } : undefined,
      );
      const parts = [];
      if (window.duo?.rec) await window.duo.rec.start();
      rec.ondataavailable = (e) => {
        if (!e.data.size) return;
        chunkQueue.current = chunkQueue.current.then(async () => {
          counts.current.recordedBytes += e.data.size;
          if (window.duo?.rec) window.duo.rec.chunk(await e.data.arrayBuffer());
          else parts.push(e.data);
        });
      };
      rec.onstop = async () => {
        await chunkQueue.current;
        active = false;
        audio.close();
        stream.getTracks().forEach((t) => t.stop());
        if (window.duo?.rec) {
          try {
            const path = await window.duo.rec.stop();
            await window.duo.rec.exportMp4(path);
          } catch (e) {
            setError(e.message);
          }
        } else
          downloadBlob(
            new Blob(parts, { type: mime || "video/webm" }),
            `duo-${Date.now()}.webm`,
          );
      };
      recorder.current = rec;
      recordCleanup.current = () => {
        active = false;
        audio.close().catch(() => {});
      };
      rec.start(1000);
      counts.current.recorded = true;
      setRecording(true);
      setRecSeconds(0);
      send({ type: "rec-state", active: true });
    } catch (e) {
      setError("Recording could not start: " + e.message);
    }
  }
  async function stopRecord() {
    const rec = recorder.current;
    if (!rec) return;
    recorder.current = null;
    rec.stop();
    setRecording(remoteRecord.current);
    send({ type: "rec-state", active: false });
  }
  async function recover(item, discard = false) {
    try {
      if (discard) {
        if (!confirm("Discard this recoverable recording?")) return;
        await window.duo.rec.discard(item.path);
      } else await window.duo.rec.exportMp4(item.path);
      setRecoverable((rows) => rows.filter((x) => x.path !== item.path));
    } catch (e) {
      setError(e.message);
      return false;
    }
  }
  const ready = channel.current?.readyState === "open";
  const noticeMotion = {
    layout: reduce ? false : "position",
    initial: reduce ? false : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    exit: reduce ? { opacity: 0 } : { opacity: 0, y: -8, transition: { duration: motionValues.fast, ease: motionValues.smoothOut } },
    transition: { duration: reduce ? 0 : motionValues.medium, ease: motionValues.smoothOut },
  };
  return (
    <main className="studio-shell" data-room={Boolean(room)}>
      <header className="studio-header">
        <a href="/dashboard/">
          <Logo />
        </a>
        <a href="/dashboard/" className="studio-back">
          <ArrowLeft size={16} /> Dashboard
        </a>
      </header>
      {!room ? (
        <div className="lobby container">
          <div>
            <span className="eyebrow">YOUR ROOM FOR TWO</span>
            <h1>
              <span className="lobby-headline-line">Make space for</span>
              <span className="lobby-headline-line">the conversation.</span>
            </h1>
            <p className="muted">
              Start a room or join someone else. Your camera preview stays on
              this device.
            </p>
            <div className="lobby-form">
              <label htmlFor="lobby-name">Your name</label>
              <div className="lobby-action-row">
                <input
                  id="lobby-name"
                  value={name}
                  onChange={(e) => setName(e.target.value.slice(0, 24))}
                  placeholder="Your name"
                  maxLength={24}
                />
                <Button onClick={create}>Start a room</Button>
              </div>
              <div className="lobby-action-row">
                <input
                  aria-label="Six-character room code"
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.toLowerCase().slice(0, 6))
                  }
                  placeholder="Room code"
                  maxLength={6}
                />
                <Button variant="gray" onClick={join}>
                  Join
                </Button>
              </div>
              {error && (
                <p role="alert" className="form-error">
                  {error}
                </p>
              )}
              {recoverable.length > 0 && (
                <div className="recovery-list">
                  <strong>Recoverable recordings</strong>
                  {recoverable.map((item) => (
                    <div key={item.path}>
                      <span>{new Date(item.mtime).toLocaleString()}</span>
                      <Button onClick={() => recover(item)}>Export MP4</Button>
                      <button onClick={() => recover(item, true)}>
                        Discard
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="lobby-preview card">
            <video ref={localVideo} autoPlay muted playsInline />
            <span className="mono">CAMERA PREVIEW</span>
            {previewError && <p role="alert">{previewError}</p>}
            <div className="device-fields">
              <div className="device-field">
                <span>Camera</span>
                <SelectMenu
                  label="Camera"
                  value={cameraId}
                  onChange={setCameraId}
                  options={[{ value: "", label: "Default camera" }, ...devices
                    .filter((d) => d.kind === "videoinput")
                    .map((d) => ({ value: d.deviceId, label: d.label || "Camera" }))]}
                />
              </div>
              <div className="device-field">
                <span>Microphone</span>
                <SelectMenu
                  label="Microphone"
                  align="right"
                  value={micId}
                  onChange={setMicId}
                  options={[{ value: "", label: "Default microphone" }, ...devices
                    .filter((d) => d.kind === "audioinput")
                    .map((d) => ({ value: d.deviceId, label: d.label || "Microphone" }))]}
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="room-shell">
          <div className="room-top">
            <div>
              <span className="mono">ROOM {room.code.toUpperCase()}</span>
              <Badge
                tone={
                  status === "Live"
                    ? "live"
                    : status === "Reconnecting"
                      ? "reconnecting"
                      : "ok"
                }
              >
                {status}
              </Badge>
            </div>
            {room.role === "host" && (
              <button
                onClick={copyInvite}
              >
                <Copy size={16} /> Copy invite link
              </button>
            )}
          </div>
          <div className="notice-stack" aria-live="polite">
          <AnimatePresence initial={false}>
          {recording && (
            <motion.div className="record-banner" role="status" key="recording" {...noticeMotion}>
              <CircleDot size={14} /> Recording in progress{" "}
              {recSeconds
                ? `· ${Math.floor(recSeconds / 60)}:${String(recSeconds % 60).padStart(2, "0")}`
                : ""}
            </motion.div>
          )}
          {pending && (
            <motion.div className="approval" role="alert" key="pending" {...noticeMotion}>
              <strong>{pending} wants to join</strong>
              <Button
                variant="yellow"
                onClick={() => decide(true)}
                icon={Check}
              >
                Accept
              </Button>
              <Button variant="gray" onClick={() => decide(false)} icon={X}>
                Reject
              </Button>
            </motion.div>
          )}
          {status === "Rejected" && (
            <motion.div className="approval" key="rejected" {...noticeMotion}>
              The host declined your request.{" "}
              <Button onClick={leave}>Back to lobby</Button>
            </motion.div>
          )}
          {status === "Failed" && (
            <motion.div className="approval" key="failed" {...noticeMotion}>
              Connection failed.{" "}
              <Button onClick={() => conn.current?.restartIce?.()}>
                Reconnect
              </Button>
              <Button variant="gray" onClick={leave}>
                Leave
              </Button>
            </motion.div>
          )}
          {error && (
            <motion.p role="alert" className="form-error notice-error" key="error" {...noticeMotion}>
              {error}
            </motion.p>
          )}
          </AnimatePresence>
          </div>
          <div className={`room-content ${chatMounted ? "with-chat" : ""}`}>
            <div className={`video-stage ${layout === "pip" ? "pip" : ""}`}>
              <div className="video-tile">
                <video ref={localVideo} autoPlay muted playsInline />
                <span>{name || "You"} · You</span>
              </div>
              <div className="video-tile remote">
                <video ref={remoteVideo} autoPlay playsInline />
                <span>{peerName || "Guest"}</span>
                {!remote && (
                  <div className="video-placeholder">
                    {status === "Waiting for approval"
                      ? "Waiting for host…"
                      : room.role === "host"
                        ? "Waiting for your guest…"
                        : "Connecting…"}
                  </div>
                )}
              </div>
            </div>
            {chatMounted && (
              <aside className="chat-panel t-panel-slide" data-open={chatOpen} aria-hidden={!chatOpen} inert={!chatOpen} aria-label="Chat and files">
                <div className="chat-head">
                  <strong>Chat & files</strong>
                  <button
                    aria-label="Close chat"
                    onClick={() => setChatOpen(false)}
                  >
                    <X size={17} />
                  </button>
                </div>
                <div className="chat-messages" aria-live="polite">
                  {messages.map((m) => (
                    <div
                      className={`chat-line ${m.own ? "own" : ""}`}
                      key={m.id}
                    >
                      {m.text}
                    </div>
                  ))}
                  {transfers.map((t) => (
                    <div className="transfer" key={t.id}>
                      <strong>{t.name}</strong>
                      <span>
                        {t.status} · {t.progress}%
                      </span>
                      <div className="t-progress" role="progressbar" aria-label={`${t.name} transfer progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={t.progress}>
                        <div className="t-progress-fill" style={{ "--value": t.progress / 100 }} />
                      </div>
                      {t.status === "offered" && (
                        <div>
                          <button onClick={() => acceptFile(t.id)}>
                            Accept
                          </button>
                          <button onClick={() => rejectFile(t.id)}>
                            Reject
                          </button>
                        </div>
                      )}
                      {t.url && t.mime?.startsWith("image/") && (
                        <img
                          className="transfer-preview"
                          src={t.url}
                          alt={t.name}
                        />
                      )}{" "}
                      {t.url && t.mime?.startsWith("video/") && (
                        <video
                          className="transfer-preview"
                          src={t.url}
                          controls
                          preload="metadata"
                        />
                      )}{" "}
                      {t.url && (
                        <a href={t.url} download={t.name}>
                          <Download size={14} /> Download
                        </a>
                      )}
                      {[
                        "Sending",
                        "Receiving",
                        "Waiting for acceptance",
                      ].includes(t.status) && (
                        <button
                          onClick={() => {
                            send({ type: "file-cancel", id: t.id });
                            if (outgoing.current?.compressedId)
                              window.duo?.media
                                .releaseCompressed(
                                  outgoing.current.compressedId,
                                )
                                .catch(() => {});
                            outgoing.current = null;
                            if (incoming.current?.id === t.id) {
                              if (incoming.current.writeId)
                                window.duo?.files.cancel(
                                  incoming.current.writeId,
                                );
                              incoming.current = null;
                            }
                            updateTransfer(t.id, { status: "Cancelled" });
                          }}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <form onSubmit={sendChat} className="chat-compose">
                  <label className="attach" title="Send file">
                    <Paperclip size={18} />
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={(e) => {
                        offerFile(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                      disabled={!ready}
                    />
                  </label>
                  <input
                    aria-label="Message"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Write a message…"
                    maxLength={4000}
                  />
                  <button aria-label="Send message" disabled={!ready}>
                    <Send size={17} />
                  </button>
                </form>
              </aside>
            )}
          </div>
          <div className="control-bar">
            <button
              aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
              aria-pressed={!micOn}
              onClick={() => toggleTrack("audio")}
            >
              <span className="t-icon-swap" data-state={micOn ? "a" : "b"} aria-hidden="true"><span className="t-icon" data-icon="a"><Mic /></span><span className="t-icon" data-icon="b"><MicOff /></span></span>
            </button>
            <button
              aria-label={cameraOn ? "Turn camera off" : "Turn camera on"}
              aria-pressed={!cameraOn}
              onClick={() => toggleTrack("video")}
            >
              <span className="t-icon-swap" data-state={cameraOn ? "a" : "b"} aria-hidden="true"><span className="t-icon" data-icon="a"><Video /></span><span className="t-icon" data-icon="b"><VideoOff /></span></span>
            </button>
            <button
              aria-label={sharing ? "Stop screen share" : "Share screen"}
              aria-pressed={sharing}
              onClick={pickShare}
            >
              <MonitorUp />
            </button>
            <button
              aria-label={layout === "side" ? "Switch to picture-in-picture layout" : "Switch to side-by-side layout"}
              aria-pressed={layout === "pip"}
              onClick={() =>
                setLayout((v) => {
                  const next = v === "side" ? "pip" : "side";
                  layoutRef.current = next;
                  return next;
                })
              }
            >
              <LayoutGrid />
            </button>
            <button
              aria-label={recording ? "Stop recording" : "Start recording"}
              aria-pressed={recording}
              onClick={recorder.current ? stopRecord : startRecord}
              disabled={!remote}
            >
              <CircleDot />
            </button>
            <button
              aria-label="Toggle chat"
              aria-pressed={chatOpen}
              onClick={toggleChat}
            >
              <MessageCircle />
            </button>
            <button className="leave" aria-label="Leave room" onClick={leave}>
              <PhoneOff />
            </button>
          </div>
        </div>
      )}
      {sourceList && (
        <div
          className={`source-modal ${sourceClosing ? "is-closing" : "is-open"}`}
          role="dialog"
          aria-modal="true"
          aria-label="Choose screen or window"
          onClick={(event) => { if (event.target === event.currentTarget) closeSourceList(); }}
        >
          <div className="card">
            <h2>Choose what to share</h2>
            <div className="source-grid">
              {sourceList.map((s, index) => (
                <button key={s.id} autoFocus={index === 0} onClick={() => share(s.id)}>
                  <img src={s.thumb} alt="" />
                  <span>{s.name}</span>
                </button>
              ))}
            </div>
            <Button variant="gray" onClick={closeSourceList}>
              Cancel
            </Button>
          </div>
        </div>
      )}
      <Toast open={copied}>Invite link copied</Toast>
    </main>
  );
}
