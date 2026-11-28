(() => {
  const root = document.documentElement;
  const dock = document.getElementById("wax-dock");
  const seal = document.getElementById("settings-seal");
  const note = document.getElementById("reading-note");
  const close = note.querySelector(".note-close");
  const fibers = document.getElementById("show-fibers");
  const motion = document.getElementById("reduce-motion");
  const darkSystem = matchMedia("(prefers-color-scheme: dark)");
  const reducedSystem = matchMedia("(prefers-reduced-motion: reduce)");
  const key = "wax-specimen:reading-v1";
  const preferences = { paper: "system", fibers: true, reduce: false };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (["system", "light", "dark"].includes(saved?.paper)) preferences.paper = saved.paper;
    if (typeof saved?.fibers === "boolean") preferences.fibers = saved.fibers;
    if (typeof saved?.reduce === "boolean") preferences.reduce = saved.reduce;
  } catch { /* Preferences still apply when file storage is unavailable. */ }

  function apply() {
    root.dataset.theme = preferences.paper === "system" ? (darkSystem.matches ? "dark" : "light") : preferences.paper;
    root.dataset.fibers = preferences.fibers ? "on" : "off";
    root.dataset.reduce = String(reducedSystem.matches || preferences.reduce);
    note.querySelector('input[value="' + preferences.paper + '"]').checked = true;
    fibers.checked = preferences.fibers;
    motion.checked = reducedSystem.matches || preferences.reduce;
    motion.disabled = reducedSystem.matches;
    document.getElementById("system-motion").hidden = !reducedSystem.matches;
  }
  note.addEventListener("change", event => {
    const input = event.target;
    if (input.name === "paper") preferences.paper = input.value;
    else if (input === fibers) preferences.fibers = input.checked;
    else if (input === motion) preferences.reduce = input.checked;
    apply();
    try { localStorage.setItem(key, JSON.stringify(preferences)); } catch { /* Apply for this visit. */ }
  });
  darkSystem.addEventListener("change", apply);
  reducedSystem.addEventListener("change", apply);
  apply();

  function setOpen(open, returnFocus = false) {
    if (open === dock.hasAttribute("data-open")) return;
    if (!open && (returnFocus || note.contains(document.activeElement))) seal.focus({ preventScroll: true });
    dock.toggleAttribute("data-open", open);
    seal.setAttribute("aria-expanded", String(open));
    note.inert = !open;
    note.setAttribute("aria-hidden", String(!open));
    if (open) note.querySelector("input:checked").focus({ preventScroll: true });
  }
  seal.addEventListener("click", () => setOpen(!dock.hasAttribute("data-open")));
  close.addEventListener("click", () => setOpen(false, true));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && dock.hasAttribute("data-open")) {
      event.preventDefault();
      setOpen(false, true);
    }
  });
  document.addEventListener("pointerdown", event => {
    if (!dock.contains(event.target)) setOpen(false);
  });
  dock.addEventListener("focusout", event => {
    if (event.relatedTarget && !dock.contains(event.relatedTarget)) setOpen(false);
  });
})();
