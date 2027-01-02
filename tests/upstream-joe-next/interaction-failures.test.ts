import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BOOKMARKS_KEY,
  BOOKMARKS_MAX,
  readBookmarks,
  toggleBookmark,
} from "../../src/scripts/features/bookmarks-store.ts";

class MemoryStorage {
  values = new Map<string, string>();
  failWrites = false;
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) {
    if (this.failWrites) throw new Error("storage unavailable");
    this.values.set(key, value);
  }
}

describe("upvote interaction failure and repeat contract", () => {
  it("blocks concurrent requests for the same target before calling Halo", () => {
    const source = readFileSync("src/scripts/features/upvote.ts", "utf8");
    assert.match(source, /const pendingUpvotes = new Set<string>\(\)/);
    assert.match(source, /if \(pendingUpvotes\.has\(requestKey\)\) return false/);
    assert.match(source, /pendingUpvotes\.add\(requestKey\)/);
    assert.match(source, /finally \{\s*pendingUpvotes\.delete\(requestKey\)/);
  });

  it("persists a like only after a successful HTTP response", () => {
    const source = readFileSync("src/scripts/features/upvote.ts", "utf8");
    assert.match(source, /if \(!res\.ok\) throw new Error\(String\(res\.status\)\)/);
    assert.ok(source.indexOf("if (!res.ok)") < source.indexOf("setWithExpiry("));
    assert.match(source, /catch \{\s*notify\.error\("点赞失败，请稍后再试"\)/);
  });

  it("prevents another request after the target has been recorded as liked", () => {
    const source = readFileSync("src/scripts/features/upvote.ts", "utf8");
    assert.match(source, /if \(hasUpvoted\(target\)\)[\s\S]*?return false/);
  });
});

describe("bookmark storage behavior", () => {
  it("toggles one item on and off without creating duplicates", () => {
    const storage = new MemoryStorage();
    const post = { id: "post-1", href: "/archives/post-1", title: "Post 1" };
    assert.deepEqual(toggleBookmark(post, "https://example.com", storage), { ok: true, saved: true });
    assert.deepEqual(toggleBookmark(post, "https://example.com", storage), { ok: true, saved: false });
    assert.deepEqual(readBookmarks("https://example.com", storage), []);
  });

  it("rejects external URLs and reports storage failures", () => {
    const storage = new MemoryStorage();
    assert.deepEqual(
      toggleBookmark({ id: "external", href: "https://other.example/post", title: "External" }, "https://example.com", storage),
      { ok: false, reason: "invalid" },
    );
    storage.failWrites = true;
    assert.deepEqual(
      toggleBookmark({ id: "post-2", href: "/archives/post-2", title: "Post 2" }, "https://example.com", storage),
      { ok: false, reason: "storage" },
    );
  });

  it("enforces the bookmark limit without replacing saved items", () => {
    const storage = new MemoryStorage();
    const initial = Array.from({ length: BOOKMARKS_MAX }, (_, index) => ({
      id: `post-${index}`,
      href: `/archives/post-${index}`,
      title: `Post ${index}`,
      savedAt: index + 1,
    }));
    storage.setItem(BOOKMARKS_KEY, JSON.stringify(initial));
    const result = toggleBookmark(
      { id: "overflow", href: "/archives/overflow", title: "Overflow" },
      "https://example.com",
      storage,
    );
    assert.deepEqual(result, { ok: false, reason: "limit" });
    assert.equal(readBookmarks("https://example.com", storage).length, BOOKMARKS_MAX);
  });
});
