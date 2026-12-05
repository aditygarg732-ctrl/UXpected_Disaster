export const KEYPAD_LABELS = [
  '7',
  '8',
  '9',
  '+',
  '4',
  '5',
  '6',
  '-',
  '1',
  '2',
  '3',
  'x',
  'Clear',
  '0',
  '=',
];

export const CALC_OPERATORS = ['+', '-', 'x'];

export function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function shuffleDifferentOrder(prev) {
  const next = shuffleArray(prev);
  if (next.every((val, idx) => val === prev[idx]) && next.length > 1) {
    [next[0], next[1]] = [next[1], next[0]];
  }
  return next;
}

export function generateCalcQuestion(preferredOp, excludeQuestions = []) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const op =
      preferredOp || CALC_OPERATORS[Math.floor(Math.random() * CALC_OPERATORS.length)];
    let a;
    let b;
    let answer;

    if (op === '+') {
      a = 10 + Math.floor(Math.random() * 89);
      b = 5 + Math.floor(Math.random() * 94);
      answer = a + b;
    } else if (op === '-') {
      a = 15 + Math.floor(Math.random() * 85);
      b = 2 + Math.floor(Math.random() * (a - 3));
      answer = a - b;
    } else {
      a = 2 + Math.floor(Math.random() * 18);
      b = 2 + Math.floor(Math.random() * 14);
      answer = a * b;
    }

    const text = `What is ${a} ${op} ${b}?`;
    if (!excludeQuestions.includes(text)) {
      return { a, b, op, answer, text };
    }
  }

  const offset = excludeQuestions.length;
  const a = 11 + (offset % 50);
  const b = 13 + (offset % 30);
  return { a, b, op: '+', answer: a + b, text: `What is ${a} + ${b}?` };
}

export function evaluateExpression(expr) {
  const cleaned = expr.replace(/\s+/g, '');
  if (!cleaned) return null;

  const tokens = [];
  let i = 0;

  while (i < cleaned.length) {
    const ch = cleaned[i];
    const expectNumber = tokens.length === 0 || typeof tokens[tokens.length - 1] === 'string';

    if (expectNumber) {
      let numStr = '';
      if (ch === '-') {
        numStr += ch;
        i += 1;
      }
      while (i < cleaned.length && cleaned[i] >= '0' && cleaned[i] <= '9') {
        numStr += cleaned[i];
        i += 1;
      }
      if (!numStr || numStr === '-') return null;
      tokens.push(Number(numStr));
    } else if (ch === '+' || ch === '-' || ch === 'x' || ch === '*') {
      tokens.push(ch === '*' ? 'x' : ch);
      i += 1;
    } else {
      return null;
    }
  }

  if (tokens.length === 0 || typeof tokens[tokens.length - 1] !== 'number') {
    return null;
  }

  const additiveTokens = [tokens[0]];
  for (let j = 1; j < tokens.length; j += 2) {
    const op = tokens[j];
    const rhs = tokens[j + 1];
    if (op === 'x') {
      additiveTokens[additiveTokens.length - 1] *= rhs;
    } else {
      additiveTokens.push(op, rhs);
    }
  }

  let total = additiveTokens[0];
  for (let j = 1; j < additiveTokens.length; j += 2) {
    const op = additiveTokens[j];
    const rhs = additiveTokens[j + 1];
    if (op === '+') {
      total += rhs;
    } else {
      total -= rhs;
    }
  }

  return Number.isFinite(total) ? total : null;
}
