(() => {
  const options = document.querySelector(".preview-options");
  const scenes = [...document.querySelectorAll(".preview-scene")];
  const buttons = scenes.map((scene, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = scene.dataset.industry;
    button.setAttribute("aria-pressed", String(!scene.hidden));
    button.addEventListener("click", () => {
      scenes.forEach((panel, i) => {
        panel.hidden = i !== index;
        buttons[i].setAttribute("aria-pressed", String(i === index));
      });
    });
    return button;
  });
  options.append(...buttons);
  options.hidden = false;

  const gallery = document.querySelector(".work-gallery");
  const controls = document.createElement("div");
  controls.className = "work-controls";
  const [previous, next] = [-1, 1].map(direction => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", direction < 0 ? "Previous project" : "Next project");
    button.textContent = direction < 0 ? "←" : "→";
    button.addEventListener("click", () => {
      const [first, second] = gallery.children;
      gallery.scrollBy({
        left: direction * (second.offsetLeft - first.offsetLeft),
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
      });
    });
    controls.append(button);
    return button;
  });
  function updateControls() {
    previous.disabled = gallery.scrollLeft < 1;
    next.disabled = gallery.scrollLeft + gallery.clientWidth >= gallery.scrollWidth - 1;
  }
  gallery.before(controls);
  gallery.addEventListener("scroll", updateControls, { passive: true });
  window.addEventListener("resize", updateControls);
  updateControls();
})();
