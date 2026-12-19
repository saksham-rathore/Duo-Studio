import test from "node:test";
import assert from "node:assert/strict";
import {
  validateMessage,
  parseMessage,
  chunks,
  CHUNK_SIZE,
  waitForBuffer,
} from "../lib/protocol.js";
import { createRequire } from "node:module";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const require = createRequire(import.meta.url);
const { summarize } = require("../electron/historySummary.cjs");
const { resolveTracked } = require("../electron/recordingPaths.cjs");
test("protocol rejects oversized and malformed messages", () => {
  assert.equal(
    validateMessage({ type: "chat", id: "a", text: "x".repeat(4001) }),
    null,
  );
  assert.equal(
    validateMessage({
      type: "file-offer",
      id: "a",
      name: "x",
      size: 2 * 1024 ** 3 + 1,
      mime: "video/mp4",
    }),
    null,
  );
  assert.equal(parseMessage("{bad"), null);
  assert.equal(
    validateMessage({ type: "chat", id: "a", text: "hello" }).text,
    "hello",
  );
});
test("chunks stay at 16 KB and backpressure waits for low water", async () => {
  const data = new ArrayBuffer(CHUNK_SIZE * 2 + 7);
  assert.deepEqual(
    chunks(data).map((x) => x.byteLength),
    [CHUNK_SIZE, CHUNK_SIZE, 7],
  );
  const listeners = new Map(),
    channel = {
      bufferedAmount: 5 * 1024 ** 2,
      addEventListener: (n, f) => listeners.set(n, f),
      removeEventListener: (n) => listeners.delete(n),
    };
  let done = false;
  const p = waitForBuffer(channel).then(() => {
    done = true;
  });
  await Promise.resolve();
  assert.equal(done, false);
  assert.equal(channel.bufferedAmountLowThreshold, 1024 ** 2);
  listeners.get("bufferedamountlow")();
  await p;
  assert.equal(done, true);
});
test("summary zero fills local calendar days across month boundary", () => {
  const now = new Date(2026, 0, 2, 23, 30),
    start = new Date(2025, 11, 31, 23, 0).getTime();
  const s = summarize(
    [{ startedAt: start, durationSec: 3600, filesSent: 1, filesReceived: 2 }],
    7,
    now,
  );
  assert.equal(s.perDay.length, 7);
  assert.equal(s.perDay.find((d) => d.date === "2025-12-31").hours, 1);
  assert.equal(s.perDay.find((d) => d.date === "2026-01-01").hours, 0);
  assert.equal(s.filesShared, 3);
});
test("recordings resolve only indexed ids, never renderer paths", () => {
  const dir = mkdtempSync(join(tmpdir(), "duo-test-")),
    file = join(dir, "safe.mp4");
  writeFileSync(file, "test");
  const id = "11111111-1111-1111-1111-111111111111";
  try {
    assert.equal(resolveTracked([{ id, path: file }], id).path, file);
    assert.throws(() => resolveTracked([{ id, path: file }], file));
    assert.throws(() =>
      resolveTracked(
        [{ id, path: file }],
        "22222222-2222-2222-2222-222222222222",
      ),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
