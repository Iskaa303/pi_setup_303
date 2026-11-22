import { createRequire as __pilensCreateRequire } from "node:module"; const require = __pilensCreateRequire(import.meta.url);
import {
  buildQualifiedName
} from "./chunk-5W3R6LFT.js";
import {
  firstChildOfType
} from "./chunk-4GLSO2EM.js";

// dist/clients/metrics/function-metrics.js
var JSTS = {
  functions: /* @__PURE__ */ new Set([
    "function_declaration",
    "function_expression",
    "arrow_function",
    "method_definition",
    "generator_function",
    "generator_function_declaration"
  ]),
  containers: /* @__PURE__ */ new Set([
    "class_declaration",
    "abstract_class_declaration",
    "class",
    "interface_declaration"
  ]),
  // `switch_default` is not a decision.
  decisions: /* @__PURE__ */ new Set([
    "if_statement",
    "for_statement",
    "for_in_statement",
    "while_statement",
    "do_statement",
    "switch_case",
    "catch_clause",
    "ternary_expression"
  ]),
  cognitive: /* @__PURE__ */ new Set([
    "if_statement",
    "for_statement",
    "for_in_statement",
    "while_statement",
    "do_statement",
    "switch_statement",
    "catch_clause",
    "ternary_expression"
  ]),
  nesting: /* @__PURE__ */ new Set([
    "if_statement",
    "for_statement",
    "for_in_statement",
    "while_statement",
    "do_statement",
    "switch_statement",
    "try_statement"
  ]),
  logical: /* @__PURE__ */ new Set(["&&", "||", "??"])
};
var PYTHON = {
  functions: /* @__PURE__ */ new Set(["function_definition", "lambda"]),
  containers: /* @__PURE__ */ new Set(["class_definition"]),
  decisions: /* @__PURE__ */ new Set([
    "if_statement",
    "elif_clause",
    "for_statement",
    "while_statement",
    "case_clause",
    "conditional_expression",
    "except_clause"
  ]),
  cognitive: /* @__PURE__ */ new Set([
    "if_statement",
    "elif_clause",
    "for_statement",
    "while_statement",
    "match_statement",
    "conditional_expression",
    "except_clause"
  ]),
  nesting: /* @__PURE__ */ new Set([
    "if_statement",
    "for_statement",
    "while_statement",
    "match_statement",
    "try_statement"
  ]),
  logical: /* @__PURE__ */ new Set(["and", "or"])
};
var GO = {
  functions: /* @__PURE__ */ new Set([
    "function_declaration",
    "method_declaration",
    "func_literal"
  ]),
  // A Go method's owner is its receiver type (`ownerOf`), not a container.
  containers: /* @__PURE__ */ new Set(),
  // `default_case` is not a decision.
  decisions: /* @__PURE__ */ new Set([
    "if_statement",
    "for_statement",
    "expression_case",
    "type_case",
    "communication_case"
  ]),
  cognitive: /* @__PURE__ */ new Set([
    "if_statement",
    "for_statement",
    "expression_switch_statement",
    "type_switch_statement",
    "select_statement"
  ]),
  nesting: /* @__PURE__ */ new Set([
    "if_statement",
    "for_statement",
    "expression_switch_statement",
    "type_switch_statement",
    "select_statement"
  ]),
  logical: /* @__PURE__ */ new Set(["&&", "||"])
};
var RUST = {
  functions: /* @__PURE__ */ new Set(["function_item", "closure_expression"]),
  containers: /* @__PURE__ */ new Set(["impl_item", "trait_item", "mod_item"]),
  decisions: /* @__PURE__ */ new Set([
    "if_expression",
    "while_expression",
    "for_expression",
    "loop_expression",
    "match_arm"
  ]),
  cognitive: /* @__PURE__ */ new Set([
    "if_expression",
    "while_expression",
    "for_expression",
    "loop_expression",
    "match_expression"
  ]),
  nesting: /* @__PURE__ */ new Set([
    "if_expression",
    "while_expression",
    "for_expression",
    "loop_expression",
    "match_expression"
  ]),
  logical: /* @__PURE__ */ new Set(["&&", "||"])
};
var TABLES = {
  typescript: JSTS,
  tsx: JSTS,
  javascript: JSTS,
  python: PYTHON,
  go: GO,
  rust: RUST
};
var NOT_PARAMETERS = /* @__PURE__ */ new Set([
  "comment",
  "line_comment",
  "block_comment",
  "attribute_item",
  "keyword_separator",
  "positional_separator"
]);
function isLogicalOperator(type, children, table) {
  if (type !== "binary_expression" && type !== "boolean_operator")
    return false;
  return children.some((c) => table.logical.has(c?.type));
}
function step(walk, node, depth, cognitiveDepth, inFunction) {
  const { table, tally: tally2 } = walk;
  const type = node.type;
  const children = node.children ?? [];
  walk.visit?.(node, type, children);
  tally2.nesting = Math.max(tally2.nesting, depth);
  if (table.decisions.has(type))
    tally2.cyclomatic++;
  if (table.cognitive.has(type))
    tally2.cognitive += 1 + cognitiveDepth;
  if (isLogicalOperator(type, children, table)) {
    tally2.cyclomatic++;
    tally2.cognitive++;
  }
  if ((type === "break_statement" || type === "continue_statement") && children.some((c) => c?.type === "statement_identifier" || c?.type === "label_name")) {
    tally2.cognitive++;
  }
  const nests = table.nesting.has(type);
  const isFunction = table.functions.has(type);
  const nextDepth = nests ? depth + 1 : depth;
  const deepens = nests || isFunction && inFunction;
  const nextCognitiveDepth = deepens ? cognitiveDepth + 1 : cognitiveDepth;
  for (const child of children) {
    if (child)
      step(walk, child, nextDepth, nextCognitiveDepth, inFunction || isFunction);
  }
}
function tally(scope, table, insideFunction, visit) {
  const walk = {
    table,
    visit,
    tally: { cyclomatic: 1, cognitive: 0, nesting: 0 }
  };
  if (scope)
    step(walk, scope, 0, 0, insideFunction);
  return walk.tally;
}
function bodyOf(fn) {
  const id = fn.childForFieldName("body")?.id;
  if (id === void 0)
    return null;
  return (fn.children ?? []).find((c) => c?.id === id) ?? null;
}
function countParameters(fn) {
  const list = fn.childForFieldName("parameters");
  if (!list)
    return fn.childForFieldName("parameter") ? 1 : 0;
  let count = 0;
  for (const param of list.namedChildren ?? []) {
    if (!param || NOT_PARAMETERS.has(param.type))
      continue;
    count += Math.max(1, param.childrenForFieldName("name").length);
  }
  return count;
}
function measureFunction(fn, languageId, visit) {
  const { cyclomatic, cognitive, nesting } = tally(bodyOf(fn), TABLES[languageId], true, visit);
  return {
    cyclomatic,
    cognitive,
    nesting,
    length: fn.endPosition.row - fn.startPosition.row + 1,
    parameters: countParameters(fn)
  };
}
function functionName(node) {
  const type = node.type;
  if (type === "function_declaration") {
    return firstChildOfType(node, "identifier")?.text;
  }
  if (type === "method_definition") {
    const kids = node.children ?? [];
    const paramsIdx = kids.findIndex((c) => c?.type === "formal_parameters");
    for (let i = paramsIdx - 1; i >= 0; i -= 1) {
      const t = kids[i]?.type;
      if (t === "property_identifier" || t === "private_property_identifier" || t === "computed_property_name" || t === "string" || t === "number") {
        return kids[i].text;
      }
    }
    return void 0;
  }
  if (type === "arrow_function" || type === "function_expression") {
    const parent = node.parent;
    if (parent?.type === "variable_declarator") {
      return firstChildOfType(parent, "identifier")?.text;
    }
    if (parent?.type === "pair")
      return (parent.children ?? [])[0]?.text;
    return void 0;
  }
  if (type === "lambda") {
    const parent = node.parent;
    return parent?.type === "assignment" ? parent.childForFieldName("left")?.text : void 0;
  }
  return node.childForFieldName("name")?.text;
}
function receiverType(fn) {
  const receiver = fn.childForFieldName("receiver");
  if (!receiver)
    return void 0;
  let found;
  const visit = (node) => {
    if (found !== void 0)
      return;
    if (node.type === "type_identifier") {
      found = node.text;
      return;
    }
    for (const child of node.children ?? [])
      if (child)
        visit(child);
  };
  visit(receiver);
  return found;
}
function containerName(node) {
  return node.childForFieldName("name")?.text ?? node.childForFieldName("type")?.text;
}
var ANONYMOUS_KEY = "<anonymous>";
var MAX_MEASURED_BYTES = 256 * 1024;
function assignKeys(functions, declared, receivers, containers, languageId) {
  const owners = [...containers];
  functions.forEach((fn, i) => {
    const name = declared[i];
    if (name !== void 0)
      owners.push({ name, startLine: fn.line, endLine: fn.endLine });
  });
  owners.forEach((owner, priority) => {
    owner.priority = priority;
  });
  const entries = [
    ...owners.map((owner) => ({ ...owner, index: -1 })),
    ...functions.map((fn, index) => ({
      name: void 0,
      startLine: fn.line,
      endLine: fn.endLine,
      index
    }))
  ];
  const byEnd = [];
  let lastLine = 0;
  for (const entry of entries) {
    (byEnd[entry.endLine] ??= []).push(entry);
    lastLine = Math.max(lastLine, entry.endLine);
  }
  const byStart = [];
  for (let line = lastLine; line >= 0; line--) {
    for (const entry of byEnd[line] ?? []) {
      (byStart[entry.startLine] ??= []).push(entry);
    }
  }
  const ending = [];
  for (const owner of owners) {
    const prior = ending[owner.endLine];
    const span = owner.endLine - owner.startLine;
    if (span > 0 && (!prior || span < prior.endLine - prior.startLine))
      ending[owner.endLine] = owner;
  }
  const open = [];
  const ownerNames = [];
  for (let line = 0; line <= lastLine; line++) {
    for (const entry of byStart[line] ?? []) {
      while (open.length && open[open.length - 1].endLine < entry.endLine)
        open.pop();
      const top = open[open.length - 1];
      const equal = top?.startLine === entry.startLine && top.endLine === entry.endLine;
      if (entry.index >= 0) {
        let owner = equal ? open[open.length - 2] : top;
        const boundary = ending[entry.endLine];
        if (entry.startLine === entry.endLine && boundary && (!owner || boundary.endLine - boundary.startLine < owner.endLine - owner.startLine || boundary.endLine - boundary.startLine === owner.endLine - owner.startLine && boundary.priority < owner.priority))
          owner = boundary;
        ownerNames[entry.index] = owner?.name;
      }
      if (entry.name !== void 0 && !equal)
        open.push({ ...entry, name: entry.name });
    }
  }
  const seen = /* @__PURE__ */ new Map();
  return functions.map((fn, i) => {
    const base = declared[i] ?? ANONYMOUS_KEY;
    const owner = languageId === "go" && receivers[i] !== null ? receivers[i] : ownerNames[i];
    const qualified = buildQualifiedName(owner, base) ?? base;
    const count = (seen.get(qualified) ?? 0) + 1;
    seen.set(qualified, count);
    return { ...fn, key: count === 1 ? qualified : `${qualified}#${count}` };
  });
}
function measureFile(root, languageId, keyFunctions = true) {
  const table = TABLES[languageId];
  const functions = [];
  const declared = [];
  const receivers = [];
  const containers = [];
  const { cognitive, nesting } = tally(root, table, false, (node, type) => {
    if (keyFunctions && table.containers.has(type)) {
      const name = containerName(node);
      if (name !== void 0)
        containers.push({
          name,
          startLine: node.startPosition.row + 1,
          endLine: node.endPosition.row + 1
        });
      return;
    }
    if (!table.functions.has(type) || !node.isNamed)
      return;
    const line = node.startPosition.row + 1;
    if (keyFunctions) {
      declared.push(functionName(node));
      receivers.push(languageId === "go" && type === "method_declaration" ? receiverType(node) : null);
    }
    functions.push({
      name: functionName(node) ?? `<anonymous@L${line}>`,
      line,
      endLine: node.endPosition.row + 1,
      ...measureFunction(node, languageId)
    });
  });
  let keyed;
  return {
    cognitive,
    nesting,
    functions: !keyFunctions ? functions.map((fn) => ({ ...fn, key: ANONYMOUS_KEY })) : functions.map((fn, index) => ({
      ...fn,
      get key() {
        keyed ??= assignKeys(functions, declared, receivers, containers, languageId);
        return keyed[index].key;
      }
    }))
  };
}

export {
  measureFunction,
  functionName,
  MAX_MEASURED_BYTES,
  measureFile
};
