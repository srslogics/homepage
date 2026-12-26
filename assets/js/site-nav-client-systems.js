(() => {
  const script = document.currentScript;
  const siteRoot = script ? new URL("../../", script.src) : new URL("/", window.location.href);
  const main = document.querySelector("main");
  const navItems = [
    ["Products", "projects/"],
    ["Capabilities", "services/"],
    ["Commercials", "pricing/"],
    ["Company", "about/"],
    ["Get started", "#project-enquiry"]
  ];
  const headers = document.querySelectorAll(".site-header");

  if (main) {
    main.id ||= "main-content";

    if (!document.querySelector(".skip-link")) {
      const skipLink = document.createElement("a");
      skipLink.className = "skip-link";
      skipLink.href = "#main-content";
      skipLink.textContent = "Skip to main content";
      document.body.prepend(skipLink);
    }
  }

  headers.forEach((header) => {
    const button = header.querySelector(".nav-toggle");
    const nav = header.querySelector(".site-nav");

    if (!button || !nav) return;

    header.dataset.navReady = "true";

    const currentPath = new URL(window.location.href).pathname.replace(/\/index\.html$/, "/");
    const navLinks = navItems.map(([label, path]) => {
      const link = document.createElement("a");
      const url = new URL(path, siteRoot);
      const system = main?.querySelector("h1[data-system]")?.dataset.system;
      if (path === "#project-enquiry" && system) url.searchParams.set("system", system);
      const targetPath = url.pathname.replace(/\/index\.html$/, "/");
      const isSystem = label === "Products" && (
        main?.querySelector("h1[data-system]") || currentPath.includes("/case-studies/") || currentPath.includes("/client-reviews/")
      );
      const isService = label === "Capabilities" && /\/(?:custom-software-development-dubai|internal-business-software-uae|workflow-automation-software-dubai)\/$/.test(currentPath);
      const isCompany = label === "Company" && /\/(?:careers|regions|uk|us|uae|raipur|nagpur-custom-software-company)\/$/.test(currentPath);

      link.href = url.href;
      link.textContent = label;

      if ((!url.hash && currentPath === targetPath) || isSystem || isService || isCompany) {
        link.setAttribute("aria-current", "page");
      }

      return link;
    });

    const consultationLink = document.createElement("a");
    consultationLink.className = "nav-cta";
    consultationLink.href = "https://calendly.com/shubhamsinghvr/strategy-call";
    consultationLink.target = "_blank";
    consultationLink.rel = "noopener";
    consultationLink.textContent = "Book a walkthrough";

    nav.replaceChildren(...navLinks, consultationLink);

    const closeMenu = () => {
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-label", "Open navigation");
      nav.classList.remove("is-open");
    };

    const toggleMenu = () => {
      const isOpen = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!isOpen));
      button.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
      nav.classList.toggle("is-open", !isOpen);
    };

    button.addEventListener("click", toggleMenu);

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && button.getAttribute("aria-expanded") === "true") {
        closeMenu();
        button.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (!header.contains(event.target)) closeMenu();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 1100) {
        closeMenu();
      }
    });
  });

  document.querySelectorAll(".site-footer").forEach((footer) => {
    const footerBottom = footer.querySelector(".footer-bottom");
    if (footerBottom && !footer.querySelector("[data-project-assistant]")) {
      const assistantLink = document.createElement("a");
      assistantLink.href = new URL("assistant/", siteRoot).href;
      assistantLink.dataset.projectAssistant = "";
      assistantLink.textContent = "Project planner";
      const assistantEntry = document.createElement("p");
      assistantEntry.append(assistantLink);
      footerBottom.append(assistantEntry);
    }
    const pageLinks = footer.querySelector(".footer-links:not([aria-label])");
    if (pageLinks) {
      [["Delivery process", "process/"], ["Insights", "insights/"], ["Careers", "careers/"]].forEach(([label, path]) => {
        const url = new URL(path, siteRoot).href;
        if ([...footer.querySelectorAll("a")].some(link => link.href === url)) return;
        const entry = document.createElement("li");
        const link = document.createElement("a");
        link.href = url;
        link.textContent = label;
        entry.append(link);
        pageLinks.append(entry);
      });
    }
    if (footer.querySelector(".footer-trust-links, [data-trust-links]")) return;

    const bottom = footer.querySelector(".footer-bottom");
    if (!bottom) return;

    const links = document.createElement("nav");
    links.className = "footer-trust-links";
    links.setAttribute("aria-label", "Trust and legal");

    [
      ["Privacy", "privacy/"],
      ["Terms", "terms/"],
      ["Security", "security/"]
    ].forEach(([label, path]) => {
      const link = document.createElement("a");
      link.href = new URL(path, siteRoot).href;
      link.textContent = label;
      links.append(link);
    });

    bottom.append(links);
  });

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealTargets = document.querySelectorAll(".section-frame > .container");

  if (!reduceMotion && revealTargets.length && "IntersectionObserver" in window) {
    document.documentElement.classList.add("reveal-enabled");

    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, {
      // Long galleries must reveal even when only their top edge is visible.
      threshold: 0,
      rootMargin: "0px 0px -8% 0px"
    });

    revealTargets.forEach((target) => revealObserver.observe(target));
  }
})();
