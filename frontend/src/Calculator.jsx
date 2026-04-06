import React, { useState } from "react";
import "./Calculator.css";

const BUTTONS = [
  ["Clear", "Backspace", "%", "÷"],
  ["7", "8", "9", "x"],
  ["4", "5", "6", "-"],
  ["1", "2", "3", "+"],
  ["+/-", "0", ".", "="],
];

function Calculator() {
  const [expression, setExpression] = useState("");
  const [result, setResult] = useState(null);

  const handleButtonClick = async (label) => {
    // Clear – handled locally
    if (label === "Clear") {
      setExpression("");
      setResult(null);
      return;
    }

    // Backspace – handled locally
    if (label === "Backspace") {
      setExpression((prev) => prev.slice(0, -1));
      setResult(null);
      return;
    }

    // Toggle sign (+/-)
    if (label === "+/-") {
      setExpression((prev) => {
        if (!prev) return prev;
        if (prev.startsWith("-")) return prev.slice(1);
        return "-" + prev;
      });
      return;
    }

    // Equals – send to backend
    if (label === "=") {
      if (!expression.trim()) return;
      try {
        const response = await fetch("/calculate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expression }),
        });
        const data = await response.json();
        if (response.ok) {
          setResult(data.result);
        } else {
          setResult("Error: " + (data.error || "Unknown error"));
        }
      } catch {
        setResult("Error: Could not reach server");
      }
      return;
    }

    // Append number, operator, or decimal
    setResult(null);
    setExpression((prev) => prev + label);
  };

  return (
    <div className="calculator">
      <div className="display">
        <div className="expression">{expression || "0"}</div>
        {result !== null && <div className="result">{result}</div>}
      </div>
      <div className="buttons">
        {BUTTONS.map((row, ri) =>
          row.map((label) => (
            <button
              key={`${ri}-${label}`}
              className={`btn ${getButtonClass(label)}`}
              onClick={() => handleButtonClick(label)}
            >
              {label === "Backspace" ? "⌫" : label}
            </button>
          ))
        )}
      </div>
    </div>
  );
}

function getButtonClass(label) {
  if (label === "=") return "btn-equals";
  if (["+", "-", "x", "÷", "%"].includes(label)) return "btn-operator";
  if (label === "Clear" || label === "Backspace") return "btn-function";
  return "btn-number";
}

export default Calculator;
