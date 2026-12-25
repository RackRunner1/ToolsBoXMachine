"use strict";

class FakeTextNode {
  constructor(text) {
    this.nodeType = 3;
    this.textContent = String(text);
    this.parentNode = null;
  }
}

class FakeFragment {
  constructor() {
    this.nodeType = 11;
    this.childNodes = [];
    this.children = [];
    this.parentNode = null;
  }

  appendChild(node) {
    if (node.nodeType === 11) {
      for (const child of [...node.childNodes]) this.appendChild(child);
      return node;
    }
    node.parentNode = this;
    this.childNodes.push(node);
    if (node.nodeType === 1) this.children.push(node);
    return node;
  }

  append(...nodes) {
    for (const node of nodes) {
      this.appendChild(
        typeof node === "string" ? new FakeTextNode(node) : node
      );
    }
  }

  get textContent() {
    return this.childNodes.map((node) => node.textContent || "").join("");
  }
}

class FakeElement {
  constructor(tagName) {
    this.nodeType = 1;
    this.tagName = String(tagName).toUpperCase();
    this.childNodes = [];
    this.children = [];
    this.parentNode = null;
    this.attributes = {};
    this.style = {};
    this.dataset = {};
    this._className = "";
    this._listeners = {};
    this.hidden = false;
    this.disabled = false;
    this.value = "";
    this.id = "";
    this.href = "";
    this.title = "";
    this.download = "";
    this.tabIndex = 0;
    this.draggable = false;
  }

  get className() {
    return this._className;
  }

  set className(value) {
    this._className = String(value);
  }

  get classList() {
    const el = this;
    const classes = () =>
      new Set(el._className.split(/\s+/).filter(Boolean));
    const write = (set) => {
      el._className = [...set].join(" ");
    };
    return {
      add(...names) {
        const set = classes();
        names.forEach((name) => set.add(name));
        write(set);
      },
      remove(...names) {
        const set = classes();
        names.forEach((name) => set.delete(name));
        write(set);
      },
      toggle(name, force) {
        const set = classes();
        const shouldAdd = force === undefined ? !set.has(name) : Boolean(force);
        if (shouldAdd) set.add(name);
        else set.delete(name);
        write(set);
        return shouldAdd;
      },
      contains(name) {
        return classes().has(name);
      },
    };
  }

  get innerHTML() {
    return "";
  }

  set innerHTML(value) {
    throw new Error(
      `Unexpected innerHTML assignment on <${this.tagName.toLowerCase()}>: ${String(
        value
      ).slice(0, 80)}`
    );
  }

  setAttribute(name, value) {
    const key = String(name);
    const val = String(value);
    this.attributes[key] = val;
    if (key === "class") this._className = val;
    if (key === "id") this.id = val;
  }

  getAttribute(name) {
    const key = String(name);
    if (key === "class") return this._className;
    return Object.prototype.hasOwnProperty.call(this.attributes, key)
      ? this.attributes[key]
      : null;
  }

  appendChild(node) {
    if (!node) return node;
    if (node.nodeType === 11) {
      for (const child of [...node.childNodes]) this.appendChild(child);
      return node;
    }
    if (node.parentNode && typeof node.parentNode.removeChild === "function") {
      node.parentNode.removeChild(node);
    }
    node.parentNode = this;
    this.childNodes.push(node);
    if (node.nodeType === 1) this.children.push(node);
    return node;
  }

  removeChild(node) {
    this.childNodes = this.childNodes.filter((child) => child !== node);
    this.children = this.children.filter((child) => child !== node);
    node.parentNode = null;
    return node;
  }

  append(...nodes) {
    for (const node of nodes) {
      this.appendChild(
        typeof node === "string" ? new FakeTextNode(node) : node
      );
    }
  }

  before(node) {
    if (!this.parentNode) return;
    const parent = this.parentNode;
    const index = parent.childNodes.indexOf(this);
    if (node.nodeType === 11) {
      for (const child of [...node.childNodes]) this.before(child);
      return;
    }
    if (node.parentNode) node.parentNode.removeChild(node);
    node.parentNode = parent;
    parent.childNodes.splice(index, 0, node);
    if (node.nodeType === 1) parent.children.splice(index, 0, node);
  }

  get textContent() {
    return this.childNodes.map((node) => node.textContent || "").join("");
  }

  set textContent(value) {
    this.childNodes = [];
    this.children = [];
    if (value !== null && value !== undefined && String(value) !== "") {
      this.appendChild(new FakeTextNode(String(value)));
    }
  }

  addEventListener(type, listener) {
    if (!this._listeners[type]) this._listeners[type] = [];
    this._listeners[type].push(listener);
  }

  dispatchEvent(type, event = {}) {
    for (const listener of this._listeners[type] || []) {
      listener(event);
    }
  }

  contains(node) {
    if (node === this) return true;
    return this.children.some((child) => child.contains(node));
  }

  getBoundingClientRect() {
    return { left: 0, top: 0, right: 100, bottom: 20, width: 100, height: 20 };
  }

  focus() {}
  blur() {}
  scrollIntoView() {}
  scrollBy() {}

  querySelector(selector) {
    const match = (el) => {
      if (selector.startsWith(".")) {
        return el.classList.contains(selector.slice(1));
      }
      if (selector.startsWith("#")) {
        return el.id === selector.slice(1);
      }
      return el.tagName === selector.toUpperCase();
    };
    const visit = (el) => {
      for (const child of el.children) {
        if (match(child)) return child;
        const nested = visit(child);
        if (nested) return nested;
      }
      return null;
    };
    return visit(this);
  }

  querySelectorAll(selector) {
    const found = [];
    const match = (el) => {
      if (selector.startsWith(".")) {
        return el.classList.contains(selector.slice(1));
      }
      if (selector.startsWith("#")) {
        return el.id === selector.slice(1);
      }
      return el.tagName === selector.toUpperCase();
    };
    const visit = (el) => {
      for (const child of el.children) {
        if (match(child)) found.push(child);
        visit(child);
      }
    };
    visit(this);
    return found;
  }
}

class FakeDocument {
  constructor() {
    this.documentElement = new FakeElement("html");
    this.documentElement.lang = "en";
    this.body = new FakeElement("body");
    this.elements = new Map();
    this._listeners = {};
  }

  register(id, element) {
    if (!element) element = new FakeElement("div");
    element.id = id;
    this.elements.set(id, element);
    return element;
  }

  createElement(tagName) {
    if (String(tagName).toLowerCase() === "canvas") {
      const canvas = new FakeElement("canvas");
      canvas.width = 0;
      canvas.height = 0;
      canvas.getContext = () => ({
        clearRect() {},
        fillText() {},
        measureText() {
          return { width: 10 };
        },
        getImageData() {
          return { data: new Uint8ClampedArray(4) };
        },
      });
      return canvas;
    }
    return new FakeElement(tagName);
  }

  createTextNode(text) {
    return new FakeTextNode(text);
  }

  createDocumentFragment() {
    return new FakeFragment();
  }

  getElementById(id) {
    return this.elements.get(id) || null;
  }

  querySelector() {
    return null;
  }

  querySelectorAll() {
    return [];
  }

  addEventListener(type, listener) {
    if (!this._listeners[type]) this._listeners[type] = [];
    this._listeners[type].push(listener);
  }

  dispatchEvent(type, event = {}) {
    for (const listener of this._listeners[type] || []) listener(event);
  }
}

function collectTags(root, tags = []) {
  for (const child of root.children || []) {
    tags.push(child.tagName);
    collectTags(child, tags);
  }
  return tags;
}

module.exports = { FakeDocument, FakeElement, FakeTextNode, collectTags };
