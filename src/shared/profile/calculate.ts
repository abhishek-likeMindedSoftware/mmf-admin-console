import type { CalculationResultType, ProfileQuestionConfig } from '../api/console-types';
import { answerFact } from './rules';
import { isIsoDate, TEXT_LIMITS } from './validate';

/**
 * The calculation language (docs/mymassfuture/profile-question-types.md section 4): a small, safe expression parser
 * and evaluator. The API's ProfileCalculator gives the same results: both test suites run every case in
 * Documents/docs/mymassfuture/profile-calculation-cases.json.
 */
export type CalcValue = number | string | boolean | null | readonly unknown[];

type Node =
  | { kind: 'literal'; value: CalcValue }
  | { kind: 'ref'; name: string }
  | { kind: 'unary'; op: '-' | 'not'; operand: Node }
  | { kind: 'binary'; op: string; left: Node; right: Node }
  | { kind: 'call'; name: string; args: Node[] };

type Token =
  | { type: 'number'; value: number }
  | { type: 'string'; value: string }
  | { type: 'ref'; value: string }
  | { type: 'word'; value: string }
  | { type: 'op'; value: string }
  | { type: 'end' };

export type ParseResult = { ok: true; ast: Node } | { ok: false; error: string };

/** Argument counts: [min, max]; max null means any number. */
const FUNCTIONS: Readonly<Record<string, readonly [number, number | null]>> = {
  if: [3, 3],
  sum: [1, null],
  min: [1, null],
  max: [1, null],
  round: [1, 2],
  floor: [1, 1],
  ceil: [1, 1],
  abs: [1, 1],
  count: [1, 1],
  len: [1, 1],
  contains: [2, 2],
  coalesce: [1, null],
  concat: [1, null],
  upper: [1, 1],
  lower: [1, 1],
  today: [0, 0],
  year: [1, 1],
  age: [1, 1],
  years_between: [2, 2],
};

const COMPARISONS = new Set(['=', '!=', '<', '<=', '>', '>=']);
const MAX_ROUND_DIGITS = 10;
const CACHE_LIMIT = 500;

class CalcSyntaxError extends Error {}

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < text.length) {
    const c = text.charAt(i);
    if (/\s/.test(c)) {
      i += 1;
    } else if (/\d/.test(c)) {
      const match = /^\d+(\.\d+)?/.exec(text.slice(i));
      const raw = match?.[0] ?? c;
      tokens.push({ type: 'number', value: Number(raw) });
      i += raw.length;
    } else if (c === "'") {
      let value = '';
      i += 1;
      for (;;) {
        if (i >= text.length) throw new CalcSyntaxError('A text value is missing its closing quote.');
        if (text.charAt(i) === "'") {
          if (text.charAt(i + 1) === "'") {
            value += "'";
            i += 2;
            continue;
          }
          i += 1;
          break;
        }
        value += text.charAt(i);
        i += 1;
      }
      tokens.push({ type: 'string', value });
    } else if (c === '{') {
      const end = text.indexOf('}', i);
      const name = end < 0 ? '' : text.slice(i + 1, end);
      if (!/^[A-Za-z0-9_.]+$/.test(name)) throw new CalcSyntaxError('Write a question key or fact inside { }.');
      tokens.push({ type: 'ref', value: name });
      i = end + 1;
    } else if (/[a-z_]/.test(c)) {
      const raw = /^[a-z_][a-z0-9_]*/.exec(text.slice(i))?.[0] ?? c;
      tokens.push({ type: 'word', value: raw });
      i += raw.length;
    } else {
      const two = text.slice(i, i + 2);
      if (['<=', '>=', '!='].includes(two)) {
        tokens.push({ type: 'op', value: two });
        i += 2;
      } else if ('+-*/&=<>(),'.includes(c)) {
        tokens.push({ type: 'op', value: c });
        i += 1;
      } else {
        throw new CalcSyntaxError(`"${c}" cannot be used in a calculation.`);
      }
    }
  }
  tokens.push({ type: 'end' });
  return tokens;
}

function parseTokens(tokens: Token[]): Node {
  let position = 0;
  const peek = () => tokens[position] ?? { type: 'end' as const };
  const isOp = (value: string) => {
    const token = peek();
    return token.type === 'op' && token.value === value;
  };
  const isWord = (value: string) => {
    const token = peek();
    return token.type === 'word' && token.value === value;
  };
  const expect = (value: string) => {
    if (!isOp(value)) throw new CalcSyntaxError(`Expected "${value}".`);
    position += 1;
  };

  const binaryLevel = (next: () => Node, ops: (token: Token) => string | null) => (): Node => {
    let left = next();
    for (;;) {
      const op = ops(peek());
      if (!op) return left;
      position += 1;
      left = { kind: 'binary', op, left, right: next() };
    }
  };
  const opIn = (set: readonly string[]) => (token: Token) =>
    token.type === 'op' && set.includes(token.value) ? token.value : null;
  const word = (value: string) => (token: Token) => (token.type === 'word' && token.value === value ? value : null);

  const primary = (): Node => {
    const token = peek();
    position += 1;
    switch (token.type) {
      case 'number':
      case 'string':
        return { kind: 'literal', value: token.value };
      case 'ref':
        return { kind: 'ref', name: token.value };
      case 'word': {
        if (token.value === 'true' || token.value === 'false')
          return { kind: 'literal', value: token.value === 'true' };
        if (token.value === 'null') return { kind: 'literal', value: null };
        const arity = FUNCTIONS[token.value];
        if (!arity) throw new CalcSyntaxError(`"${token.value}" is not a function.`);
        expect('(');
        const args: Node[] = [];
        if (!isOp(')')) {
          args.push(expression());
          while (isOp(',')) {
            position += 1;
            args.push(expression());
          }
        }
        expect(')');
        const [min, max] = arity;
        if (args.length < min || (max !== null && args.length > max)) {
          throw new CalcSyntaxError(
            `${token.value}() takes ${max === min ? String(min) : `${String(min)} or more`} values.`,
          );
        }
        return { kind: 'call', name: token.value, args };
      }
      case 'op':
        if (token.value === '(') {
          const inner = expression();
          expect(')');
          return inner;
        }
        throw new CalcSyntaxError(`"${token.value}" is not expected here.`);
      case 'end':
        throw new CalcSyntaxError('The calculation ends too soon.');
    }
  };
  const unary = (): Node => {
    if (isOp('-')) {
      position += 1;
      return { kind: 'unary', op: '-', operand: unary() };
    }
    return primary();
  };
  const product = binaryLevel(unary, opIn(['*', '/']));
  const total = binaryLevel(product, opIn(['+', '-']));
  const joined = binaryLevel(total, opIn(['&']));
  const comparison = binaryLevel(joined, (token) =>
    token.type === 'op' && COMPARISONS.has(token.value) ? token.value : null,
  );
  const negation = (): Node => {
    if (isWord('not')) {
      position += 1;
      return { kind: 'unary', op: 'not', operand: negation() };
    }
    return comparison();
  };
  const conjunction = binaryLevel(negation, word('and'));
  const expression = binaryLevel(conjunction, word('or'));

  const ast = expression();
  if (peek().type !== 'end') throw new CalcSyntaxError('Something follows the end of the calculation.');
  return ast;
}

const cache = new Map<string, ParseResult>();

/** Parses an expression (cached), or returns the reason it does not parse. */
export function parseCalculation(expression: string): ParseResult {
  const cached = cache.get(expression);
  if (cached) return cached;
  let result: ParseResult;
  try {
    result = { ok: true, ast: parseTokens(tokenize(expression)) };
  } catch (error) {
    if (!(error instanceof CalcSyntaxError)) throw error;
    result = { ok: false, error: error.message };
  }
  if (cache.size >= CACHE_LIMIT) cache.clear();
  cache.set(expression, result);
  return result;
}

/** The names inside `{ }`: question keys and facts the expression reads. */
export function calculationReferences(expression: string): string[] {
  const parsed = parseCalculation(expression);
  if (!parsed.ok) return [];
  const names = new Set<string>();
  const visit = (node: Node) => {
    if (node.kind === 'ref') names.add(node.name);
    else if (node.kind === 'unary') visit(node.operand);
    else if (node.kind === 'binary') {
      visit(node.left);
      visit(node.right);
    } else if (node.kind === 'call') node.args.forEach(visit);
  };
  visit(parsed.ast);
  return [...names];
}

// ---------- evaluation ----------
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** The shortest round-trip text of a number, never "-0". */
const numberText = (value: number) => (value === 0 ? '0' : String(value));

export function calcText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return numberText(value);
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(calcText).join(', ');
  return '';
}

/** Only lists and scalars take part; anything else (an Address object) reads as null. */
function readFact(value: unknown): CalcValue {
  if (value === undefined || value === null) return null;
  if (typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean') return value;
  return Array.isArray(value) ? value : null;
}

function equal(a: unknown, b: unknown): boolean {
  if (a === null && b === null) return true;
  const scalar = (v: unknown) => typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean';
  return scalar(a) && typeof a === typeof b && a === b;
}

function ordered(op: string, a: unknown, b: unknown): boolean {
  const comparable = (isNumber(a) && isNumber(b)) || (typeof a === 'string' && typeof b === 'string');
  if (!comparable) return false;
  const [x, y] = [a, b];
  switch (op) {
    case '<':
      return x < y;
    case '<=':
      return x <= y;
    case '>':
      return x > y;
    default:
      return x >= y;
  }
}

/** sign(x) · floor(|x| · 10^d + 0.5) / 10^d: half away from zero, the same on both sides. */
export function roundHalfAway(value: number, digits: number): number {
  const factor = 10 ** digits;
  const result = (Math.sign(value) * Math.floor(Math.abs(value) * factor + 0.5)) / factor;
  return result === 0 ? 0 : result;
}

/** Whole years from one date to another: year(b) − year(a), minus 1 when b's month and day come first. */
function yearsBetween(from: unknown, to: unknown): number | null {
  if (!isIsoDate(from) || !isIsoDate(to)) return null;
  const years = Number(to.slice(0, 4)) - Number(from.slice(0, 4));
  return to.slice(5) < from.slice(5) ? years - 1 : years;
}

const blankValue = (value: unknown) => value === null || value === '' || (Array.isArray(value) && value.length === 0);

function call(name: string, args: CalcValue[], today: string): CalcValue {
  const [a, b, c] = [args[0] ?? null, args[1] ?? null, args[2] ?? null];
  const numbers = args.filter(isNumber);
  switch (name) {
    case 'if':
      return a === true ? b : c;
    case 'sum':
      return numbers.reduce((total, value) => total + value, 0);
    case 'min':
      return numbers.length ? Math.min(...numbers) : null;
    case 'max':
      return numbers.length ? Math.max(...numbers) : null;
    case 'round': {
      const digits = args.length > 1 ? b : 0;
      if (!isNumber(a) || !isNumber(digits) || !Number.isInteger(digits) || digits < 0 || digits > MAX_ROUND_DIGITS)
        return null;
      return roundHalfAway(a, digits);
    }
    case 'floor':
      return isNumber(a) ? Math.floor(a) : null;
    case 'ceil':
      return isNumber(a) ? Math.ceil(a) : null;
    case 'abs':
      return isNumber(a) ? Math.abs(a) : null;
    case 'count':
      return Array.isArray(a) ? a.length : a === null ? 0 : 1;
    case 'len':
      return calcText(a).length;
    case 'contains':
      return Array.isArray(a) && a.some((item: unknown) => equal(item, b));
    case 'coalesce':
      return args.find((value) => !blankValue(value)) ?? null;
    case 'concat':
      return args.map(calcText).join('');
    case 'upper':
      return calcText(a).toUpperCase();
    case 'lower':
      return calcText(a).toLowerCase();
    case 'today':
      return today;
    case 'year':
      return isIsoDate(a) ? Number(a.slice(0, 4)) : null;
    case 'age':
      return isIsoDate(a) && a <= today ? yearsBetween(a, today) : null;
    case 'years_between':
      return yearsBetween(a, b);
    default:
      return null;
  }
}

function evaluate(node: Node, facts: Readonly<Record<string, unknown>>, today: string): CalcValue {
  switch (node.kind) {
    case 'literal':
      return node.value;
    case 'ref':
      return readFact(facts[node.name.includes('.') ? node.name : answerFact(node.name)]);
    case 'unary': {
      const value = evaluate(node.operand, facts, today);
      return node.op === 'not' ? value !== true : isNumber(value) ? -value : null;
    }
    case 'call':
      return call(
        node.name,
        node.args.map((arg) => evaluate(arg, facts, today)),
        today,
      );
    case 'binary': {
      const left = evaluate(node.left, facts, today);
      const right = evaluate(node.right, facts, today);
      switch (node.op) {
        case 'and':
          return left === true && right === true;
        case 'or':
          return left === true || right === true;
        case '&':
          return calcText(left) + calcText(right);
        case '=':
          return equal(left, right);
        case '!=':
          return !equal(left, right);
        case '<':
        case '<=':
        case '>':
        case '>=':
          return ordered(node.op, left, right);
        default: {
          if (!isNumber(left) || !isNumber(right)) return null;
          if (node.op === '+') return left + right;
          if (node.op === '-') return left - right;
          if (node.op === '*') return left * right;
          return right === 0 ? null : left / right;
        }
      }
    }
  }
}

/** The raw value of an expression; one that does not parse gives null. */
export function evaluateCalculation(
  expression: string,
  facts: Readonly<Record<string, unknown>>,
  today: string,
): CalcValue {
  const parsed = parseCalculation(expression);
  if (!parsed.ok) return null;
  const value = evaluate(parsed.ast, facts, today);
  return value === 0 ? 0 : value;
}

/** Applies the result type (section 4 "Result type"). */
export function convertCalculation(
  value: CalcValue,
  resultType: CalculationResultType,
  decimals: number = TEXT_LIMITS.defaultDecimals,
): string | number | boolean | null {
  switch (resultType) {
    case 'number':
      return isNumber(value) ? roundHalfAway(value, decimals) : null;
    case 'currency':
      return isNumber(value) ? roundHalfAway(value, 0) : null;
    case 'text': {
      const text = value === null ? '' : calcText(value);
      return text === '' ? null : text;
    }
    case 'boolean':
      return typeof value === 'boolean' ? value : null;
    case 'date':
      return isIsoDate(value) ? value : null;
  }
}

/** A Calculation question's result from its config, or null when it has no expression. */
export function calculate(config: ProfileQuestionConfig, facts: Readonly<Record<string, unknown>>, today: string) {
  if (!config.expression) return null;
  return convertCalculation(
    evaluateCalculation(config.expression, facts, today),
    config.resultType ?? 'number',
    config.decimals,
  );
}
