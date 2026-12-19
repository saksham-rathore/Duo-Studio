// Frontend helper: talks to the /api routes and wires up WebRTC.
// Works in the browser and inside Electron. Import it only from client components.
const API = process.env.NEXT_PUBLIC_API_BASE || "";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers["X-Room-Token"] = token;
  const res = await fetch(API + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    throw Object.assign(new Error(data.error || "Request failed"), {
      status: res.status,
    });
  return data;
}

export const api = {
  createRoom: () => call("/api/rooms", { method: "POST" }),
  join: (code, name) =>
    call(`/api/rooms/${code}/join`, { method: "POST", body: { name } }),
  state: (code, role, token) =>
    call(`/api/rooms/${code}/state?role=${role}`, { token }),
  decide: (code, token, accept) =>
    call(`/api/rooms/${code}/decision`, {
      method: "POST",
      body: { accept },
      token,
    }),
  send: (code, role, token, type, payload) =>
    call(`/api/rooms/${code}/signal`, {
      method: "POST",
      body: { role, type, payload },
      token,
    }),
  poll: (code, role, token, since) =>
    call(`/api/rooms/${code}/signal?role=${role}&since=${since}`, { token }),
  leave: (code, role, token) =>
    call(`/api/rooms/${code}/leave`, { method: "POST", body: { role }, token }),
  ice: () => call("/api/ice"),
};

/** Host: resolves with the guest's name when someone asks to join. */
export async function waitForGuest(code, token, signal) {
  while (!signal?.aborted) {
    const s = await api.state(code, "host", token);
    if (s.state === "pending") return s.guestName;
    await sleep(2000);
  }
}

/** Guest: resolves 'active' (accepted) or 'rejected'. */
export async function waitForDecision(code, token, signal) {
  while (!signal?.aborted) {
    const s = await api.state(code, "guest", token);
    if (s.state === "active" || s.state === "rejected") return s.state;
    await sleep(1500);
  }
}

/**
 * One WebRTC connection between host and guest.
 * Call start() on both sides AFTER the host has accepted the guest.
 * The host creates the offer and the data channel (chat + files).
 */
export class DuoConnection {
  constructor({
    role,
    code,
    token,
    stream,
    onRemoteStream,
    onChannel,
    onState,
  }) {
    Object.assign(this, {
      role,
      code,
      token,
      stream,
      onRemoteStream,
      onChannel,
      onState,
    });
    this.cursor = 0;
    this.pending = [];
    this.closed = false;
  }

  async start() {
    const { iceServers } = await api.ice();
    const pc = (this.pc = new RTCPeerConnection({ iceServers }));
    this.stream?.getTracks().forEach((t) => pc.addTrack(t, this.stream));
    pc.ontrack = (e) => this.onRemoteStream?.(e.streams[0]);
    pc.onicecandidate = (e) => e.candidate && this.send("ice", e.candidate);
    pc.ondatachannel = (e) => this.useChannel(e.channel);
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") this.everConnected = true;
      this.onState?.(pc.connectionState);
      // Keep signaling alive so an ICE restart can recover without changing the API.
    };
    if (this.role === "host") {
      this.useChannel(pc.createDataChannel("duo", { ordered: true }));
      await pc.setLocalDescription(await pc.createOffer());
      await this.send("offer", pc.localDescription);
    }
    this.loop();
  }

  useChannel(ch) {
    ch.binaryType = "arraybuffer";
    this.channel = ch;
    this.onChannel?.(ch);
  }

  send(type, payload) {
    return api
      .send(this.code, this.role, this.token, type, payload)
      .catch(() => {});
  }

  async loop() {
    const started = Date.now();
    while (!this.closed) {
      if (this.pc.connectionState === "connected") {
        await sleep(1000);
        continue;
      }
      if (
        !this.everConnected &&
        Date.now() - started > 90000 &&
        !this.timedOut
      ) {
        this.timedOut = true;
        this.onState?.("failed");
      }
      try {
        const { messages, cursor } = await api.poll(
          this.code,
          this.role,
          this.token,
          this.cursor,
        );
        this.cursor = cursor;
        for (const m of messages) await this.handle(m);
      } catch (e) {
        if (e.status === 404 || e.status === 403) return this.close();
      }
      await sleep(1000);
    }
  }

  async handle({ type, payload }) {
    const pc = this.pc;
    if (type === "offer") {
      await pc.setRemoteDescription(payload);
      await this.flush();
      await pc.setLocalDescription(await pc.createAnswer());
      await this.send("answer", pc.localDescription);
    } else if (type === "answer") {
      await pc.setRemoteDescription(payload);
      await this.flush();
    } else if (type === "ice") {
      if (pc.remoteDescription)
        await pc.addIceCandidate(payload).catch(() => {});
      else this.pending.push(payload);
    } else if (type === "bye") {
      this.close();
    }
  }

  async flush() {
    for (const c of this.pending.splice(0))
      await this.pc.addIceCandidate(c).catch(() => {});
  }

  async restartIce() {
    if (this.closed || !this.pc) return;
    this.pc.restartIce();
    await this.pc.setLocalDescription(
      await this.pc.createOffer({ iceRestart: true }),
    );
    await this.send("offer", this.pc.localDescription);
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.pc?.close();
    api.leave(this.code, this.role, this.token).catch(() => {});
    this.onState?.("closed");
  }
}
