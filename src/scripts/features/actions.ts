/** 悬浮操作按钮：返回顶部、友链随机跳转、随便看看 */
import { $, $$, throttle } from "../core/dom";
import { getThemeConfig } from "../core/config";
import { notify } from "../core/toast";
import { listen } from "../core/lifecycle";
import { openRandomPost } from "./random-post";

function initBackToTop(): void {
  const button = $(".joe_action_item.back2top");
  if (!button || !getThemeConfig().enableBack2top) return;
  const update = () => button.classList.toggle("active", window.scrollY > 300);
  update();
  listen(document, "scroll", throttle(update, 120), { passive: true });
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    window.scrollTo({
      top: 0,
      behavior: getThemeConfig().enableBack2topSmooth ? "smooth" : "auto",
    });
  });
}

function initRandomLink(): void {
  const button = $(".joe_action_item.random");
  if (!button) return;
  button.addEventListener("click", () => {
    const items = $$<HTMLAnchorElement>(".joe_detail__friends-item a[href]");
    if (!items.length) return;
    const target = items[
      Math.floor(Math.random() * items.length)
    ] as HTMLAnchorElement;
    const name =
      target.querySelector(".name")?.textContent?.trim() || target.href;
    notify.success(`即将跳转到：「${name}」`);
    setTimeout(() => window.open(target.href, "_blank", "noopener"), 2000);
  });
}

function initRandomPost(): void {
  const button = $(".joe_action_item.random-post");
  if (!button) return;
  listen(button, "click", async () => {
    button.classList.remove("is-rolling");
    void button.offsetWidth; // 重新触发动画
    button.classList.add("is-rolling");
    await openRandomPost();
  });
}

function initFooterAvoidance(): void {
  const footer = $(".joe_footer");
  const actions = $(".joe_action");
  if (!actions) return;

  const update = () => {
    const footerVisible = footer ? (() => {
      const rect = footer.getBoundingClientRect();
      return rect.top < window.innerHeight && rect.bottom > 0;
    })() : false;
    actions.classList.toggle("joe_action--footer-visible", footerVisible);

    // Hide the dock only when visible article text actually occupies its rectangle.
    // This keeps controls available over whitespace while preventing them from covering reading content.
    const dock = actions.getBoundingClientRect();
    let textOverlap = false;
    const article = $(".joe_detail-wrapper") || $(".joe_detail__article");
    if (article && dock.width > 0 && dock.height > 0) {
      // Include the full reading wrapper (article, operation row and copyright),
      // not only #post-inner: the fixed dock can otherwise cover copyright text.
      const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT, {
        acceptNode: (node) => node.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
      });
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const rect of Array.from(range.getClientRects())) {
          if (rect.width > 0 && rect.height > 0 &&
              rect.left < dock.right && rect.right > dock.left &&
              rect.top < dock.bottom && rect.bottom > dock.top) {
            textOverlap = true;
            break;
          }
        }
        if (textOverlap) break;
      }
      if (!textOverlap) {
        const blocks = article.querySelectorAll("img, iframe, video, pre, table, .mermaid, svg");
        for (const block of Array.from(blocks)) {
          const rect = block.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0 &&
              rect.left < dock.right && rect.right > dock.left &&
              rect.top < dock.bottom && rect.bottom > dock.top) {
            textOverlap = true;
            break;
          }
        }
      }
    }
    actions.classList.toggle("joe_action--content-overlap", textOverlap);
  };

  const scheduleUpdate = throttle(update, 80);
  update();
  listen(document, "scroll", scheduleUpdate, { passive: true });
  listen(window, "resize", scheduleUpdate, { passive: true });
}

export function initActions(): void {
  initFooterAvoidance();
  initBackToTop();
  initRandomLink();
  initRandomPost();
}
