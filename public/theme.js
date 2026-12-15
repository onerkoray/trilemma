// Retain bookmarked fragments and old setup links after the lab and directory moves.
(() => {
  const legacy = () => {
    if (
      location.pathname === "/" &&
      /^#(atlas|selection|neal|observers|evidence|cost|trees|physics|library|registry|position|uncertainty|nested|sources|bug)(\?|$)/.test(
        location.hash,
      )
    )
      location.replace("/lab/" + location.hash);
    else if (location.pathname === "/" && /^#study=/.test(location.hash))
      location.replace("/studies/" + location.hash);
  };
  legacy();
  addEventListener("hashchange", legacy);
  let dark = matchMedia("(prefers-color-scheme:dark)").matches;
  try {
    const saved = localStorage.getItem("tri-theme");
    if (saved) dark = saved === "dark";
  } catch {}
  function apply() {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    const btn = document.getElementById("theme");
    if (btn) {
      btn.title = "Switch to " + (dark ? "light" : "dark") + " mode";
      btn.setAttribute("aria-label", btn.title);
    }
  }
  apply();
  addEventListener("DOMContentLoaded", () => {
    apply();
    document.getElementById("theme")?.addEventListener("click", () => {
      dark = !dark;
      apply();
      try {
        localStorage.setItem("tri-theme", dark ? "dark" : "light");
      } catch {}
    });
  });
})();

// The Content-Security-Policy forbids inline style attributes. Views that need a computed
// width or colour write it to data-css ("width:40%;background:var(--h1)"); this applies it
// through the CSSOM, which the policy allows.
(() => {
  const apply = (el) => {
    for (const rule of el.dataset.css.split(";")) {
      const i = rule.indexOf(":");
      if (i > 0) el.style.setProperty(rule.slice(0, i).trim(), rule.slice(i + 1).trim());
    }
    el.removeAttribute("data-css");
  };
  const scan = (root) => {
    if (root.nodeType !== 1) return;
    if (root.hasAttribute("data-css")) apply(root);
    root.querySelectorAll("[data-css]").forEach(apply);
  };
  new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === "attributes") scan(r.target);
      else r.addedNodes.forEach(scan);
    }
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-css"] });
  addEventListener("DOMContentLoaded", () => scan(document.documentElement));
})();
