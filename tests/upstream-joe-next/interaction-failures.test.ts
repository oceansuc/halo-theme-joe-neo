import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { upvote } from "../../src/scripts/features/upvote.ts";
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

describe("upvote interaction behavior", () => {
  it("sends only one request while the same target is already pending", async () => {
    const storage = new MemoryStorage();
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
    let calls = 0;
    let resolveFetch!: (value: Response) => void;
    Object.defineProperty(globalThis, "fetch", {
      configurable: true,
      value: () => {
        calls++;
        return new Promise<Response>((resolve) => { resolveFetch = resolve; });
      },
    });

    const target = { group: "content.halo.run", plural: "posts", name: "post-1" };
    const first = upvote(target);
    const second = await upvote(target);
    assert.equal(second, false);
    assert.equal(calls, 1);

    resolveFetch(new Response(null, { status: 200 }));
    assert.equal(await first, true);
    assert.deepEqual(JSON.parse(storage.getItem("joe-neo:liked:posts") || "[]"), ["post-1"]);
    assert.equal(await upvote(target), false);
    assert.equal(calls, 1);
  });

  it("does not persist a like when Halo returns an HTTP error", async () => {
    const storage = new MemoryStorage();
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
    const priorDocument = globalThis.document;
    const fakeElement = () => ({
      className: "",
      id: "",
      textContent: "",
      classList: { add() {}, remove() {} },
      setAttribute() {},
      appendChild() {},
      append() {},
      addEventListener() {},
      remove() {},
    });
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: {
        createElement: fakeElement,
        querySelector: () => null,
        body: { appendChild() {} },
      },
    });
    Object.defineProperty(globalThis, "requestAnimationFrame", { configurable: true, value: (cb: () => void) => cb() });
    Object.defineProperty(globalThis, "setTimeout", { configurable: true, value: () => 0 });
    Object.defineProperty(globalThis, "fetch", {
      configurable: true,
      value: async () => new Response(null, { status: 503 }),
    });

    try {
      const result = await upvote({ group: "content.halo.run", plural: "posts", name: "failed-post" });
      assert.equal(result, false);
      assert.equal(storage.getItem("joe-neo:liked:posts"), null);
    } finally {
      Object.defineProperty(globalThis, "document", { configurable: true, value: priorDocument });
    }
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
