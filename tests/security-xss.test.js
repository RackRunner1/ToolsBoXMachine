"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const { FakeDocument, FakeElement, collectTags } = require("./dom-shim");

const ROOT = path.resolve(__dirname, "..");
const read = (relativePath) => fs.readFileSync(path.join(ROOT, relativePath), "utf8");

const MALICIOUS_HTML = '<img src=x onerror="window.__xss=1">';
const MALICIOUS_EMOJI = '<svg onload="window.__xss=2"></svg>';
const MALICIOUS_DESC = '<script>window.__xss=3</script>';

function createBaseSandbox(overrides = {}) {
  const document = overrides.document || new FakeDocument();
  const sandbox = {
    document,
    console,
    decodeURIComponent,
    encodeURIComponent,
    Intl,
    Image: class {
      constructor() {
        this.src = "";
      }
      decode() {
        return Promise.resolve();
      }
    },
    location: { pathname: "/", search: "", href: "https://www.tbxm.org/" },
    fetch: () => new Promise(() => {}),
    getComputedStyle: () => ({ bottom: "0", paddingLeft: "0", paddingRight: "0" }),
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: () => 0,
    clearInterval: () => {},
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    ...overrides,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  return sandbox;
}

async function runNavbar(catalog) {
  const doc = new FakeDocument();
  const searchInput = doc.register("tool-search", new FakeElement("input"));
  const dropdown = doc.register("search-dropdown", new FakeElement("div"));
  const results = doc.register("search-results", new FakeElement("div"));
  searchInput.getBoundingClientRect = () => ({
    left: 10,
    top: 10,
    right: 210,
    bottom: 30,
    width: 200,
    height: 20,
  });

  const sandbox = createBaseSandbox({
    document: doc,
    loadToolCatalog: async () => catalog,
  });
  vm.createContext(sandbox);
  vm.runInContext(read("ui/navbar.js"), sandbox, { filename: "ui/navbar.js" });

  const onComponentsLoaded = doc._listeners["components-loaded"];
  assert.ok(onComponentsLoaded && onComponentsLoaded.length === 1);
  await onComponentsLoaded[0]();

  return {
    doc,
    searchInput,
    dropdown,
    results,
    search(query) {
      searchInput.value = query;
      searchInput.dispatchEvent("input");
    },
  };
}

test("navbar search renders catalog fields as literal text and rejects unsafe URLs", async () => {
  const catalog = {
    tools: [
      {
        id: "normal",
        name: "Calculator",
        emoji: "🧮",
        description: "Basic math",
        category: "utility",
        keywords: ["calc", "add"],
        url: "/tools/calculator/calculator",
      },
      {
        id: "evil",
        name: MALICIOUS_HTML,
        emoji: MALICIOUS_EMOJI,
        description: MALICIOUS_DESC,
        category: "utility",
        keywords: ["needle"],
        url: "/tools/evil/evil",
      },
      {
        id: "bad-js",
        name: "Bad JS",
        emoji: "X",
        description: "needle",
        category: "utility",
        keywords: ["needle"],
        url: "javascript:alert(1)",
      },
      {
        id: "bad-data",
        name: "Bad data",
        emoji: "X",
        description: "needle",
        category: "utility",
        keywords: ["needle"],
        url: "data:text/html,<script>alert(1)</script>",
      },
      {
        id: "bad-protocol-relative",
        name: "Bad protocol relative",
        emoji: "X",
        description: "needle",
        category: "utility",
        keywords: ["needle"],
        url: "//evil.example/tool",
      },
      {
        id: "bad-backslash",
        name: "Bad backslash",
        emoji: "X",
        description: "needle",
        category: "utility",
        keywords: ["needle"],
        url: "/\\evil.example/tool",
      },
      {
        id: "bad-control",
        name: "Bad control",
        emoji: "X",
        description: "needle",
        category: "utility",
        keywords: ["needle"],
        url: "/tools/\nnewline",
      },
      {
        id: "bad-file",
        name: "Bad file",
        emoji: "X",
        description: "needle",
        category: "utility",
        keywords: ["needle"],
        url: "file:///etc/passwd",
      },
    ],
  };

  const app = await runNavbar(catalog);

  app.search("needle");
  assert.equal(app.results.children.length, 1);
  const item = app.results.children[0];
  assert.equal(item.tagName, "A");
  assert.equal(item.className, "search-result-item");
  assert.equal(item.href, "/tools/evil/evil");
  assert.deepEqual(collectTags(item), ["SPAN", "DIV", "DIV", "DIV"]);

  const [emoji, info] = item.children;
  assert.equal(emoji.className, "result-emoji-small");
  assert.equal(emoji.textContent, MALICIOUS_EMOJI);
  assert.equal(info.className, "result-info");
  assert.equal(info.children[0].className, "result-name-small");
  assert.equal(info.children[0].textContent, MALICIOUS_HTML);
  assert.equal(info.children[1].className, "result-desc-small");
  assert.equal(info.children[1].textContent, MALICIOUS_DESC);
  assert.equal(emoji.children.length, 0);
  assert.equal(info.children[0].children.length, 0);
  assert.equal(info.children[1].children.length, 0);
  assert.equal(app.dropdown.classList.contains("active"), true);

  app.search("bad");
  assert.equal(app.results.children.length, 1);
  assert.equal(app.results.children[0].className, "search-empty");
  assert.equal(app.results.children[0].textContent, "No results found");

  app.search("calc");
  assert.equal(app.results.children.length, 1);
  const normal = app.results.children[0];
  assert.equal(normal.href, "/tools/calculator/calculator");
  assert.equal(normal.children[0].textContent, "🧮");
  assert.equal(normal.children[1].children[0].textContent, "Calculator");
  assert.equal(normal.children[1].children[1].textContent, "Basic math");
});

test("suggestion cards render catalog fields safely and reject unsafe URLs", () => {
  const doc = new FakeDocument();
  const container = new FakeElement("main");
  const footer = doc.register("footer-placeholder", new FakeElement("div"));
  container.appendChild(footer);

  const sandbox = createBaseSandbox({ document: doc });
  sandbox.location.pathname = "/tools/test/test";
  vm.createContext(sandbox);
  vm.runInContext(read("ui/include.js"), sandbox, { filename: "ui/include.js" });
  assert.equal(typeof sandbox.renderToolSuggestions, "function");

  sandbox.renderToolSuggestions({
    tools: [
      { id: "target", name: "Target", emoji: "T", description: "Target", url: "/tools/test/test" },
      {
        id: "good",
        name: MALICIOUS_HTML,
        emoji: MALICIOUS_EMOJI,
        description: MALICIOUS_DESC,
        url: "/tools/good/good",
      },
      {
        id: "bad",
        name: "Bad",
        emoji: "X",
        description: "Bad",
        url: "javascript:alert(1)",
      },
      {
        id: "bad2",
        name: "Bad2",
        emoji: "X",
        description: "Bad2",
        url: "//evil.example/tool",
      },
    ],
    suggestions: { target: ["bad", "bad2", "good"] },
  });

  const section = container.children[0];
  assert.equal(section.tagName, "SECTION");
  assert.equal(section.className, "suggestions-panel");
  assert.equal(section.children.length, 2);
  assert.equal(section.children[0].tagName, "H2");
  assert.equal(section.children[0].textContent, "Suggestions");
  const grid = section.children[1];
  assert.equal(grid.className, "suggestions-grid");
  assert.equal(grid.children.length, 1);

  const card = grid.children[0];
  assert.equal(card.tagName, "A");
  assert.equal(card.className, "suggestion-card");
  assert.equal(card.href, "/tools/good/good");
  assert.deepEqual(collectTags(card), ["SPAN", "SPAN", "SPAN"]);
  assert.equal(card.children[0].className, "suggestion-card-emoji");
  assert.equal(card.children[0].textContent, MALICIOUS_EMOJI);
  assert.equal(card.children[1].className, "suggestion-card-title");
  assert.equal(card.children[1].textContent, MALICIOUS_HTML);
  assert.equal(card.children[2].className, "suggestion-card-desc");
  assert.equal(card.children[2].textContent, MALICIOUS_DESC);
  card.children.forEach((child) => assert.equal(child.children.length, 0));
});

test("emoji keyboard messages are created with textContent", async () => {
  const doc = new FakeDocument();
  const grid = doc.register("emoji-grid", new FakeElement("div"));
  const pager = doc.register("emoji-pager", new FakeElement("div"));
  for (const id of [
    "category-tabs",
    "emoji-search",
    "toast",
    "pager-prev",
    "pager-next",
    "pager-info",
    "tab-arrow-left",
    "tab-arrow-right",
  ]) {
    doc.register(id, new FakeElement("div"));
  }

  const sandbox = createBaseSandbox({
    document: doc,
    fetch: () => Promise.reject(new Error("offline")),
  });
  vm.createContext(sandbox);
  let source = read("tools/emoji-keyboard/emoji-keyboard.js");
  source = source.replace(
    /\n\}\)\(\);\s*$/,
    "\nwindow.__testRenderMessage = renderMessage;\n})();\n"
  );
  vm.runInContext(source, sandbox, { filename: "tools/emoji-keyboard/emoji-keyboard.js" });

  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(grid.children.length, 1);
  assert.equal(grid.children[0].className, "emoji-grid-message");
  assert.equal(grid.children[0].textContent, "Could not load emojis");
  assert.equal(pager.hidden, true);

  sandbox.__testRenderMessage(MALICIOUS_HTML);
  assert.equal(grid.children.length, 1);
  const message = grid.children[0];
  assert.equal(message.className, "emoji-grid-message");
  assert.equal(message.textContent, MALICIOUS_HTML);
  assert.equal(message.children.length, 0);
  assert.deepEqual(collectTags(grid), ["DIV"]);
});

function runNewYearCountdown(dateString) {
  const doc = new FakeDocument();
  const yearLabel = doc.register("ny-year-label", new FakeElement("div"));
  const targetLine = doc.register("ny-target-line", new FakeElement("div"));

  class MockDate extends Date {
    toLocaleString() {
      return dateString;
    }
    toLocaleDateString() {
      return dateString;
    }
  }

  const sandbox = createBaseSandbox({
    document: doc,
    Date: MockDate,
  });
  vm.createContext(sandbox);
  vm.runInContext(
    read("tools/new-year-countdown/new-year-countdown.js"),
    sandbox,
    { filename: "tools/new-year-countdown/new-year-countdown.js" }
  );

  return { yearLabel, targetLine };
}

test("new year countdown keeps strong structure but inserts values as text", () => {
  for (const value of ["Friday, January 1, 2027", MALICIOUS_HTML]) {
    const { yearLabel, targetLine } = runNewYearCountdown(value);
    assert.equal(yearLabel.children.length, 1);
    assert.equal(yearLabel.children[0].tagName, "STRONG");
    assert.match(yearLabel.children[0].textContent, /^\d{4}$/);
    assert.equal(yearLabel.children[0].children.length, 0);

    assert.equal(targetLine.children.length, 1);
    assert.equal(targetLine.children[0].tagName, "STRONG");
    assert.equal(targetLine.children[0].textContent, value);
    assert.equal(targetLine.children[0].children.length, 0);
    assert.deepEqual(collectTags(targetLine), ["STRONG"]);
    assert.ok(targetLine.textContent.includes(value));
  }
});

test("HTML pages using include.js have no inline executable scripts or handlers", () => {
  const htmlFiles = [
    "index.html",
    "pages/app.html",
    "pages/privacy.html",
    "pages/about.html",
    "pages/terms.html",
    "pages/legal.html",
    "pages/philosophy.html",
    "ui/up-page.html",
  ];
  for (const file of htmlFiles) {
    const html = read(file);
    for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi)) {
      const attrs = match[1] || "";
      if (/\bsrc\s*=/i.test(attrs)) continue;
      if (/application\/ld\+json/i.test(attrs)) continue;
      assert.fail(`inline executable script found in ${file}`);
    }
    assert.equal(
      /<[^>]+\son[a-z]+\s*=/i.test(html),
      false,
      `inline event handler found in ${file}`
    );
  }
});

test("application scripts avoid eval, new Function, document.write and insertAdjacentHTML", () => {
  const files = [
    "ui/include.js",
    "ui/navbar.js",
    "ui/favicon.js",
    "ui/season.js",
    "ui/app-page.js",
    "ui/privacy-page.js",
    "tools/emoji-keyboard/emoji-keyboard.js",
    "tools/new-year-countdown/new-year-countdown.js",
    "tools/clock/clock.js",
    "tools/stopwatch/stopwatch.js",
    "tools/timer/timer.js",
    "tools/qr-gen/qr-gen.js",
    "tools/note/note.js",
  ];
  for (const file of files) {
    const source = read(file);
    assert.equal(/\beval\s*\(/.test(source), false, `eval() found in ${file}`);
    assert.equal(/\bnew\s+Function\b/.test(source), false, `new Function found in ${file}`);
    assert.equal(/document\.write\s*\(/.test(source), false, `document.write found in ${file}`);
    assert.equal(/insertAdjacentHTML/.test(source), false, `insertAdjacentHTML found in ${file}`);
    assert.equal(/setTimeout\s*\(\s*["'`]/.test(source), false, `string setTimeout found in ${file}`);
  }
});
