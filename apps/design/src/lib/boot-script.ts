import { ZH_PREFIX } from "@/lib/i18n/locale";

/** Where the reading-direction choice is kept; `rtl` or absent. */
export const DIR_STORAGE_KEY = "nebutra.design.dir";

/** `/zh` or anything under it, as a regex literal for the script: "/zhx" is not Chinese. */
const ZH_PATH = `/^${ZH_PREFIX.replace(/\//g, "\\/")}(\\/|$)/`;

/**
 * Applied before first paint so a dark-preferring visitor never sees a light
 * frame, and a visitor who chose a design language does not watch Factory paint
 * first on every full load, and a visitor reading right-to-left does not watch
 * the page flip after it lands. Server-rendered into <head>; it reads the keys
 * the theme provider, the language hook and the direction toggle write, and
 * nothing else. Direction persists across visits (localStorage), like the
 * theme; the language is per tab (sessionStorage), as the shared hook keeps it.
 *
 * It also sets `<html lang>` from the URL. The root layout renders `en` for
 * every page, so the pages stay static; a Chinese page corrects it here, before
 * the browser picks a font for the first frame. It runs on its own, ahead of
 * the storage reads, so a browser that refuses storage still gets the language.
 */
export const THEME_BOOT_SCRIPT = `(()=>{var r=document.documentElement;try{if(${ZH_PATH}.test(location.pathname))r.lang="zh-CN"}catch(e){}try{var t=localStorage.getItem("theme");var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);r.classList.toggle("dark",d);if(localStorage.getItem("${DIR_STORAGE_KEY}")==="rtl")r.dir="rtl";var b=sessionStorage.getItem("nebutra.design.brand");if(b&&b!=="factory"&&/^[a-z-]+$/.test(b))r.dataset.brand=b}catch(e){}})()`;
