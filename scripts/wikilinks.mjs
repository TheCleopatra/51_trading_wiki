/**
 * 双链（wikilink）支持 + 页面索引扫描。
 *
 * 约定：
 *   [[条目名]]            按条目名（文件名去扩展名，或相对路径）解析
 *   [[条目名|显示文字]]    自定义显示文字
 *   解析不到 → 渲染成「红链」（span.wikilink-missing），不报错，方便先写后补
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const WIKI_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const SKIP_DIRS = new Set(['node_modules', '.vitepress', '.git', 'public', 'scripts'])

/** 递归收集 md 文件，返回相对 wiki 根的 posix 路径（含 .md） */
export function listMarkdown(dir = WIKI_ROOT, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue
    const abs = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue
      listMarkdown(abs, acc)
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      acc.push(path.relative(WIKI_ROOT, abs).split(path.sep).join('/'))
    }
  }
  return acc
}

/**
 * 构建解析表：
 *   byPath  — 完整相对路径（无扩展名）→ 自身
 *   byName  — 文件名 → 同名的所有路径（可能多值，如三个频段都有「理论」）
 */
export function buildIndex() {
  const byName = new Map()
  const byPath = new Map()
  for (const rel of listMarkdown()) {
    const noExt = rel.replace(/\.md$/, '')
    byPath.set(noExt, noExt)
    const base = path.posix.basename(noExt)
    if (!byName.has(base)) byName.set(base, [])
    byName.get(base).push(noExt)
  }
  return { byName, byPath }
}

/**
 * 解析 [[target]] → 无扩展名的相对路径；解析不到返回 null。
 * 顺序：完整路径命中 → 同名唯一 → 同名多值时优先同目录 → 否则判为歧义（红链）。
 */
export function resolveTarget(target, index, fromRel = '') {
  const key = target.trim().replace(/\.md$/, '').replace(/^\.\//, '')
  const direct = index.byPath.get(key)
  if (direct) return direct

  const base = path.posix.basename(key)
  const candidates = index.byName.get(base) ?? []
  if (candidates.length === 1) return candidates[0]
  if (candidates.length > 1) {
    const dir = path.posix.dirname(fromRel || '')
    const same = candidates.filter((c) => path.posix.dirname(c) === dir)
    if (same.length === 1) return same[0]
  }
  return null
}

function encodePath(p) {
  return p.split('/').map(encodeURIComponent).join('/')
}

/** 生成相对链接（保留 .md 后缀，交给 VitePress 改写为 .html 并补 base） */
function relativeHref(fromRel, toNoExt) {
  const fromDir = path.posix.dirname(fromRel || 'index.md')
  const rel = path.posix.relative(fromDir === '.' ? '' : fromDir, toNoExt)
  const withExt = `${rel}.md`
  return encodePath(withExt.startsWith('.') ? withExt : `./${withExt}`)
}

const WIKILINK_RE = /\[\[([^\]\n]+?)\]\]/g

/** 从一段 markdown 文本里抽出所有双链目标 */
export function extractTargets(text) {
  const out = []
  for (const m of text.matchAll(WIKILINK_RE)) {
    const [target] = m[1].split('|')
    if (target.trim()) out.push(target.trim())
  }
  return out
}

export function wikilinkPlugin(md, { index }) {
  md.inline.ruler.before('link', 'wikilink', (state, silent) => {
    const { src, pos } = state
    if (src.charCodeAt(pos) !== 0x5b || src.charCodeAt(pos + 1) !== 0x5b) return false
    const end = src.indexOf(']]', pos + 2)
    if (end < 0) return false

    const inner = src.slice(pos + 2, end)
    const pipe = inner.indexOf('|')
    const target = (pipe >= 0 ? inner.slice(0, pipe) : inner).trim()
    const label = (pipe >= 0 ? inner.slice(pipe + 1) : inner).trim() || target
    if (!target) return false

    if (!silent) {
      const resolved = resolveTarget(target, index, state.env?.relativePath)
      if (resolved) {
        const href = relativeHref(state.env?.relativePath, resolved)
        const open = state.push('link_open', 'a', 1)
        open.attrSet('href', href)
        open.attrSet('class', 'wikilink')
        const text = state.push('text', '', 0)
        text.content = label
        state.push('link_close', 'a', -1)
      } else {
        const html = state.push('html_inline', '', 0)
        html.content = `<span class="wikilink-missing" title="条目未创建：${target.replace(/"/g, '')}">${label}</span>`
      }
    }
    state.pos = end + 2
    return true
  })
}
