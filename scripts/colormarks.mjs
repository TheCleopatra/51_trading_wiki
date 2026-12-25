/**
 * 六档文字标注：三色 × 有无下划线。
 *
 *   （直接写）   黑/默认色，无下划线   → 普通叙述
 *   %%文本%%     蓝字，无下划线        → 相对重要的名词
 *   &&文本&&     红字，无下划线        → 强烈提醒
 *   ##文本##     黑字 + 红色波浪下划线 → 划线强调（原句照抄、引语）
 *   ==文本==     蓝字 + 蓝色点状下划线 → 相对重要 + 强调
 *   !!文本!!     红字 + 红色波浪下划线 → 最重要
 *
 * 实现：inline 阶段后遍历子 token，按标记开合 span，
 * 因此 %%…[[双链]]…%% 这种「标记里套双链」也能正常工作。
 */
export function colorMarksPlugin(md) {
  const MARKS = {
    '%%': 'kw0', // 蓝，无线
    '&&': 'must0', // 红，无线
    '##': 'ulwavy', // 黑字 + 红线
    '==': 'kw', // 蓝，点线
    '!!': 'must', // 红，波浪线
  }
  const RE = /(%%.*?%%|&&.*?&&|##.*?##|==.*?==|!!.*?!!)/ // 仅用于快速判定
  const SPLIT = /(%%|&&|##|==|!!)/

  md.core.ruler.after('inline', 'tf-color-marks', (state) => {
    for (const block of state.tokens) {
      if (block.type !== 'inline' || !block.children) continue
      const children = block.children
      if (!children.some((t) => t.type === 'text' && /%%|&&|##|==|!!/.test(t.content))) continue
      void RE

      const out = []
      let open = null

      const text = (content) => {
        if (!content) return
        const t = new state.Token('text', '', 0)
        t.content = content
        out.push(t)
      }
      const html = (content) => {
        const t = new state.Token('html_inline', '', 0)
        t.content = content
        out.push(t)
      }
      const close = () => {
        if (!open) return
        html('</span>')
        open = null
      }
      const toggle = (cls) => {
        if (open === cls) return close()
        close()
        html(`<span class="${cls}">`)
        open = cls
      }

      for (const token of children) {
        if (token.type !== 'text') {
          out.push(token)
          continue
        }
        for (const part of token.content.split(SPLIT)) {
          if (!part) continue
          const cls = MARKS[part]
          if (cls) toggle(cls)
          else text(part)
        }
      }
      close()

      block.children = out
    }
  })
}
