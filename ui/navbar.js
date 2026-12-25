document.addEventListener("components-loaded", async () => {
  const searchInput = document.getElementById("tool-search");
  const searchDropdown = document.getElementById("search-dropdown");
  const searchResults = document.getElementById("search-results");

  const tools = [];

  function safeText(value, fallback) {
    return typeof value === "string" ? value : fallback;
  }

  function isSafeInternalUrl(value) {
    if (typeof value !== "string" || value.length === 0) return false;
    if (value.charAt(0) !== "/" || value.startsWith("//")) return false;
    if (value.includes("\\")) return false;
    if (/[\u0000-\u001f\u007f]/.test(value)) return false;

    let decoded = value;
    try {
      decoded = decodeURIComponent(value);
    } catch {
      return false;
    }
    if (decoded.startsWith("//")) return false;
    if (decoded.includes("\\")) return false;
    if (/[\u0000-\u001f\u007f]/.test(decoded)) return false;
    if (/^\/*(?:javascript|data|vbscript|file):/i.test(decoded)) return false;

    return true;
  }

  // Tool metadata comes from the shared catalog loaded by ui/include.js.
  // The promise is already resolved when components-loaded is dispatched.
  const catalog = window.loadToolCatalog
    ? await window.loadToolCatalog()
    : null;

  if (catalog && Array.isArray(catalog.tools)) {
    catalog.tools.forEach((tool) => {
      if (!tool || typeof tool !== "object") return;
      if (!isSafeInternalUrl(tool.url)) return;

      const rawKeywords = Array.isArray(tool.keywords)
        ? tool.keywords.filter((keyword) => typeof keyword === "string")
        : [];

      tools.push({
        name: safeText(tool.name, "Untitled tool") || "Untitled tool",
        emoji: safeText(tool.emoji, "🧰") || "🧰",
        desc: safeText(tool.description, ""),
        keywords: [safeText(tool.category, ""), ...rawKeywords].join(" "),
        url: tool.url,
      });
    });
  }

  function positionDropdown() {
    const rect = searchInput.getBoundingClientRect();
    searchDropdown.style.top = `${rect.bottom + 8}px`;
    searchDropdown.style.left = `${rect.left}px`;
    searchDropdown.style.width = `${rect.width}px`;
  }

  function updateSearch() {
    if (!searchInput || !searchDropdown || !searchResults) return;

    const query = searchInput.value.toLowerCase().trim();
    if (query === "") {
      searchDropdown.classList.remove("active");
      return;
    }

    const queryWords = query.split(/\s+/);
    const filtered = tools.filter((t) => {
      const searchStr = (t.name + " " + t.desc + " " + t.keywords).toLowerCase();
      return queryWords.every((word) => searchStr.includes(word));
    });

    searchResults.textContent = "";

    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "search-empty";
      empty.textContent = "No results found";
      searchResults.appendChild(empty);
    } else {
      filtered.forEach((tool) => {
        if (!isSafeInternalUrl(tool.url)) return;

        const item = document.createElement("a");
        item.href = tool.url;
        item.className = "search-result-item";

        const emoji = document.createElement("span");
        emoji.className = "result-emoji-small";
        emoji.textContent = safeText(tool.emoji, "🧰") || "🧰";

        const info = document.createElement("div");
        info.className = "result-info";

        const name = document.createElement("div");
        name.className = "result-name-small";
        name.textContent = safeText(tool.name, "Untitled tool") || "Untitled tool";

        const desc = document.createElement("div");
        desc.className = "result-desc-small";
        desc.textContent = safeText(tool.desc, "");

        info.append(name, desc);
        item.append(emoji, info);
        searchResults.appendChild(item);
      });
    }

    positionDropdown();
    searchDropdown.classList.add("active");
  }

  if (searchInput) {
    searchInput.addEventListener("input", updateSearch);

    searchInput.addEventListener("focus", () => {
      if (searchInput.value.trim() !== "") {
        updateSearch();
      }
    });
  }

  document.addEventListener("click", (e) => {
    if (
      searchInput &&
      searchDropdown &&
      !searchInput.contains(e.target) &&
      !searchDropdown.contains(e.target)
    ) {
      searchDropdown.classList.remove("active");
    }
  });

  window.addEventListener("resize", () => {
    if (
      searchDropdown &&
      searchDropdown.classList.contains("active") &&
      searchInput
    ) {
      positionDropdown();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;

    if (searchDropdown) searchDropdown.classList.remove("active");

    if (searchInput && document.activeElement === searchInput) {
      searchInput.value = "";
      searchInput.blur();
    }
  });
});
