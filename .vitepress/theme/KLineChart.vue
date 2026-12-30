<script setup>
import { computed, ref } from 'vue'

/**
 * KLineChart —— 手编 OHLC 画 K 线场景（零依赖，纯 SVG）
 *
 * <KLineChart
 *   data="100,101.2,99.4,100.8; 100.8,101.6,99.9,100.2"
 *   notes="5@假突破; 7@插针"
 *   lines="101.4@区间上沿; 99.4@区间下沿"
 *   shapes="rect:0,100.6,4,101.4@横盘区; channel:10,100.4,20,108.6,0.8@上升通道" />
 *
 * data   ：每根 K 线一行，`开,高,低,收`（第 5 列可写成交量），行之间用 `;` 或换行
 * notes  ：`序号@文字`，标在该根 K 线上方（序号从 0 开始）
 * lines  ：`价格@文字`，画水平关键位虚线
 * shapes ：`类型:参数@文字`，参数都是数据坐标（x = K 线序号，可带小数；y = 价格）
 *          rect:x1,y1,x2,y2            矩形
 *          channel:x1,y1,x2,y2,偏移    平行四边形 / 平行通道（偏移=两条平行线的价格差）
 *          ellipse:cx,cy,rx[,ry]       椭圆（rx 单位是根数，ry 单位是价格；省略 ry 则画成正圆）
 *          line:x1,y1,x2,y2            直线（趋势线）
 * scheme ：涨跌配色，默认 `us` = 绿涨红跌（美股口径）；`cn` = 红涨绿跌（A 股口径）
 * caption / caption-pos：图注文字与位置，位置取 `bottom`(默认) / `top` / `left` / `right`
 */
const props = defineProps({
  data: { type: [String, Array], required: true },
  notes: { type: String, default: '' },
  lines: { type: String, default: '' },
  shapes: { type: String, default: '' },
  title: { type: String, default: '' },
  caption: { type: String, default: '' },
  captionPos: { type: String, default: 'bottom' },
  height: { type: Number, default: 340 },
  width: { type: Number, default: 760 },
  axis: { type: Boolean, default: true },
  scheme: { type: String, default: 'us' },
  showVolume: { type: Boolean, default: false },
  downloadName: { type: String, default: 'kline' },
})

const svgRef = ref(null)
const captionFirst = computed(() => props.captionPos === 'top' || props.captionPos === 'left')
const tip = ref('')
let tipTimer = null
function flash(text) {
  tip.value = text
  clearTimeout(tipTimer)
  tipTimer = setTimeout(() => (tip.value = ''), 1600)
}

const toNums = (s) => String(s).split(/[,\s]+/).filter(Boolean).map(Number)

function parseRows(src) {
  if (Array.isArray(src)) {
    return src
      .map((r) => (Array.isArray(r) ? r.map(Number) : [r.o, r.h, r.l, r.c, r.v]))
      .filter((r) => r.length >= 4 && r.slice(0, 4).every(Number.isFinite))
  }
  return String(src)
    .split(/[;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(toNums)
    .filter((r) => r.length >= 4 && r.slice(0, 4).every(Number.isFinite))
}

const splitLabel = (s) => {
  const i = s.indexOf('@')
  return i < 0 ? [s.trim(), ''] : [s.slice(0, i).trim(), s.slice(i + 1).trim()]
}

const candles = computed(() => parseRows(props.data))

const notes = computed(() =>
  String(props.notes)
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const [i, text] = splitLabel(s)
      return { i: Number(i), text }
    })
    .filter((n) => Number.isFinite(n.i) && n.text),
)

const hlines = computed(() =>
  String(props.lines)
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const [p, text] = splitLabel(s)
      return { price: Number(p), text }
    })
    .filter((l) => Number.isFinite(l.price)),
)

const rawShapes = computed(() =>
  String(props.shapes)
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const m = s.match(/^([a-zA-Z]+)\s*[:：]\s*(.+)$/)
      if (!m) return null
      const [body, label] = splitLabel(m[2])
      const nums = toNums(body)
      return { type: m[1].toLowerCase(), nums, label }
    })
    .filter((s) => s && s.nums.length >= 3),
)

/* 画布几何 */
const W = computed(() => props.width)
const padL = 12
const padR = computed(() => (props.axis ? 62 : 14))
const padT = computed(() => (props.title ? 34 : 22))
const padB = 26

const geom = computed(() => {
  const n = Math.max(candles.value.length, 1)
  const innerH = props.height - padT.value - padB
  const volH = props.showVolume ? innerH * 0.2 : 0
  const priceH = innerH - volH - (props.showVolume ? 12 : 0)
  const plotW = W.value - padL - padR.value
  return {
    n,
    slot: plotW / n,
    plotW,
    priceTop: padT.value,
    priceH,
    priceBottom: padT.value + priceH,
    volTop: padT.value + priceH + 12,
    volH,
    volBottom: props.height - padB,
  }
})

const bounds = computed(() => {
  const lows = candles.value.map((c) => c[2])
  const highs = candles.value.map((c) => c[1])
  hlines.value.forEach((l) => {
    lows.push(l.price)
    highs.push(l.price)
  })
  if (!lows.length) return { lo: 0, hi: 1 }
  const lo = Math.min(...lows)
  const hi = Math.max(...highs)
  const pad = (hi - lo) * 0.08 || Math.abs(hi) * 0.02 || 1
  return { lo: lo - pad, hi: hi + pad }
})

const y = (p) =>
  geom.value.priceTop +
  ((bounds.value.hi - p) / (bounds.value.hi - bounds.value.lo)) * geom.value.priceH

const X = (i) => padL + geom.value.slot * (i + 0.5)
const bodyW = computed(() => Math.max(2.5, geom.value.slot * 0.6))

const maxVol = computed(() => Math.max(1, ...candles.value.map((c) => c[4] || 0)))

const ticks = computed(() => {
  const { lo, hi } = bounds.value
  return [0, 1, 2, 3, 4].map((k) => {
    const p = lo + ((hi - lo) * k) / 4
    return { p, y: y(p) }
  })
})

/* 区域标注：全部换成像素坐标再交给模板画 */
const drawables = computed(() => {
  const g = geom.value
  const range = bounds.value.hi - bounds.value.lo
  const pxPerPrice = g.priceH / (range || 1)

  return rawShapes.value.map((s, k) => {
    const [a, b, c, d] = s.nums
    if (s.type === 'rect') {
      const xa = X(Math.min(a, c))
      const xb = X(Math.max(a, c))
      const ya = Math.min(y(b), y(d))
      const yb = Math.max(y(b), y(d))
      return {
        key: k, kind: 'rect', label: s.label,
        x: xa, y: ya, w: xb - xa, h: yb - ya,
        lx: xa + 5, ly: ya + 14,
      }
    }
    if (s.type === 'channel') {
      const [x1, y1, x2, y2, off = 0] = s.nums
      const pts = [
        [X(x1), y(y1)],
        [X(x2), y(y2)],
        [X(x2), y(y2 + off)],
        [X(x1), y(y1 + off)],
      ]
      return {
        key: k, kind: 'poly', label: s.label,
        points: pts.map((p) => `${p[0]},${p[1]}`).join(' '),
        lx: pts[0][0] + 5, ly: pts[0][1] - 7,
      }
    }
    if (s.type === 'ellipse') {
      const [cxIdx, cyPrice, rxCandles, ryPrice] = s.nums
      const rx = Math.max(4, g.slot * rxCandles)
      const ry = Number.isFinite(ryPrice) ? Math.abs(ryPrice) * pxPerPrice : rx
      return {
        key: k, kind: 'ellipse', label: s.label,
        cx: X(cxIdx), cy: y(cyPrice), rx, ry,
        lx: X(cxIdx) - rx, ly: y(cyPrice) - ry - 7,
      }
    }
    if (s.type === 'line') {
      return {
        key: k, kind: 'line', label: s.label,
        x1: X(a), y1: y(b), x2: X(c), y2: y(d),
        lx: X(c), ly: y(d) - 7,
      }
    }
    return null
  }).filter(Boolean)
})

const fmt = (p) => (Math.abs(p) >= 1000 ? p.toFixed(0) : p.toFixed(2))
const isUp = (c) => c[3] >= c[0]

/* ---------- 导出：把 CSS 变量解析成真实颜色，保证 PNG / SVG 与页面一致 ---------- */
const PAINT_ATTRS = [
  'fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linejoin',
  'opacity', 'font-size', 'font-family', 'font-weight', 'text-anchor',
]

function inlineStyles(source, clone) {
  const apply = (s, d) => {
    const cs = getComputedStyle(s)
    PAINT_ATTRS.forEach((a) => {
      const v = cs.getPropertyValue(a)
      if (v && v !== 'none' && v !== 'normal') d.setAttribute(a, v)
    })
  }
  apply(source, clone)
  const src = source.querySelectorAll('*')
  const dst = clone.querySelectorAll('*')
  const n = Math.min(src.length, dst.length)
  for (let i = 0; i < n; i += 1) apply(src[i], dst[i])
}

function buildSvgClone() {
  const svg = svgRef.value
  if (!svg) return null
  const clone = svg.cloneNode(true)
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  const vb = svg.viewBox.baseVal
  const bg = getComputedStyle(svg.closest('figure')).backgroundColor || '#ffffff'
  // 先按节点一一对应把 CSS 变量解析成真实颜色，再插入背景，避免下标错位
  inlineStyles(svg, clone)
  const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
  rect.setAttribute('x', '0')
  rect.setAttribute('y', '0')
  rect.setAttribute('width', String(vb.width))
  rect.setAttribute('height', String(vb.height))
  rect.setAttribute('fill', bg)
  clone.insertBefore(rect, clone.firstChild)
  return clone
}

const fileName = (ext) => `${props.downloadName}.${ext}`

async function svgBlob() {
  const clone = buildSvgClone()
  if (!clone) return null
  const xml = new XMLSerializer().serializeToString(clone)
  return new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${xml}`], { type: 'image/svg+xml;charset=utf-8' })
}

async function pngBlob(scale = 2) {
  const clone = buildSvgClone()
  if (!clone) return null
  const xml = new XMLSerializer().serializeToString(clone)
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`
  const img = new Image()
  await new Promise((resolve, reject) => {
    img.onload = resolve
    img.onerror = reject
    img.src = url
  })
  const vb = svgRef.value.viewBox.baseVal
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(vb.width * scale)
  canvas.height = Math.round(vb.height * scale)
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)
  ctx.drawImage(img, 0, 0, vb.width, vb.height)
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}

function save(blob, name) {
  if (!blob) return
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

async function copyImage() {
  try {
    const blob = await pngBlob(2)
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
    flash('已复制到剪贴板')
  } catch (e) {
    try {
      const blob = await svgBlob()
      await navigator.clipboard.writeText(await blob.text())
      flash('复制为 SVG 源码')
    } catch (e2) {
      flash('复制失败，请用下载')
    }
  }
}

async function downloadPng() {
  save(await pngBlob(2), fileName('png'))
  flash('已下载 PNG')
}

async function downloadSvg() {
  save(await svgBlob(), fileName('svg'))
  flash('已下载 SVG')
}
</script>

<template>
  <figure
    class="klc"
    :class="[scheme === 'cn' ? 'klc--cn' : 'klc--us', `klc--cap-${captionPos}`]"
  >
    <div v-if="title" class="klc-head">
      <span class="klc-title">{{ title }}</span>
    </div>

    <div class="klc-stage">
      <figcaption v-if="caption && captionFirst" class="klc-cap">{{ caption }}</figcaption>

      <div class="klc-body">
        <div class="klc-tools">
          <button type="button" title="把这张图复制到剪贴板" @click="copyImage">复制图片</button>
          <button type="button" title="下载 2 倍分辨率 PNG" @click="downloadPng">PNG</button>
          <button type="button" title="下载矢量 SVG" @click="downloadSvg">SVG</button>
          <span v-if="tip" class="klc-tip">{{ tip }}</span>
        </div>

        <svg
          ref="svgRef"
          :viewBox="`0 0 ${W} ${height}`"
          class="klc-svg"
          role="img"
          :aria-label="title || caption || 'K 线场景图'"
          preserveAspectRatio="xMidYMid meet"
        >
      <!-- 价格网格与刻度 -->
      <g>
        <line
          v-for="t in ticks"
          :key="`g${t.p}`"
          :x1="padL"
          :x2="W - padR"
          :y1="t.y"
          :y2="t.y"
          stroke="var(--vp-c-divider)"
          stroke-dasharray="3 4"
        />
        <text
          v-for="t in ticks"
          v-show="axis"
          :key="`t${t.p}`"
          :x="W - padR + 6"
          :y="t.y + 4"
          font-size="11"
          fill="var(--vp-c-text-2)"
        >
          {{ fmt(t.p) }}
        </text>
      </g>

      <!-- 关键位水平线 -->
      <g v-for="l in hlines" :key="`h${l.price}`">
        <line
          :x1="padL"
          :x2="W - padR"
          :y1="y(l.price)"
          :y2="y(l.price)"
          stroke="var(--vp-c-text-3)"
          stroke-dasharray="6 4"
        />
        <text
          v-if="l.text"
          :x="padL + 4"
          :y="y(l.price) - 4"
          font-size="11"
          fill="var(--vp-c-text-2)"
        >
          {{ l.text }}
        </text>
      </g>

      <!-- 区域标注（画在 K 线之下，避免挡住蜡烛） -->
      <g v-for="s in drawables" :key="`s${s.key}`">
        <rect
          v-if="s.kind === 'rect'"
          :x="s.x"
          :y="s.y"
          :width="s.w"
          :height="s.h"
          class="klc-zone"
        />
        <polygon v-else-if="s.kind === 'poly'" :points="s.points" class="klc-zone" />
        <ellipse
          v-else-if="s.kind === 'ellipse'"
          :cx="s.cx"
          :cy="s.cy"
          :rx="s.rx"
          :ry="s.ry"
          class="klc-zone"
        />
        <line
          v-else-if="s.kind === 'line'"
          :x1="s.x1"
          :y1="s.y1"
          :x2="s.x2"
          :y2="s.y2"
          class="klc-trend"
        />
      </g>

      <!-- K 线 -->
      <g v-for="(c, i) in candles" :key="`c${i}`">
        <line
          :x1="X(i)"
          :x2="X(i)"
          :y1="y(c[1])"
          :y2="y(c[2])"
          :class="isUp(c) ? 'klc-wick-up' : 'klc-wick-down'"
          stroke-width="1.2"
        />
        <rect
          :x="X(i) - bodyW / 2"
          :y="Math.min(y(c[0]), y(c[3]))"
          :width="bodyW"
          :height="Math.max(1.2, Math.abs(y(c[3]) - y(c[0])))"
          :class="isUp(c) ? 'klc-body-up' : 'klc-body-down'"
        />
      </g>

      <!-- 成交量 -->
      <g v-if="showVolume">
        <rect
          v-for="(c, i) in candles"
          :key="`v${i}`"
          :x="X(i) - bodyW / 2"
          :y="geom.volBottom - ((c[4] || 0) / maxVol) * geom.volH"
          :width="bodyW"
          :height="((c[4] || 0) / maxVol) * geom.volH"
          :class="isUp(c) ? 'klc-vol-up' : 'klc-vol-down'"
        />
      </g>

      <!-- 区域标注的文字（画在 K 线之上，保证可读） -->
      <g v-for="s in drawables" :key="`sl${s.key}`">
        <text
          v-if="s.label"
          :x="s.lx"
          :y="s.ly"
          font-size="11"
          fill="var(--vp-c-text-1)"
        >
          {{ s.label }}
        </text>
      </g>

      <!-- 场景标注 -->
      <g v-for="nt in notes" :key="`n${nt.i}`">
        <line
          v-if="candles[nt.i]"
          :x1="X(nt.i)"
          :x2="X(nt.i)"
          :y1="y(candles[nt.i][1]) - 4"
          :y2="y(candles[nt.i][1]) - 16"
          stroke="var(--vp-c-text-3)"
          stroke-dasharray="2 2"
        />
        <text
          v-if="candles[nt.i]"
          :x="X(nt.i)"
          :y="y(candles[nt.i][1]) - 21"
          font-size="11"
          fill="var(--vp-c-text-1)"
          text-anchor="middle"
        >
          {{ nt.text }}
        </text>
      </g>
        </svg>
      </div>

      <figcaption v-if="caption && !captionFirst" class="klc-cap">{{ caption }}</figcaption>
    </div>
  </figure>
</template>

<style scoped>
.klc {
  /* 默认美股口径：绿涨红跌（--klc-up = 涨 / 阳线，--klc-down = 跌 / 阴线） */
  --klc-up: #1a7f37;
  --klc-down: #d1242f;
  --klc-zone: #1a56db;
  position: relative;
  margin: 18px 0;
  padding: 10px 12px 4px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
}
/* A 股口径：红涨绿跌，用 scheme="cn" 切换 */
.klc--cn {
  --klc-up: #d1242f;
  --klc-down: #1a7f37;
}
:global(html.dark) .klc {
  --klc-up: #35b57f;
  --klc-down: #f2555a;
  --klc-zone: #7aa8ff;
}
:global(html.dark) .klc--cn {
  --klc-up: #f2555a;
  --klc-down: #35b57f;
}
.klc-head {
  margin-bottom: 2px;
}
.klc-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--vp-c-text-1);
}
.klc-svg {
  display: block;
  width: 100%;
  height: auto;
}
/* 图注：默认贴在图正下方，可按 caption-pos 放 上 / 下 / 左 / 右 */
.klc-stage {
  display: flex;
  gap: 8px;
}
.klc--cap-top .klc-stage,
.klc--cap-bottom .klc-stage {
  flex-direction: column;
}
.klc--cap-left .klc-stage {
  flex-direction: row;
  align-items: center;
}
.klc--cap-right .klc-stage {
  flex-direction: row-reverse;
  align-items: center;
}
.klc-body {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
}
.klc-cap {
  flex: 0 0 auto;
  font-size: 12px;
  line-height: 1.55;
  color: var(--vp-c-text-2);
}
.klc--cap-top .klc-cap {
  padding-bottom: 2px;
}
.klc--cap-bottom .klc-cap {
  padding-top: 2px;
  padding-bottom: 4px;
}
.klc--cap-left .klc-cap,
.klc--cap-right .klc-cap {
  width: 28%;
  min-width: 96px;
}
.klc-tools {
  position: absolute;
  top: 8px;
  right: 10px;
  display: flex;
  align-items: center;
  gap: 6px;
  opacity: 0;
  transition: opacity 0.18s ease;
  z-index: 2;
}
.klc:hover .klc-tools,
.klc:focus-within .klc-tools,
.klc-tools:focus-within {
  opacity: 1;
}
@media (hover: none) {
  .klc-tools {
    opacity: 1;
  }
}
.klc-tools button {
  padding: 2px 8px;
  font-size: 11px;
  line-height: 18px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 5px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  cursor: pointer;
}
.klc-tools button:hover {
  color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
}
.klc-tip {
  font-size: 11px;
  color: var(--vp-c-brand-1);
}
.klc-wick-up {
  stroke: var(--klc-up);
}
.klc-wick-down {
  stroke: var(--klc-down);
}
.klc-body-up {
  fill: var(--klc-up);
}
.klc-body-down {
  fill: var(--klc-down);
}
.klc-vol-up {
  fill: var(--klc-up);
  opacity: 0.55;
}
.klc-vol-down {
  fill: var(--klc-down);
  opacity: 0.55;
}
.klc-zone {
  fill: var(--klc-zone);
  fill-opacity: 0.1;
  stroke: var(--klc-zone);
  stroke-width: 1.2;
  stroke-dasharray: 5 4;
}
.klc-trend {
  stroke: var(--klc-zone);
  stroke-width: 1.6;
}
</style>
