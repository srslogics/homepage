(() => {
  const gallery = document.querySelector(".tour-gallery");
  if (gallery) {
    const screens = [...gallery.querySelectorAll("figure")];
    const steps = document.createElement("div");
    steps.className = "tour-steps";
    steps.setAttribute("role", "group");
    steps.setAttribute("aria-label", "Workflow steps");
    const next = document.createElement("button");
    next.className = "button-secondary tour-next";
    const status = document.createElement("span");
    status.setAttribute("aria-live", "polite");
    status.className = "tour-status";
    let current = 0;
    function show(index) {
      current = index;
      screens.forEach((screen, i) => {
        screen.hidden = i !== index;
        steps.children[i].setAttribute("aria-pressed", String(i === index));
      });
      const active = screens[index];
      status.textContent = active.querySelector("figcaption").textContent;
      next.textContent = index === screens.length - 1 ? "Start again" : "Next: " + screens[index + 1].dataset.step + " →";
    }
    screens.forEach((screen, i) => {
      const button = document.createElement("button");
      button.textContent = "0" + (i + 1) + " / " + screen.dataset.step;
      button.setAttribute("aria-controls", screen.id);
      button.addEventListener("click", () => show(i));
      button.addEventListener("keydown", event => {
        const delta = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        if (!delta) return;
        event.preventDefault();
        show((i + delta + screens.length) % screens.length);
        steps.children[current].focus();
      });
      steps.append(button);
    });
    next.addEventListener("click", () => show((current + 1) % screens.length));
    gallery.prepend(steps);
    gallery.append(status, next);
    show(0);
  }

  const form = document.querySelector(".order-model");
  if (!form) return;
  const [made, hold, sent] = form.querySelectorAll("input");
  const outputs = form.querySelectorAll("output");
  const bars = form.querySelectorAll(".order-bar i");
  const counts = form.querySelectorAll("dd");
  function reconcile() {
    // Native ranges clamp their values when an upstream limit decreases.
    hold.max = made.value;
    const released = made.valueAsNumber - hold.valueAsNumber;
    sent.max = String(released);
    const shipped = sent.valueAsNumber;
    const order = Number(made.max);
    [made, hold, sent].forEach((input, i) => {
      outputs[i].value = input.value;
    });
    [shipped, released - shipped, hold.valueAsNumber, order - made.valueAsNumber].forEach((qty, i) => {
      bars[i].style.width = (100 * qty / order) + "%";
      counts[i].textContent = qty;
    });
    form.querySelector("h3").textContent = shipped === order ? "Order complete" : (order - shipped) + " outstanding";
  }
  form.addEventListener("input", reconcile);
  form.addEventListener("reset", event => {
    event.preventDefault();
    for (const input of [made, hold, sent]) {
      input.value = input.defaultValue;
      reconcile();
    }
  });
  form.hidden = false;
  reconcile();
})();
