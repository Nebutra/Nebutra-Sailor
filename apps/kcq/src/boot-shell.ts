import { buttonVariants } from "@nebutra/ui/primitives/canonical";
import { getKcqRoute } from "./main-route";
import { glyphPath } from "./public/brand/glyph";

const SVG_NS = "http://www.w3.org/2000/svg";

/** Align the pre-rendered boot frame with `/settings/profile` before async chunks resolve. */
export function syncBootRoute(pathname: string, doc: Document = document) {
  const route = getKcqRoute(pathname) === "profile" ? "profile" : "workbench";
  doc.documentElement.dataset.kcqRoute = route;
  if (route === "profile") {
    const status = doc.querySelector<HTMLElement>(".boot-status");
    if (status) status.textContent = "正在加载个人资料";
  }
}

function createGlyphSvg(className: string, size: number, doc: Document): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", className);
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const path = doc.createElementNS(SVG_NS, "path");
  path.setAttribute("d", glyphPath());
  svg.append(path);
  return svg;
}

export interface BootErrorOptions {
  pathname?: string;
  onRetry?: () => void;
}

/** Replace #app with a lit recovery panel inside KCQ's quiet workstation frame. */
export function renderBootError(root: HTMLElement, error: unknown, options: BootErrorOptions = {}) {
  const doc = root.ownerDocument;
  const pathname = options.pathname ?? doc.defaultView?.location.pathname ?? "/app";
  const isProfile = getKcqRoute(pathname) === "profile";
  doc.documentElement.dataset.kcqRoute = isProfile ? "profile" : "workbench";

  const shell = doc.createElement("div");
  shell.className = "boot-shell boot-shell--error";

  const bar = doc.createElement("div");
  bar.className = "boot-bar";
  bar.setAttribute("aria-hidden", "true");

  const body = doc.createElement("div");
  body.className = "boot-body";

  const rail = doc.createElement("div");
  rail.className = "boot-rail";
  rail.setAttribute("aria-hidden", "true");

  const stage = doc.createElement("div");
  stage.className = "boot-stage boot-stage--error";

  const panel = doc.createElement("section");
  panel.className = "boot-panel";

  const head = doc.createElement("div");
  head.className = "boot-error-head";
  head.append(createGlyphSvg("boot-error-glyph", 18, doc));

  const title = doc.createElement("h1");
  title.className = "boot-error-title";
  title.textContent = isProfile ? "无法打开个人资料" : "无法打开研究工作台";
  head.append(title);

  const message = doc.createElement("p");
  message.className = "boot-error";
  message.setAttribute("role", "alert");
  message.textContent =
    error instanceof Error && error.message.trim() ? error.message : "无法打开 KCQ。";

  const actions = doc.createElement("div");
  actions.className = "boot-actions";

  const retry = doc.createElement("button");
  retry.type = "button";
  retry.className = `${buttonVariants({ size: "sm" })} boot-retry`;
  retry.textContent = "重新加载";
  retry.onclick = options.onRetry ?? (() => doc.defaultView?.location.reload());

  const home = doc.createElement("a");
  home.href = "/home";
  home.className = `${buttonVariants({ variant: "ghost", size: "sm" })} boot-home`;
  home.textContent = "返回首页";

  actions.append(retry, home);
  panel.append(head, message, actions);
  stage.append(panel);
  body.append(rail, stage);
  shell.append(bar, body);
  root.replaceChildren(shell);
}
