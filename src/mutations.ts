import { createHash } from "node:crypto";
import ts from "typescript";

export interface Mutation {
  readonly id: string;
  readonly file: string;
  readonly line: number;
  readonly kind: string;
  readonly start: number;
  readonly end: number;
  readonly original: string;
  readonly replacement: string;
}

const SWAPS = new Map<ts.SyntaxKind, [string, string]>([
  [ts.SyntaxKind.LessThanToken, ["comparison", "<="]],
  [ts.SyntaxKind.LessThanEqualsToken, ["comparison", "<"]],
  [ts.SyntaxKind.GreaterThanToken, ["comparison", ">="]],
  [ts.SyntaxKind.GreaterThanEqualsToken, ["comparison", ">"]],
  [ts.SyntaxKind.EqualsEqualsToken, ["comparison", "!="]],
  [ts.SyntaxKind.ExclamationEqualsToken, ["comparison", "=="]],
  [ts.SyntaxKind.EqualsEqualsEqualsToken, ["comparison", "!=="]],
  [ts.SyntaxKind.ExclamationEqualsEqualsToken, ["comparison", "==="]],
  [ts.SyntaxKind.AmpersandAmpersandToken, ["logical", "||"]],
  [ts.SyntaxKind.BarBarToken, ["logical", "&&"]],
  [ts.SyntaxKind.PlusToken, ["arithmetic", "-"]],
  [ts.SyntaxKind.MinusToken, ["arithmetic", "+"]],
  [ts.SyntaxKind.AsteriskToken, ["arithmetic", "/"]],
  [ts.SyntaxKind.SlashToken, ["arithmetic", "*"]],
  [ts.SyntaxKind.PercentToken, ["arithmetic", "*"]]
]);

export const isTestPath = (file: string): boolean =>
  /(^|\/)(tests?|__tests__)\/.+\.([cm]?[jt]sx?|snap)$/.test(file) || /\.(test|spec)\.[cm]?[jt]sx?$/.test(file);

export const isRunnableTest = (file: string): boolean => /\.(test|spec)\.[cm]?[jt]sx?$/.test(file);

export function isMutable(file: string, skip: readonly string[]): boolean {
  return /^(packages\/[^/]+\/)?src\/.+\.[cm]?[jt]sx?$/.test(file) &&
    !isTestPath(file) &&
    !/\.d\.[cm]?ts$|(^|\/)_?types?(\.[cm]?ts$|\/)|(^|\/)(dist|vendor|_vendor|node_modules|generated|__generated__)\/|\.(gen|generated)\./.test(file) &&
    !skip.includes(file);
}

export function listMutations(file: string, text: string): Mutation[] {
  if (/@generated|do not edit/i.test(text.slice(0, 1000))) return [];
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const found: Mutation[] = [];
  const seen = new Map<string, number>();
  const add = (node: ts.Node, kind: string, replacement: string): void => {
    const start = node.getStart(source);
    const end = node.getEnd();
    const original = text.slice(start, end);
    const line = source.getLineAndCharacterOfPosition(start).line;
    // The ID survives edits elsewhere in the file: it uses the text and an occurrence count, not the position.
    const key = [file, kind, original, replacement].join("\0");
    const nth = seen.get(key) ?? 0;
    seen.set(key, nth + 1);
    const id = createHash("sha256").update(`${key}\0${nth}`).digest("hex").slice(0, 12);
    found.push({ id, file, line: line + 1, kind, start, end, original, replacement });
  };
  const visit = (node: ts.Node): void => {
    if (ts.isTypeNode(node) || ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node) || ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return;
    if (ts.isBinaryExpression(node)) {
      const swap = SWAPS.get(node.operatorToken.kind);
      if (swap) {
        const start = node.getStart(source);
        const op = node.operatorToken;
        add(node, swap[0], text.slice(start, op.getStart(source)) + swap[1] + text.slice(op.getEnd(), node.getEnd()));
      }
    } else if (node.kind === ts.SyntaxKind.TrueKeyword) add(node, "boolean", "false");
    else if (node.kind === ts.SyntaxKind.FalseKeyword) add(node, "boolean", "true");
    else if (ts.isNumericLiteral(node)) {
      if (Number.isSafeInteger(Number(node.text))) add(node, "boundary number", String(Number(node.text) + 1));
    } else if (ts.isStringLiteral(node) && node.text === "") add(node, "empty string", '"testimony"');
    else if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.ExclamationToken) add(node, "negated condition", `(${node.operand.getText(source)})`);
    else if (ts.isIfStatement(node)) {
      const condition = node.expression;
      const negation = ts.isPrefixUnaryExpression(condition) && condition.operator === ts.SyntaxKind.ExclamationToken;
      if (!negation && !ts.isBinaryExpression(condition)) add(condition, "negated condition", `!(${condition.getText(source)})`);
    } else if (ts.isConditionalExpression(node)) {
      add(node, "swapped ternary", `${node.condition.getText(source)} ? (${node.whenFalse.getText(source)}) : (${node.whenTrue.getText(source)})`);
    } else if (ts.isExpressionStatement(node)) {
      const inner = ts.isAwaitExpression(node.expression) ? node.expression.expression : node.expression;
      if (ts.isCallExpression(inner) && inner.expression.kind !== ts.SyntaxKind.SuperKeyword) add(node, "removed call", ";");
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

export function applyMutation(text: string, mutation: Mutation): string {
  if (text.slice(mutation.start, mutation.end) !== mutation.original) throw new Error(`mutation ${mutation.id} does not match ${mutation.file}`);
  return text.slice(0, mutation.start) + mutation.replacement + text.slice(mutation.end);
}
