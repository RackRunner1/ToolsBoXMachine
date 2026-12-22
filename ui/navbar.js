document.addEventListener("components-loaded", async () => {
  const searchInput = document.getElementById("tool-search");
  const searchDropdown = document.getElementById("search-dropdown");
  const searchResults = document.getElementById("search-results");

  const tools = [];

  // Tool metadata comes from the shared catalog loaded by ui/include.js.
  // The promise is already resolved when components-loaded is dispatched.
  const catalog = window.loadToolCatalog
    ? await window.loadToolCatalog()
    : null;

  if (catalog && Array.isArray(catalog.tools)) {
    catalog.tools.forEach((tool) => {
      tools.push({
        name: tool.name,
        emoji: tool.emoji,
        desc: tool.description,
        keywords: [tool.category, ...(tool.keywords || [])].join(" "),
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

    searchResults.innerHTML = "";

    if (filtered.length === 0) {
      searchResults.innerHTML = '<div class="search-empty">No results found</div>';
    } else {
      filtered.forEach((tool) => {
        const item = document.createElement("a");
        item.href = tool.url;
        item.className = "search-result-item";
        item.innerHTML = `
        <span class="result-emoji-small">${tool.emoji}</span>
        <div class="result-info">
          <div class="result-name-small">${tool.name}</div>
          <div class="result-desc-small">${tool.desc}</div>
        </div>
      `;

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
