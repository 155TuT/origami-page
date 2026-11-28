(() => {
  const form = document.querySelector(".wax-options");
  const proof = document.getElementById("envelope-seal");
  const tool = document.getElementById("settings-seal");
  const envelope = mountWaxSeal(proof), settingsButton = mountWaxSeal(tool);
  const captions = document.getElementById("wax-caption");
  const options = document.getElementById("die-options");
  const picker = document.getElementById("custom-color");
  const lettering = form.elements.lettering;
  const status = form.querySelector(".wax-status");
  const pigmentColor = name => getComputedStyle(form).getPropertyValue("--seal-" + name).trim();
  let color = pigmentColor("oxblood"), pigment = "酒红", revision = 0;

  function addDie(value, name) {
    const label = document.createElement("label");
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "die";
    radio.value = value;
    radio.checked = value === "lily";
    const text = document.createElement("span");
    text.textContent = name;
    label.append(radio, text);
    options.append(label);
  }
  for (const [id, die] of Object.entries(WaxDie.icons)) addDie(id, die.label);
  addDie("text", "文字");
  picker.value = color;

  async function refresh() {
    const version = ++revision;
    const die = form.elements.die.value, text = WaxDie.text(lettering.value);
    const state = { color, die, text, engine: form.elements.engine.value };
    lettering.parentElement.hidden = die !== "text";
    captions.textContent = pigment + " · " + (die === "text" ? text : WaxDie.icons[die].label);
    const actual = await Promise.all([envelope.update(state), settingsButton.update(state)]);
    if (version !== revision) return;
    if (state.engine === "canvas" && actual.includes("css")) {
      form.elements.engine.value = "css";
      const fallback = { ...state, engine: "css" };
      await Promise.all([envelope.update(fallback), settingsButton.update(fallback)]);
      if (revision === version) status.textContent = "Canvas 2D 不可用，已显示 CSS 印样。";
    }
  }
  form.addEventListener("submit", event => event.preventDefault());
  form.addEventListener("input", event => {
    const input = event.target;
    if (event.isComposing) return;
    if (input.name === "pigment") {
      color = pigmentColor(input.value);
      pigment = input.labels[0].textContent.trim();
      picker.value = color;
      picker.parentElement.removeAttribute("data-selected");
    } else if (input === picker) {
      color = picker.value;
      pigment = color.toUpperCase();
      const previous = form.querySelector('[name="pigment"]:checked');
      if (previous) previous.checked = false;
      picker.parentElement.setAttribute("data-selected", "");
    } else if (input === lettering && [...input.value].length > 4) {
      input.value = WaxDie.text(input.value);
    } else if (input.name === "engine") {
      status.textContent = "";
    }
    void refresh();
  });
  lettering.addEventListener("change", () => { lettering.value = WaxDie.text(lettering.value); void refresh(); });
  proof.addEventListener("click", envelope.turn);
  document.querySelector('a[href="#study"]').addEventListener("click", () => { document.getElementById("study").open = true; });
  const observer = new ResizeObserver(refresh);
  observer.observe(proof);
  observer.observe(tool);
  window.addEventListener("resize", refresh);
  void refresh();
})();
