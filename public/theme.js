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
