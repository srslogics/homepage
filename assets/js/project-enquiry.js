(() => {
  const form = document.getElementById("enquiry-form");
  if (!form) return;
  const status = document.getElementById("enquiry-status");
  const { industry, message, priority } = form.elements;
  const paths = {
    Bellquire: ["Where do staff or families have to follow up twice?", "Admissions and fees", "Attendance and family updates", "Exams and reports"],
    Taktspan: ["What holds up an order between production and dispatch?", "Production planning", "Material tracking", "Quality and dispatch"],
    Litreloom: ["What takes longest to reconcile at shift close?", "Meter and stock records", "Shift reconciliation", "Owner reporting"],
    Siftoryn: ["Which figure is hardest to verify, and where does it come from?", "Source data integration", "Operational dashboards", "Exception reporting"],
    Other: [message.placeholder, "Role-based applications", "Workflow automation", "Integrations", "Reporting"]
  };
  function updateGuidance() {
    const [prompt, ...choices] = paths[industry.value] || paths.Other;
    message.placeholder = prompt;
    priority.replaceChildren(new Option("Help me decide", ""), ...choices.map(choice => new Option(choice, choice)));
  }
  const system = new URLSearchParams(location.search).get("system");
  if (Object.hasOwn(paths, system)) industry.value = system;
  updateGuidance();
  industry.addEventListener("change", updateGuidance);
  form.addEventListener("input", () => { status.textContent = ""; });
  function enquiry() {
    const fields = new FormData(form);
    return [
      ["Name", fields.get("name")],
      ["Email", fields.get("email")],
      ["Industry or focus", industry.value && industry.selectedOptions[0].text],
      ["Operational challenge", fields.get("message")],
      ["Current tools", fields.get("tools")],
      ["First release", priority.value || "Help me decide"]
    ].filter(([, value]) => value.trim()).map(([label, value]) => label + ": " + value.trim()).join("\n");
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const url = "mailto:founder@ss49d1t1tech.in?subject=Custom%20software%20project%20enquiry&body=" + encodeURIComponent(enquiry());
    if (url.length > 1800) {
      status.textContent = "Your enquiry is too long for a reliable email link. Use Copy enquiry and paste it into an email to founder@ss49d1t1tech.in. Nothing has been sent.";
      return;
    }
    window.location.href = url;
    status.textContent = "Your email app should open with a draft. Review and send it there. If it does not open, use Copy enquiry and paste it into your email. Nothing has been sent by this website.";
  });
  document.getElementById("copy-enquiry").addEventListener("click", async () => {
    if (!form.reportValidity()) return;
    try {
      await navigator.clipboard.writeText(enquiry());
      status.textContent = "Enquiry copied. Paste it into an email to founder@ss49d1t1tech.in and send it when ready. Nothing has been sent yet.";
    } catch {
      status.textContent = "Copying is unavailable. Your entries remain here; copy them manually into an email to founder@ss49d1t1tech.in.";
    }
  });
  document.getElementById("enquiry-controls").disabled = false;
})();
