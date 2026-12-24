import { describe, it, expect } from "vitest";
import crypto from "crypto";

// Small pure tests for portal security helpers (no DB)
function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

describe("portal invitation security basics", () => {
  it("hashes tokens deterministically and does not equal plaintext", () => {
    const token = "sample-token";
    const a = hashToken(token);
    const b = hashToken(token);
    expect(a).toBe(b);
    expect(a).not.toBe(token);
    expect(a).toHaveLength(64);
  });

  it("different tokens produce different hashes", () => {
    expect(hashToken("a")).not.toBe(hashToken("b"));
  });
});
