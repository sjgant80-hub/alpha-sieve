// bundle.mjs — the import graph of a file, and that graph as one file. Each module keeps its own scope and every line of
// its body; only its import and export lines are rewritten, so what runs in the single file is what was gated.
//   graph(entry)          → every module it reaches, each after the ones it needs
//   bundle(entry, head)   → one file, with nothing to import but Node's own modules
import { readFileSync, existsSync } from 'node:fs';
import { posix } from 'node:path';

const LF = (s) => s.split('\r\n').join('\n'), read = (f) => LF(readFileSync(f, 'utf8'));
const NAMED = { '#zip': 'vendor/seed-laptop/zip.mjs', '#xml': 'vendor/seed-laptop/xml.mjs' };
const FROM = /^(import|export)\s+([^;]*?)\s+from\s+'([^']+)';?[^\n]*$/gm;
const at = (spec, from) => (NAMED[spec] ? NAMED[spec] : posix.normalize(posix.join(posix.dirname(from), spec)));

export function graph(entry, list = [], open = []) {
  if (list.includes(entry)) return list;
  if (open.includes(entry)) throw new Error(`a ring of imports: ${[...open, entry].join(' → ')}`);
  if (!existsSync(entry)) throw new Error(`${open[open.length - 1]} imports ${entry}, which is not here`);
  for (const m of read(entry).matchAll(FROM)) if (!m[3].startsWith('node:')) graph(at(m[3], entry), list, [...open, entry]);
  list.push(entry);
  return list;
}

export function bundle(entry, head) {
  const files = graph(entry), name = (f) => `M${files.indexOf(f)}`, node = new Set();
  const parts = files.map((f) => {
    const out = [];
    let code = read(f).replace(/^#!.*\n/, '').replace(FROM, (line, word, what, spec) => {
      if (spec.startsWith('node:')) { node.add(`import ${what} from '${spec}';`); return ''; }
      const from = name(at(spec, f)), star = what.match(/^\*\s+as\s+(\w+)$/), names = what.match(/^\{([\s\S]*)\}$/);
      if (word === 'export') { if (!names) throw new Error(`${f}: ${line}`); for (const n of names[1].split(',').map((s) => s.trim()).filter(Boolean)) { const [a, b] = n.split(/\s+as\s+/); out.push(`${b || a}: ${from}.${a}`); } return ''; }
      if (star) return `const ${star[1]} = ${from};`;
      if (names) return `const { ${names[1].split(',').map((s) => s.trim()).filter(Boolean).map((s) => s.replace(/^(\w+)\s+as\s+(\w+)$/, '$1: $2')).join(', ')} } = ${from};`;
      return `const ${what} = ${from}.default;`;
    });
    for (const m of code.matchAll(/^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+(\w+)/gm)) out.push(m[1]);
    code = code.replace(/^export\s+\{([^}]*)\};?$/gm, (_, list) => { for (const n of list.split(',').map((s) => s.trim()).filter(Boolean)) { const [a, b] = n.split(/\s+as\s+/); out.push(b ? `${b}: ${a}` : a); } return ''; });
    if (/^export default /m.test(code)) { code = code.replace(/^export default /m, 'const DEFAULT = '); out.push('default: DEFAULT'); }
    code = code.replace(/^export\s+(?=(?:async\s+)?(?:function|const|let|class)\b)/gm, '');
    if (/^(?:import|export)\s/m.test(code)) throw new Error(`${f}: an import or export line was not understood: ${code.match(/^(?:import|export)\s.*$/m)[0]}`);
    return f === entry ? code.trim() : `// ── ${f}\nconst ${name(f)} = (() => {\n${code.trim()}\nreturn { ${out.join(', ')} };\n})();`;
  });
  return `${head}\n${[...node].join('\n')}\n${parts.join('\n\n')}\n`;
}
