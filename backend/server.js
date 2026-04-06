const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

/**
 * Safely evaluate a mathematical expression string.
 * Supports +, -, *, /, and % operators with proper order of operations.
 * Does NOT use eval().
 */
function calculate(expression) {
  // Replace display symbols with actual operators
  let expr = expression.replace(/x/g, "*").replace(/÷/g, "/");

  // Validate: only allow digits, operators, decimal points, parentheses, and whitespace
  if (!/^[\d+\-*/%.() ]+$/.test(expr)) {
    throw new Error("Invalid characters in expression");
  }

  // Tokenize the expression into numbers and operators
  const tokens = tokenize(expr);

  // Parse and evaluate using recursive descent (respects operator precedence)
  const result = parseExpression(tokens, { pos: 0 });

  if (!isFinite(result)) {
    throw new Error("Division by zero or invalid result");
  }

  // Return a clean string representation
  const rounded = parseFloat(result.toPrecision(12));
  return String(rounded);
}

/**
 * Tokenize the expression string into an array of numbers and operator strings.
 */
function tokenize(expr) {
  const tokens = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    if (ch === " ") {
      i++;
      continue;
    }

    // Number (including decimals)
    if (isDigitOrDot(ch)) {
      let num = "";
      while (i < expr.length && isDigitOrDot(expr[i])) {
        num += expr[i];
        i++;
      }
      tokens.push({ type: "number", value: parseFloat(num) });
      continue;
    }

    // Handle unary minus/plus: at start, after an operator, or after '('
    if (
      (ch === "-" || ch === "+") &&
      (tokens.length === 0 ||
        tokens[tokens.length - 1].type === "operator" ||
        tokens[tokens.length - 1].type === "lparen")
    ) {
      let num = ch;
      i++;
      while (i < expr.length && isDigitOrDot(expr[i])) {
        num += expr[i];
        i++;
      }
      if (num === "-" || num === "+") {
        throw new Error("Invalid expression");
      }
      tokens.push({ type: "number", value: parseFloat(num) });
      continue;
    }

    if (ch === "(") {
      tokens.push({ type: "lparen" });
      i++;
      continue;
    }

    if (ch === ")") {
      tokens.push({ type: "rparen" });
      i++;
      continue;
    }

    if (["+", "-", "*", "/", "%"].includes(ch)) {
      tokens.push({ type: "operator", value: ch });
      i++;
      continue;
    }

    throw new Error(`Unexpected character: ${ch}`);
  }

  return tokens;
}

function isDigitOrDot(ch) {
  return (ch >= "0" && ch <= "9") || ch === ".";
}

/**
 * Recursive descent parser for expression evaluation.
 * Handles operator precedence: +/- (low) then *\/\/% (high).
 */
function parseExpression(tokens, ctx) {
  let left = parseTerm(tokens, ctx);

  while (
    ctx.pos < tokens.length &&
    tokens[ctx.pos].type === "operator" &&
    (tokens[ctx.pos].value === "+" || tokens[ctx.pos].value === "-")
  ) {
    const op = tokens[ctx.pos].value;
    ctx.pos++;
    const right = parseTerm(tokens, ctx);
    left = op === "+" ? left + right : left - right;
  }

  return left;
}

function parseTerm(tokens, ctx) {
  let left = parseFactor(tokens, ctx);

  while (
    ctx.pos < tokens.length &&
    tokens[ctx.pos].type === "operator" &&
    (tokens[ctx.pos].value === "*" ||
      tokens[ctx.pos].value === "/" ||
      tokens[ctx.pos].value === "%")
  ) {
    const op = tokens[ctx.pos].value;
    ctx.pos++;
    const right = parseFactor(tokens, ctx);
    if (op === "*") left = left * right;
    else if (op === "/") left = left / right;
    else left = left % right;
  }

  return left;
}

function parseFactor(tokens, ctx) {
  if (ctx.pos >= tokens.length) {
    throw new Error("Unexpected end of expression");
  }

  const token = tokens[ctx.pos];

  if (token.type === "number") {
    ctx.pos++;
    return token.value;
  }

  if (token.type === "lparen") {
    ctx.pos++; // skip '('
    const value = parseExpression(tokens, ctx);
    if (
      ctx.pos >= tokens.length ||
      tokens[ctx.pos].type !== "rparen"
    ) {
      throw new Error("Missing closing parenthesis");
    }
    ctx.pos++; // skip ')'
    return value;
  }

  throw new Error(`Unexpected token: ${JSON.stringify(token)}`);
}

// ─── API Endpoint ────────────────────────────────────────────────

app.post("/calculate", (req, res) => {
  const { expression } = req.body;

  if (!expression || typeof expression !== "string") {
    return res.status(400).json({ error: "Expression is required" });
  }

  try {
    const result = calculate(expression.trim());
    return res.json({ result });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Calculator backend running on http://localhost:${PORT}`);
});
