/**
 * CL 交易系统 · 页面码同步（编号跟着侧栏走）
 *
 * 规则（2026-12-29 起）：
 * ① 只保留**页面级**编号：`PAGE / DOC / DISP / GRAPH` + `<层号><两位>`
 *    层号 `1` 战略 / `2` 战役 / `3` 战术；前缀按形态分：
 *    `PAGE` 普通文章（含 理论 / 工作 / 历史 / 单篇条令）、`DOC` 条令、`DISP` 纪律单条、`GRAPH` 速览图。
 * ② 同一前缀、同一层内，**严格按 `.vitepress/config.mts` 侧栏里出现的先后顺序**从 01 连续编。
 *    侧栏里挪一下顺序，重跑本脚本就会重新编号——编号永远等于「左侧从上往下第几篇」。
 * ③ 不在侧栏里的页面排在最后，按路径排序接续，避免漏编。
 * ④ **条目级编号（THEO）已取消**：一篇理论就是一篇文章，用页面码表达那篇的逻辑即可。
 *    仍在用的 `WORK / DOC / DISP / HIS` 条目码只做连续性提示，不再自动分配。
 *
 * 输出：frontmatter `wrc` + H1 下一行 `> 百科资源码：<CODE>`（人不手写）
 * 用法：`npm run codes`（幂等；编号有变化才写文件）
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CONFIG = path.join(ROOT, '.vitepress', 'config.mts')

const LAYER = { 战略交易: 1, 战役交易: 2, 战术交易: 3 }
const GRAPH_PAGES = ['速览']
const DOC_PAGES = ['战场急救', '抗疲劳']
const SKIP_DIRS = ['node_modules', '.vitepress', '.git', 'public', 'scripts']
const ITEM_PREFIX = ['DOC', 'WORK', 'DISP', 'HIS']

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

/* 侧栏顺序：只取 sidebar 块里的 link，按出现顺序给序号 */
function sidebarOrder() {
  const text = fs.readFileSync(CONFIG, 'utf8')
  const start = text.indexOf('sidebar:')
  if (start < 0) return new Map()
  const end = text.indexOf('outline:', start)
  const block = text.slice(start, end < 0 ? undefined : end)
  const order = new Map()
  let n = 0
  for (const m of block.matchAll(/link:\s*'(\/[^']*)'/g)) {
    const key = m[1].replace(/^\//, '')
    if (!key || order.has(key)) continue
    order.set(key, n)
    n += 1
  }
  return order
}

const order = sidebarOrder()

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
  const key = rel.replace(/\.md$/, '')
  pages.push({ abs, rel, text, fm, title, layer, prefix, rank: order.has(key) ? order.get(key) : Infinity })
}

/* 分桶后按侧栏顺序连续编号 */
const buckets = new Map()
const ordered = [...pages].sort((a, b) => (a.rank - b.rank) || a.rel.localeCompare(b.rel, 'zh'))
for (const p of ordered) {
  const k = `${p.prefix}-${p.layer}`
  if (!buckets.has(k)) buckets.set(k, [])
  buckets.get(k).push(p)
}
for (const list of buckets.values()) list.forEach((p, i) => { p.num = i + 1 })

let touched = 0
for (const p of pages) {
  const code = `${p.prefix}-${p.layer}${String(p.num).padStart(2, '0')}`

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

/* 打印当前映射（编号 = 侧栏从上往下第几篇，便于人工核对） */
for (const list of [...buckets.values()]) {
  for (const p of list) {
    console.log(`[codes] ${p.prefix}-${p.layer}${String(p.num).padStart(2, '0')}  ${p.rel}`)
  }
}
console.log(`[codes] 已同步 ${touched} 个页面`)

/* 条目码连续性提示（THEO 已取消，只查还在用的 WORK/DOC/DISP/HIS） */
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
