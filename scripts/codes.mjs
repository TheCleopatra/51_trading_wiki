/**
 * CL 交易系统 · 两级编号同步（支持三层目录）
 *
 * 目录：<区>/<分类>/<文章>.md      区 = 战略交易|战役交易|战术交易（层号 1/2/3）
 * ① 页面级资源码：写 frontmatter `wrc` + H1 下一行 `\| 百科资源码：<CODE>`
 *    PAGE-<层号><两位> 普通文章；GRAPH-<层号><两位> 图类文章（速览图/急救指南/抗疲劳）
 *    序列「已用码保持不变，新页取该前缀该层下一个空号」——插入文章不会挤动已有编号
 * ② 条目级码（CON/THEO/DOC/WORK/DISP/HIS）由作者写在条目标题里，脚本只做连续性校验
 *
 * 用法：`npm run codes`（幂等）
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const LAYER = { 战略交易: 1, 战役交易: 2, 战术交易: 3 }
const GRAPH_PAGES = ['速览']
const DOC_PAGES = ['战场急救', '抗疲劳']
const SKIP_DIRS = ['node_modules', '.vitepress', '.git', 'public', 'scripts']
const ITEM_PREFIX = ['CON', 'THEO', 'DOC', 'WORK', 'DISP', 'HIS']

function walk(dir, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue
    const abs = path.join(dir, e.name)
    if (e.isDirectory()) {
      if (!SKIP_DIRS.includes(e.name)) walk(abs, acc)
    } else if (e.name.endsWith('.md') && abs !== path.join(ROOT, 'index.md')) {
      acc.push(abs)
    }
  }
  return acc
}

const pages = []
for (const abs of walk(ROOT)) {
  const rel = path.relative(ROOT, abs).split(path.sep).join('/')
  const seg = rel.split('/')
  const layer = LAYER[seg[0]]
  if (!layer) continue
  const text = fs.readFileSync(abs, 'utf8')
  const fm = text.match(/^---\n([\s\S]*?)\n---\n/)
  if (!fm) continue
  const title = (fm[1].match(/^title:\s*(.+)$/m) || [])[1]?.trim()
  if (!title) continue
  const name = path.posix.basename(rel, '.md')
  const prefix = GRAPH_PAGES.includes(name)
    ? 'GRAPH'
    : DOC_PAGES.includes(name) || seg.includes('条令')
      ? 'DOC'
      : seg.includes('纪律')
        ? 'DISP'
        : 'PAGE'
  const existing = (fm[1].match(/^wrc:\s*([A-Z]+)-(\d)(\d{2})\s*$/m) || [])
  const keep = existing[1] === prefix && Number(existing[2]) === layer ? Number(existing[3]) : null
  pages.push({ abs, rel, text, fm, title, layer, prefix, keep })
}

/* 已占用号 */
const used = new Map()
for (const p of pages) {
  if (p.keep === null) continue
  const key = `${p.prefix}-${p.layer}`
  if (!used.has(key)) used.set(key, new Set())
  used.get(key).add(p.keep)
}

/* 新页按路径顺序取下一个空号 */
let nextOrder = [...pages].sort((a, b) => a.rel.localeCompare(b.rel, 'zh'))
for (const p of nextOrder) {
  if (p.keep !== null) continue
  const key = `${p.prefix}-${p.layer}`
  if (!used.has(key)) used.set(key, new Set())
  const set = used.get(key)
  let n = 1
  while (set.has(n)) n += 1
  set.add(n)
  p.assigned = n
}

let touched = 0
for (const p of pages) {
  const num = p.keep !== null ? p.keep : p.assigned
  const code = `${p.prefix}-${p.layer}${String(num).padStart(2, '0')}`

  let front = p.fm[1].replace(/^code:.*\n?/m, '')
  front = /^wrc:/m.test(front) ? front.replace(/^wrc:.*$/m, `wrc: ${code}`) : `${front.trimEnd()}\nwrc: ${code}`

  let body = p.text.slice(p.fm[0].length).replace(/^#\s+.*$/m, `# ${p.title}`)
  const lines = body.split('\n')
  const h1 = lines.findIndex((l) => /^#\s+/.test(l))
  if (h1 >= 0) {
    const codeLine = `> 百科资源码：${code}`
    const codeRe = /^(?:>\s*|\\?\|)?\s*百科资源码[:：]/
    let hit = -1
    for (let i = h1 + 1; i <= Math.min(h1 + 5, lines.length - 1); i += 1) {
      if (codeRe.test(lines[i].trim())) {
        hit = i
        break
      }
    }
    if (hit >= 0) {
      lines[hit] = codeLine
      for (let i = lines.length - 1; i > h1; i -= 1) {
        if (i !== hit && codeRe.test(lines[i].trim())) lines.splice(i, 1)
      }
    } else {
      lines.splice(h1 + 1, 0, '', codeLine)
    }
  }
  body = lines.join('\n')

  const out = `---\n${front}\n---\n${body}`
  if (out !== p.text) {
    fs.writeFileSync(p.abs, out, 'utf8')
    touched += 1
    console.log('code', p.rel, '->', code)
  }
}
console.log(`[codes] 已同步 ${touched} 个页面`)

/* 条目级连续性校验 */
const found = new Map()
for (const p of pages) {
  const hits = fs.readFileSync(p.abs, 'utf8').match(new RegExp(`\\b(${ITEM_PREFIX.join('|')})-([1-3])(\\d{2})\\b`, 'g')) || []
  for (const h of hits) {
    const [, pre, layer, n] = h.match(new RegExp(`(${ITEM_PREFIX.join('|')})-([1-3])(\\d{2})`))
    const key = `${pre}-${layer}`
    if (!found.has(key)) found.set(key, new Set())
    found.get(key).add(Number(n))
  }
}
for (const [key, set] of [...found].sort()) {
  const nums = [...set].sort((a, b) => a - b)
  const gaps = nums.filter((n, i) => i > 0 && n !== nums[i - 1] + 1)
  console.log(`[codes] 条目 ${key}xx 已用: ${nums.join(',')}${gaps.length ? '  ⚠ 不连续' : ''}`)
}
