// Reads every script without running it and says where a name is used that nothing sets up: a typo, a
// leftover from a change, or a name from another file that isn't there. In the browser these only show
// up as a crash on someone's phone, and only when that line runs. Run it before every push:
//
//   node dev/names.mjs
//
// It also says when two of the page's files set up the same name (the later file wouldn't run at all),
// when a file uses, as it loads, a name from a file later in the list (not there yet), and when the
// list in index.html and SHELL in sw.js don't match.
//
// The page's files share one set of names, in the order index.html lists them. card.html's scripts
// share theirs, sw.js has its own, and the server's files (api/, dev/) are modules. The names the
// browser, the worker or Node gives are listed below: when a real one is missing, add it there.
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

// Node carries a JavaScript reader (acorn) inside it; reaching it needs this flag, so the check starts
// itself again with it.
if (!process.execArgv.includes('--expose-internals')) {
  const r = spawnSync(process.execPath, ['--expose-internals', fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit' });
  process.exit(r.status ?? 1);
}
const { parse } = createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn');

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (f) => readFileSync(ROOT + f, 'utf8');

// What every place has: the language's own (Math, JSON, Promise and so on), taken from a blank context.
const LANGUAGE = vm.runInNewContext('Object.getOwnPropertyNames(globalThis)');
const SHARED = [...LANGUAGE, 'console', 'fetch', 'URL', 'URLSearchParams', 'setTimeout', 'clearTimeout', 'setInterval',
  'clearInterval', 'queueMicrotask', 'structuredClone', 'atob', 'btoa', 'TextEncoder', 'TextDecoder', 'AbortController',
  'AbortSignal', 'Response', 'Request', 'Headers', 'FormData', 'Blob', 'crypto', 'performance', 'Event', 'EventTarget'];
const BROWSER = new Set([...SHARED, 'window', 'self', 'top', 'parent', 'document', 'navigator', 'location', 'history', 'screen',
  'localStorage', 'sessionStorage', 'requestAnimationFrame', 'cancelAnimationFrame', 'matchMedia', 'getComputedStyle',
  'addEventListener', 'removeEventListener', 'devicePixelRatio', 'innerWidth', 'innerHeight', 'visualViewport',
  'Image', 'Path2D', 'OffscreenCanvas', 'DOMMatrix', 'Element', 'HTMLElement', 'HTMLCanvasElement', 'HTMLImageElement',
  'HTMLInputElement', 'HTMLDialogElement', 'Node', 'CustomEvent', 'PointerEvent', 'KeyboardEvent', 'Notification',
  'File', 'FileReader', 'ResizeObserver', 'IntersectionObserver', 'MutationObserver', 'DOMParser', 'caches',
  'indexedDB', 'alert', 'confirm', 'prompt', 'scrollTo', 'open', 'CSS', 'Audio', 'AudioContext', 'webkitAudioContext',
  'DeviceOrientationEvent', 'DeviceMotionEvent', 'PushManager', 'ServiceWorkerRegistration', 'createImageBitmap',
  'ImageData', 'WebGLRenderingContext', 'WebGL2RenderingContext', 'ClipboardItem', 'Intl']);
const WORKER = new Set([...SHARED, 'self', 'clients', 'registration', 'caches', 'location', 'navigator', 'addEventListener',
  'importScripts', 'Notification']);
const NODE = new Set([...SHARED, 'process', 'Buffer', 'global']);

const problems = [];
const say = (file, line, text) => problems.push(`${file}:${line}  ${text}`);

// --- Finding where each name is set up, and every place one is used ----------------------------------

const isFn = (n) => n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression';
const newScope = (parent, fn = false) => ({ parent, fn, names: new Map() });
const fnScope = (s) => { while (!s.fn) s = s.parent; return s; };

// Goes through one file twice: first ('set') noting every name it sets up, in the scope it belongs to,
// then ('use') looking up every name it uses. The same scopes are kept for the second time round.
function names(ast, top) {
  const scopes = new Map();
  const uses = [];
  const scopeFor = (node, parent, fn, mode) => {
    if (mode === 'set') scopes.set(node, newScope(parent, fn));
    return scopes.get(node);
  };
  const declare = (scope, id, kind) => { if (!scope.names.has(id.name)) scope.names.set(id.name, { kind, line: id.loc.start.line }); };

  // A pattern that sets up names (let { a, b = c } = ...): the names are set up, defaults and computed
  // keys are used.
  const binding = (p, scope, mode, kind) => {
    if (!p) return;
    switch (p.type) {
      case 'Identifier': if (mode === 'set') declare(scope, p, kind); break;
      case 'ObjectPattern':
        for (const q of p.properties) {
          if (q.type === 'RestElement') binding(q.argument, scope, mode, kind);
          else { if (q.computed) expr(q.key, scope, mode); binding(q.value, scope, mode, kind); }
        }
        break;
      case 'ArrayPattern': p.elements.forEach((q) => binding(q, scope, mode, kind)); break;
      case 'AssignmentPattern': binding(p.left, scope, mode, kind); expr(p.right, scope, mode); break;
      case 'RestElement': binding(p.argument, scope, mode, kind); break;
      default: expr(p, scope, mode);
    }
  };
  // Something being written to (a = 1, [a, b] = ..., for (a of ...)): the names in it are used.
  const target = (p, scope, mode) => {
    if (!p) return;
    switch (p.type) {
      case 'ObjectPattern':
        for (const q of p.properties) {
          if (q.type === 'RestElement') target(q.argument, scope, mode);
          else { if (q.computed) expr(q.key, scope, mode); target(q.value, scope, mode); }
        }
        break;
      case 'ArrayPattern': p.elements.forEach((q) => target(q, scope, mode)); break;
      case 'AssignmentPattern': target(p.left, scope, mode); expr(p.right, scope, mode); break;
      case 'RestElement': target(p.argument, scope, mode); break;
      default: expr(p, scope, mode);
    }
  };
  const fn = (n, scope, mode) => {
    if (n.type === 'FunctionDeclaration' && mode === 'set') declare(scope, n.id, 'function');
    const inner = scopeFor(n, scope, true, mode);
    if (mode === 'set') {
      if (n.type !== 'ArrowFunctionExpression') declare(inner, { name: 'arguments', loc: n.loc }, 'var');
      if (n.type === 'FunctionExpression' && n.id) declare(inner, n.id, 'function');
    }
    n.params.forEach((p) => binding(p, inner, mode, 'param'));
    if (n.body.type === 'BlockStatement') n.body.body.forEach((s) => stmt(s, inner, mode));
    else expr(n.body, inner, mode);
  };
  const cls = (n, scope, mode) => {
    if (n.type === 'ClassDeclaration' && mode === 'set') declare(scope, n.id, 'class');
    const inner = scopeFor(n, scope, false, mode);
    if (n.type === 'ClassExpression' && n.id && mode === 'set') declare(inner, n.id, 'class');
    expr(n.superClass, scope, mode);
    for (const m of n.body.body) {
      if (m.type === 'StaticBlock') { const b = scopeFor(m, inner, true, mode); m.body.forEach((s) => stmt(s, b, mode)); continue; }
      if (m.computed) expr(m.key, inner, mode);
      if (m.value) {
        if (m.type === 'PropertyDefinition') { const b = scopeFor(m, inner, true, mode); expr(m.value, b, mode); } else expr(m.value, inner, mode);
      }
    }
  };
  const block = (n, list, scope, mode) => { const inner = scopeFor(n, scope, false, mode); list.forEach((s) => stmt(s, inner, mode)); return inner; };

  const decl = (n, scope, mode) => {
    const where = n.kind === 'var' ? fnScope(scope) : scope;
    for (const d of n.declarations) { binding(d.id, where, mode, n.kind); expr(d.init, scope, mode); }
  };
  function stmt(n, scope, mode) {
    if (!n) return;
    switch (n.type) {
      case 'VariableDeclaration': decl(n, scope, mode); break;
      case 'FunctionDeclaration': fn(n, scope, mode); break;
      case 'ClassDeclaration': cls(n, scope, mode); break;
      case 'BlockStatement': block(n, n.body, scope, mode); break;
      case 'StaticBlock': block(n, n.body, scope, mode); break;
      case 'ExpressionStatement': expr(n.expression, scope, mode); break;
      case 'IfStatement': expr(n.test, scope, mode); stmt(n.consequent, scope, mode); stmt(n.alternate, scope, mode); break;
      case 'ForStatement': {
        const inner = scopeFor(n, scope, false, mode);
        if (n.init?.type === 'VariableDeclaration') decl(n.init, inner, mode); else expr(n.init, inner, mode);
        expr(n.test, inner, mode); expr(n.update, inner, mode); stmt(n.body, inner, mode); break;
      }
      case 'ForInStatement': case 'ForOfStatement': {
        const inner = scopeFor(n, scope, false, mode);
        if (n.left.type === 'VariableDeclaration') decl(n.left, inner, mode); else target(n.left, inner, mode);
        expr(n.right, scope, mode); stmt(n.body, inner, mode); break;
      }
      case 'WhileStatement': case 'DoWhileStatement': expr(n.test, scope, mode); stmt(n.body, scope, mode); break;
      case 'ReturnStatement': case 'ThrowStatement': expr(n.argument, scope, mode); break;
      case 'TryStatement': {
        stmt(n.block, scope, mode);
        if (n.handler) {
          const inner = scopeFor(n.handler, scope, false, mode);
          binding(n.handler.param, inner, mode, 'let');
          n.handler.body.body.forEach((s) => stmt(s, inner, mode));
        }
        stmt(n.finalizer, scope, mode); break;
      }
      case 'SwitchStatement': {
        expr(n.discriminant, scope, mode);
        const inner = scopeFor(n, scope, false, mode);
        for (const c of n.cases) { expr(c.test, inner, mode); c.consequent.forEach((s) => stmt(s, inner, mode)); }
        break;
      }
      case 'LabeledStatement': stmt(n.body, scope, mode); break;
      case 'ImportDeclaration': for (const s of n.specifiers) binding(s.local, scope, mode, 'import'); break;
      case 'ExportNamedDeclaration':
        if (n.declaration) stmt(n.declaration, scope, mode);
        else if (!n.source) n.specifiers.forEach((s) => expr(s.local, scope, mode));
        break;
      case 'ExportDefaultDeclaration':
        if (n.declaration.type === 'FunctionDeclaration' || n.declaration.type === 'ClassDeclaration') {
          if (n.declaration.id) stmt(n.declaration, scope, mode);
          else if (n.declaration.type === 'FunctionDeclaration') fn({ ...n.declaration, type: 'FunctionExpression' }, scope, mode);
          else cls({ ...n.declaration, type: 'ClassExpression' }, scope, mode);
        } else expr(n.declaration, scope, mode);
        break;
      case 'BreakStatement': case 'ContinueStatement': case 'EmptyStatement': case 'DebuggerStatement':
      case 'ExportAllDeclaration': break;
      default: expr(n, scope, mode);
    }
  }
  function expr(n, scope, mode) {
    if (!n) return;
    switch (n.type) {
      case 'Identifier': if (mode === 'use') uses.push({ id: n, scope }); return;
      case 'Literal': case 'ThisExpression': case 'Super': case 'MetaProperty': return;
      case 'FunctionExpression': case 'ArrowFunctionExpression': fn(n, scope, mode); return;
      case 'ClassExpression': cls(n, scope, mode); return;
      case 'MemberExpression': expr(n.object, scope, mode); if (n.computed) expr(n.property, scope, mode); return;
      case 'ObjectExpression':
        for (const p of n.properties) {
          if (p.type === 'SpreadElement') { expr(p.argument, scope, mode); continue; }
          if (p.computed) expr(p.key, scope, mode);
          expr(p.value, scope, mode);
        }
        return;
      case 'AssignmentExpression': target(n.left, scope, mode); expr(n.right, scope, mode); return;
      case 'TemplateLiteral': n.expressions.forEach((e) => expr(e, scope, mode)); return;
      case 'TaggedTemplateExpression': expr(n.tag, scope, mode); expr(n.quasi, scope, mode); return;
      case 'ChainExpression': case 'ParenthesizedExpression': expr(n.expression, scope, mode); return;
      case 'ImportExpression': expr(n.source, scope, mode); return;
      case 'PrivateIdentifier': return;
    }
    // Everything else (calls, operators, arrays, await, yield, spread...) only holds more expressions.
    for (const key of Object.keys(n)) {
      if (key === 'loc' || key === 'type' || key === 'start' || key === 'end') continue;
      const v = n[key];
      if (Array.isArray(v)) v.forEach((x) => x && typeof x.type === 'string' && expr(x, scope, mode));
      else if (v && typeof v.type === 'string') expr(v, scope, mode);
    }
  }

  ast.body.forEach((s) => stmt(s, top, 'set'));
  ast.body.forEach((s) => stmt(s, top, 'use'));
  return uses;
}

// Where a name is found, and whether it was used straight away as the file loads (not inside a
// function, which may only run later).
const lookUp = (scope, name) => {
  let loading = true;
  for (let s = scope; s; s = s.parent) {
    if (s.names.has(name)) return { scope: s, loading };
    if (s.fn && !s.file) loading = false;
  }
  return null;
};

const parseFile = (file, code, sourceType, lineOffset = 0) => {
  try {
    return parse(code, { ecmaVersion: 'latest', sourceType, locations: true, allowHashBang: true });
  } catch (e) {
    say(file, (e.loc?.line ?? 0) + lineOffset, `won't run at all: ${e.message.replace(/ \(\d+:\d+\)$/, '')}`);
    return null;
  }
};

// --- A page: scripts that share one set of names, run one after another ------------------------------

function checkPage(scripts, known) {
  const page = newScope(null, true);
  const owner = new Map(); // name → the script that set it up
  const files = [];
  scripts.forEach((sc, order) => {
    const ast = parseFile(sc.file, sc.code, 'script', sc.lineOffset);
    if (!ast) return;
    const top = { ...newScope(page, true), file: true };
    const uses = names(ast, top);
    // Everything set up at the top of a script belongs to the whole page.
    for (const [name, info] of top.names) {
      if (name === 'arguments') continue;
      const before = owner.get(name);
      if (before) {
        const lexical = (k) => k === 'let' || k === 'const' || k === 'class';
        if (lexical(info.kind) || lexical(before.info.kind)) {
          say(sc.file, info.line + sc.lineOffset, `"${name}" is already set up in ${before.file}:${before.info.line + before.lineOffset}, so this file won't run`);
        }
        continue;
      }
      owner.set(name, { file: sc.file, info, order, lineOffset: sc.lineOffset });
      page.names.set(name, info);
    }
    files.push({ sc, order, uses });
  });
  for (const { sc, order, uses } of files) {
    for (const { id, scope } of uses) {
      const found = lookUp(scope, id.name);
      const line = id.loc.start.line + sc.lineOffset;
      if (!found) {
        if (!known.has(id.name)) say(sc.file, line, `"${id.name}" isn't set up anywhere`);
        continue;
      }
      if (found.scope === page && found.loading) {
        const from = owner.get(id.name);
        if (from.order > order) say(sc.file, line, `"${id.name}" is used as this file loads, but it's only set up later, in ${from.file}`);
      }
    }
  }
}

// The inline scripts of an HTML page, with the line each starts on.
const inlineScripts = (file) => {
  const html = read(file);
  return [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => ({
    file, code: m[1], lineOffset: html.slice(0, m.index).split('\n').length - 1,
  }));
};

// --- The page's list of files, and the offline copy's ---------------------------------------------------

const index = read('index.html');
const listed = [...(index.match(/const FILES = \[([\s\S]*?)\];/)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1]);
if (!listed.length) say('index.html', 0, `couldn't find the list of files (const FILES = [...])`);

const sw = read('sw.js');
const shell = new Set([...(sw.match(/const SHELL = \[([\s\S]*?)\];/)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1]));
const swLine = sw.slice(0, sw.indexOf('const SHELL')).split('\n').length;
for (const f of listed) if (!shell.has(f)) say('sw.js', swLine, `${f} is in index.html's list but not in SHELL, so it won't work offline`);
for (const f of shell) if (/^js\//.test(f) && !listed.includes(f)) say('sw.js', swLine, `${f} is in SHELL but not in index.html's list`);

const walk = (dir) => readdirSync(ROOT + dir).flatMap((n) => {
  const p = `${dir}/${n}`;
  return statSync(ROOT + p).isDirectory() ? walk(p) : [p];
});
for (const f of walk('js')) if (f.endsWith('.js') && !listed.includes(f)) say(f, 0, `isn't in index.html's list, so it never runs`);

// --- Everything --------------------------------------------------------------------------------------

const pageScripts = inlineScripts('index.html');
for (const f of listed) {
  try { pageScripts.push({ file: f, code: read(f), lineOffset: 0 }); } catch { say('index.html', 0, `${f} is listed but isn't there`); }
}
checkPage(pageScripts, BROWSER);
checkPage(inlineScripts('card.html'), BROWSER);
checkPage([{ file: 'sw.js', code: sw, lineOffset: 0 }], WORKER);

for (const f of [...walk('api'), ...walk('dev')].filter((f) => /\.(m?js)$/.test(f))) {
  const ast = parseFile(f, read(f), 'module');
  if (!ast) continue;
  for (const { id, scope } of names(ast, newScope(null, true))) {
    if (!lookUp(scope, id.name) && !NODE.has(id.name)) say(f, id.loc.start.line, `"${id.name}" isn't set up anywhere`);
  }
}

if (problems.length) {
  console.log([...new Set(problems)].join('\n'));
  console.log(`\n${problems.length} to look at.`);
  process.exit(1);
}
console.log(`All names are set up (${pageScripts.length + 1} page scripts, sw.js, the server).`);
