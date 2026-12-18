const display = document.getElementById("display");
const expressionEl = document.getElementById("calc-expression");
const historyList = document.getElementById("history-list");
const historyEmpty = document.getElementById("history-empty");
const clearHistoryBtn = document.getElementById("clear-history");
const memoryIndicator = document.getElementById("memory-indicator");
const scientificRow = document.getElementById("scientific-row");
const scientificToggle = document.getElementById("toggle-scientific");

const OPERATORS = ["+", "-", "*", "/", "^"];
const SYMBOLS = { "+": "+", "-": "−", "*": "×", "/": "÷", "^": "^" };
const PRECEDENCE = { "+": 1, "-": 1, "*": 2, "/": 2, "^": 3 };
const MAX_HISTORY = 20;

const DIGIT_BUTTONS = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
};

const OPERATOR_BUTTONS = {
  add: "+",
  subtract: "-",
  multiply: "*",
  divide: "/",
  power: "^",
};

let tokens = [];
let currentInput = "0";
let awaitingNumber = false;
let justEvaluated = false;
let errorState = false;
let lastExpression = "";
let memory = 0;
let history = [];

function isOperator(token) {
  return OPERATORS.includes(token);
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return "";
  const normalized = Math.abs(value) < 1e-12 ? 0 : value;
  const rounded = Number.parseFloat(normalized.toPrecision(12));
  if (Object.is(rounded, -0)) return "0";
  return rounded.toString();
}

function resetState() {
  tokens = [];
  currentInput = "0";
  awaitingNumber = false;
  justEvaluated = false;
  errorState = false;
  lastExpression = "";
}

function renderExpression() {
  const parts = tokens.map((token) =>
    isOperator(token) ? SYMBOLS[token] : token,
  );
  if (!awaitingNumber && !errorState) {
    parts.push(currentInput);
  }
  return parts.join(" ");
}

function render() {
  if (errorState) {
    display.value = "Error";
    expressionEl.textContent = "";
    expressionEl.title = "";
    return;
  }

  display.value = currentInput;

  let expression;
  if (justEvaluated) {
    expression = lastExpression ? `${lastExpression} =` : "";
  } else {
    expression = renderExpression();
  }
  expressionEl.textContent = expression;
  expressionEl.title = expression;
}

function setError() {
  tokens = [];
  currentInput = "0";
  awaitingNumber = false;
  justEvaluated = false;
  errorState = true;
  lastExpression = "";
  render();
}

function clearAll() {
  resetState();
  render();
}

function clearEntry() {
  if (errorState || justEvaluated) {
    clearAll();
    return;
  }
  if (awaitingNumber) return;
  currentInput = "0";
  render();
}

function backspace() {
  if (errorState) {
    clearAll();
    return;
  }
  if (justEvaluated) return;

  if (awaitingNumber) {
    tokens.pop();
    currentInput = tokens.length ? tokens.pop() : "0";
    awaitingNumber = false;
    render();
    return;
  }

  if (currentInput.length > 1) {
    const next = currentInput.slice(0, -1);
    currentInput = next === "" || next === "-" ? "0" : next;
  } else if (tokens.length && isOperator(tokens[tokens.length - 1])) {
    tokens.pop();
    currentInput = tokens.length ? tokens.pop() : "0";
  } else {
    currentInput = "0";
  }

  render();
}

function appendNumber(number) {
  if (errorState || justEvaluated) {
    resetState();
  }

  if (awaitingNumber) {
    currentInput = number;
    awaitingNumber = false;
  } else if (currentInput === "0") {
    currentInput = number;
  } else {
    currentInput += number;
  }

  render();
}

function appendDecimal() {
  if (errorState || justEvaluated) {
    resetState();
  }

  if (awaitingNumber) {
    currentInput = "0.";
    awaitingNumber = false;
  } else if (!currentInput.includes(".")) {
    currentInput += ".";
  }

  render();
}

function setOperation(op) {
  if (errorState) {
    clearAll();
    return;
  }

  if (justEvaluated) {
    tokens = [];
    awaitingNumber = false;
    justEvaluated = false;
    lastExpression = "";
  }

  if (!awaitingNumber) {
    tokens.push(currentInput);
  }

  if (tokens.length && isOperator(tokens[tokens.length - 1])) {
    tokens[tokens.length - 1] = op;
  } else {
    tokens.push(op);
  }

  awaitingNumber = true;
  currentInput = "0";
  render();
}

function insertPi() {
  if (errorState || justEvaluated) {
    resetState();
  }
  currentInput = formatNumber(Math.PI);
  awaitingNumber = false;
  render();
}

function applyUnary(kind) {
  if (errorState) {
    clearAll();
    return;
  }
  if (awaitingNumber) return;

  const value = Number.parseFloat(currentInput);
  if (Number.isNaN(value)) return;

  let result;
  switch (kind) {
    case "sqrt":
      if (value < 0) {
        setError();
        return;
      }
      result = Math.sqrt(value);
      break;
    case "square":
      result = value * value;
      break;
    case "reciprocal":
      if (value === 0) {
        setError();
        return;
      }
      result = 1 / value;
      break;
    default:
      return;
  }

  if (!Number.isFinite(result)) {
    setError();
    return;
  }

  currentInput = formatNumber(result);
  if (justEvaluated) {
    lastExpression = "";
  }
  render();
}

function toggleSign() {
  if (errorState) {
    clearAll();
    return;
  }
  if (awaitingNumber) return;
  if (currentInput === "0") return;

  if (currentInput.startsWith("-")) {
    currentInput = currentInput.slice(1);
  } else {
    currentInput = "-" + currentInput;
  }

  if (currentInput === "-0") {
    currentInput = "0";
  }
  if (justEvaluated) {
    lastExpression = "";
  }
  render();
}

function applyPercent() {
  if (errorState) {
    clearAll();
    return;
  }
  if (awaitingNumber) return;

  const value = Number.parseFloat(currentInput);
  if (Number.isNaN(value)) return;

  const lastOp =
    tokens.length && isOperator(tokens[tokens.length - 1])
      ? tokens[tokens.length - 1]
      : null;
  const previousToken = tokens.length >= 2 ? tokens[tokens.length - 2] : null;

  let result;
  if (
    (lastOp === "+" || lastOp === "-") &&
    previousToken !== null &&
    !Number.isNaN(Number.parseFloat(previousToken))
  ) {
    result = Number.parseFloat(previousToken) * (value / 100);
  } else {
    result = value / 100;
  }

  if (!Number.isFinite(result)) {
    setError();
    return;
  }

  currentInput = formatNumber(result);
  if (justEvaluated) {
    lastExpression = "";
  }
  render();
}

function applyTopOperator(values, operators) {
  const b = values.pop();
  const a = values.pop();
  const op = operators.pop();
  if (a === undefined || b === undefined || op === undefined) return false;

  let result;
  switch (op) {
    case "+":
      result = a + b;
      break;
    case "-":
      result = a - b;
      break;
    case "*":
      result = a * b;
      break;
    case "/":
      if (b === 0) return false;
      result = a / b;
      break;
    case "^":
      result = Math.pow(a, b);
      break;
    default:
      return false;
  }

  if (!Number.isFinite(result)) return false;
  values.push(result);
  return true;
}

function evaluate(expression) {
  if (!expression.length) return null;

  const values = [];
  const operators = [];

  for (let i = 0; i < expression.length; i += 1) {
    const token = expression[i];
    if (i % 2 === 0) {
      const value = Number.parseFloat(token);
      if (Number.isNaN(value)) return null;
      values.push(value);
      continue;
    }

    if (!isOperator(token)) return null;

    while (operators.length) {
      const top = operators[operators.length - 1];
      const shouldApply =
        PRECEDENCE[top] > PRECEDENCE[token] ||
        (PRECEDENCE[top] === PRECEDENCE[token] && token !== "^");
      if (!shouldApply) break;
      if (!applyTopOperator(values, operators)) return null;
    }
    operators.push(token);
  }

  while (operators.length) {
    if (!applyTopOperator(values, operators)) return null;
  }

  if (values.length !== 1 || !Number.isFinite(values[0])) return null;
  return values[0];
}

function renderHistory() {
  if (!historyList) return;
  historyList.replaceChildren();

  if (historyEmpty) {
    historyEmpty.hidden = history.length > 0;
  }

  for (const item of history) {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "calc-history-item";
    button.title = "Use this result";

    const expressionSpan = document.createElement("span");
    expressionSpan.className = "calc-history-expr";
    expressionSpan.textContent = `${item.expression} =`;

    const resultSpan = document.createElement("span");
    resultSpan.className = "calc-history-result";
    resultSpan.textContent = item.result;

    button.append(expressionSpan, resultSpan);
    button.addEventListener("click", (event) => {
      if (errorState) resetState();
      tokens = [];
      awaitingNumber = false;
      justEvaluated = true;
      lastExpression = "";
      currentInput = item.result;
      render();
      if (event.detail > 0) button.blur();
    });

    li.append(button);
    historyList.append(li);
  }
}

function addHistory(expression, result) {
  history.unshift({ expression, result });
  if (history.length > MAX_HISTORY) {
    history = history.slice(0, MAX_HISTORY);
  }
  renderHistory();
}

function clearHistory() {
  history = [];
  renderHistory();
}

function calculate() {
  if (errorState) return;

  const expression = tokens.slice();
  if (!awaitingNumber) {
    expression.push(currentInput);
  }

  while (expression.length && isOperator(expression[expression.length - 1])) {
    expression.pop();
  }
  if (!expression.length) return;

  const expressionText = expression
    .map((token) => (isOperator(token) ? SYMBOLS[token] : token))
    .join(" ");

  const result = evaluate(expression);
  if (result === null) {
    setError();
    return;
  }

  const formatted = formatNumber(result);
  if (!formatted) {
    setError();
    return;
  }

  currentInput = formatted;
  tokens = [];
  awaitingNumber = false;
  justEvaluated = true;
  lastExpression = expressionText;

  if (expression.length > 1) {
    addHistory(expressionText, formatted);
  }
  render();
}

function currentValue() {
  if (errorState) return 0;
  const value = Number.parseFloat(currentInput);
  return Number.isNaN(value) ? 0 : value;
}

function updateMemoryIndicator() {
  if (!memoryIndicator) return;
  const hasMemory = memory !== 0;
  memoryIndicator.hidden = !hasMemory;
  memoryIndicator.textContent = hasMemory ? `M ${formatNumber(memory)}` : "";
}

function memoryClear() {
  memory = 0;
  updateMemoryIndicator();
}

function memoryRecall() {
  if (errorState) resetState();
  currentInput = formatNumber(memory);
  awaitingNumber = false;
  justEvaluated = false;
  lastExpression = "";
  render();
}

function memoryAdd(direction) {
  if (errorState) return;
  memory += direction * currentValue();
  updateMemoryIndicator();
}

function memoryStore() {
  if (errorState) return;
  memory = currentValue();
  updateMemoryIndicator();
}

function setScientificMode(enabled) {
  if (!scientificRow || !scientificToggle) return;
  scientificRow.hidden = !enabled;
  scientificToggle.setAttribute("aria-expanded", enabled ? "true" : "false");
  scientificToggle.textContent = enabled ? "Standard" : "Scientific";
  scientificToggle.title = enabled
    ? "Switch back to the standard calculator"
    : "Show the scientific functions";
}

function bindButton(id, handler) {
  const button = document.getElementById(id);
  if (!button) return;
  button.addEventListener("click", (event) => {
    handler(event);
    if (event.detail > 0) button.blur();
  });
}

bindButton("clear", clearAll);
bindButton("clear-entry", clearEntry);
bindButton("backspace", backspace);
bindButton("decimal", appendDecimal);
bindButton("equals", calculate);
bindButton("percent", applyPercent);
bindButton("sign", toggleSign);
bindButton("sqrt", () => applyUnary("sqrt"));
bindButton("square", () => applyUnary("square"));
bindButton("reciprocal", () => applyUnary("reciprocal"));
bindButton("pi", insertPi);
bindButton("memory-clear", memoryClear);
bindButton("memory-recall", memoryRecall);
bindButton("memory-add", () => memoryAdd(1));
bindButton("memory-subtract", () => memoryAdd(-1));
bindButton("memory-store", memoryStore);

if (clearHistoryBtn) {
  clearHistoryBtn.addEventListener("click", (event) => {
    clearHistory();
    if (event.detail > 0) clearHistoryBtn.blur();
  });
}

if (scientificToggle) {
  scientificToggle.addEventListener("click", (event) => {
    const expanded = scientificToggle.getAttribute("aria-expanded") === "true";
    setScientificMode(!expanded);
    if (event.detail > 0) scientificToggle.blur();
  });
}

for (const [id, digit] of Object.entries(DIGIT_BUTTONS)) {
  bindButton(id, () => appendNumber(digit));
}

for (const [id, op] of Object.entries(OPERATOR_BUTTONS)) {
  bindButton(id, () => setOperation(op));
}

document.addEventListener("keydown", (event) => {
  const target = event.target;
  if (
    target instanceof Element &&
    target !== display &&
    target.closest('input, textarea, select, a, [contenteditable="true"]')
  ) {
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (
    event.key === "Enter" &&
    target instanceof Element &&
    target.closest("button")
  ) {
    return;
  }

  if (event.key >= "0" && event.key <= "9") {
    event.preventDefault();
    appendNumber(event.key);
  } else if (event.key === "." || event.key === ",") {
    event.preventDefault();
    appendDecimal();
  } else if (OPERATORS.includes(event.key)) {
    event.preventDefault();
    setOperation(event.key);
  } else if (event.key === "%") {
    event.preventDefault();
    applyPercent();
  } else if (event.key.toLowerCase() === "r") {
    event.preventDefault();
    applyUnary("sqrt");
  } else if (event.key === "Enter" || event.key === "=") {
    event.preventDefault();
    calculate();
  } else if (event.key === "Escape") {
    event.preventDefault();
    clearAll();
  } else if (event.key === "Backspace") {
    event.preventDefault();
    backspace();
  } else if (event.key === "Delete") {
    event.preventDefault();
    clearEntry();
  }
});

setScientificMode(false);
updateMemoryIndicator();
renderHistory();
render();
