(function () {
  // Find all widget anchor divs
  const widgets = document.querySelectorAll("div[data-agent]");

  widgets.forEach((container) => {
    const agentId = container.getAttribute("data-agent");
    const apiKey = container.getAttribute("data-api-key");
    if (!agentId || !apiKey) return;

    // Read attributes
    const theme = container.getAttribute("data-theme") || "light";
    const color = encodeURIComponent(container.getAttribute("data-color") || "#7C3AED");
    const welcome = encodeURIComponent(container.getAttribute("data-welcome") || "Hello! How can I help?");
    const questions = encodeURIComponent(container.getAttribute("data-questions") || "");
    const position = container.getAttribute("data-position") || "right";
    const size = container.getAttribute("data-size") || "medium";
    const radius = container.getAttribute("data-radius") || "12";

    // Set layout dimensions
    let widgetWidth = "360px";
    let widgetHeight = "500px";
    if (size === "small") {
      widgetWidth = "300px";
      widgetHeight = "400px";
    } else if (size === "large") {
      widgetWidth = "420px";
      widgetHeight = "600px";
    }

    // Set positioning rules
    const horizontalSide = position === "left" ? "left" : "right";
    const offset = "24px";

    // Create wrapper container
    const wrapper = document.createElement("div");
    wrapper.style.position = "fixed";
    wrapper.style.bottom = offset;
    wrapper.style.right = position === "right" ? offset : "auto";
    wrapper.style.left = position === "left" ? offset : "auto";
    wrapper.style.zIndex = "999999";
    wrapper.style.fontFamily = "sans-serif";
    wrapper.style.display = "flex";
    wrapper.style.flexDirection = "column";
    wrapper.style.alignItems = position === "right" ? "flex-end" : "flex-start";
    wrapper.style.gap = "12px";

    // Create Chat Box Iframe Container
    const box = document.createElement("div");
    box.style.width = widgetWidth;
    box.style.height = widgetHeight;
    box.style.border = "none";
    box.style.boxShadow = "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)";
    box.style.borderRadius = `${radius}px`;
    box.style.overflow = "hidden";
    box.style.display = "none";
    box.style.opacity = "0";
    box.style.transform = "translateY(20px) scale(0.95)";
    box.style.transition = "all 0.25s cubic-bezier(0.16, 1, 0.3, 1)";
    box.style.transformOrigin = position === "right" ? "bottom right" : "bottom left";

    // Populate iframe
    const host = window.location.origin;
    const iframe = document.createElement("iframe");
    iframe.src = `${host}/embed/${agentId}?apiKey=${apiKey}&theme=${theme}&color=${color}&welcome=${welcome}&questions=${questions}&position=${position}&size=${size}&radius=${radius}`;
    iframe.style.width = "100%";
    iframe.style.height = "100%";
    iframe.style.border = "none";
    box.appendChild(iframe);

    // Create Launcher Button
    const launcher = document.createElement("button");
    launcher.style.width = "52px";
    launcher.style.height = "52px";
    launcher.style.borderRadius = "50%";
    launcher.style.backgroundColor = decodeURIComponent(color);
    launcher.style.border = "none";
    launcher.style.boxShadow = "0 4px 12px rgba(0, 0, 0, 0.15)";
    launcher.style.cursor = "pointer";
    launcher.style.display = "flex";
    launcher.style.alignItems = "center";
    launcher.style.justifyContent = "center";
    launcher.style.color = "#FFFFFF";
    launcher.style.transition = "transform 0.2s ease";
    launcher.style.transform = "scale(1)";

    // Circular chat icon SVG
    const chatIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>`;
    const closeIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;

    launcher.innerHTML = chatIcon;

    // Hover effect
    launcher.addEventListener("mouseenter", () => {
      launcher.style.transform = "scale(1.05)";
    });
    launcher.addEventListener("mouseleave", () => {
      launcher.style.transform = "scale(1)";
    });

    // Toggle Box Visibility state
    let isOpen = false;
    launcher.addEventListener("click", () => {
      isOpen = !isOpen;
      if (isOpen) {
        box.style.display = "block";
        // Let display trigger before animating opacity
        setTimeout(() => {
          box.style.opacity = "1";
          box.style.transform = "translateY(0) scale(1)";
        }, 10);
        launcher.innerHTML = closeIcon;
        launcher.style.transform = "rotate(90deg)";
      } else {
        box.style.opacity = "0";
        box.style.transform = "translateY(20px) scale(0.95)";
        setTimeout(() => {
          box.style.display = "none";
        }, 250);
        launcher.innerHTML = chatIcon;
        launcher.style.transform = "rotate(0deg)";
      }
    });

    // Mount to DOM
    wrapper.appendChild(box);
    wrapper.appendChild(launcher);
    document.body.appendChild(wrapper);
  });
})();
