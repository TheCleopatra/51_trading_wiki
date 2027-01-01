import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'
import { buildIndex, wikilinkPlugin } from '../scripts/wikilinks.mjs'
import { colorMarksPlugin } from '../scripts/colormarks.mjs'

const index = buildIndex()
const base = process.env.WIKI_BASE || '/'

export default withMermaid(defineConfig({
  lang: 'zh-CN',
  title: '凯撒法典',
  description: '交易概念、规则与工作类型的可互链条目',
  base,
  lastUpdated: true,
  // head 里的 href 不会自动加 base，必须手拼（项目站点在 /51_trading_wiki/ 下）
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}favicon.svg` }],
    ['link', { rel: 'alternate icon', type: 'image/x-icon', href: `${base}favicon.ico` }],
    ['link', { rel: 'apple-touch-icon', href: `${base}apple-touch-icon.png` }],
  ],
  vite: {
    // mermaid 11 依赖 fastdom（CJS），dev 下不预打包会被当 ESM 引入而报
    // "does not provide an export named 'default'"，整站白屏。必须显式预打包。
    optimizeDeps: { include: ['mermaid', 'fastdom'] },
    ssr: { noExternal: ['mermaid'] },
  },
  markdown: {
    config(md) {
      md.use(wikilinkPlugin, { index })
      md.use(colorMarksPlugin)
    },
  },
  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      { text: '战略', link: '/战略交易/理论/交易宪法' },
      { text: '战役', link: '/战役交易/理论/务实的投机者' },
      { text: '战术', link: '/战术交易/理论/辛勤的赛博农工' },
      { text: '工具箱', link: '/交易百科编写示例/条目规范' },
    ],
    sidebar: [
      // 默认只展开一级：顶层板块（战略/战役/战术）展开，露出 理论/条令/工作/纪律/历史；
      // 二级分组（理论、条令、纪律 里的具体文章）默认折叠。
      {
        text: '战略交易',
        collapsed: false,
        items: [
          {
            text: '理论',
            collapsed: true,
            items: [
              { text: '交易宪法', link: '/战略交易/理论/交易宪法' },
              { text: '苦行的意义', link: '/战略交易/理论/苦行的意义' },
              { text: '跨频作战', link: '/战略交易/理论/跨频作战' },
              { text: '牛熊的本质', link: '/战略交易/理论/牛熊的本质' },
              { text: '人性的光辉', link: '/战略交易/理论/人性的光辉' },
              { text: '缘起与因果', link: '/战略交易/理论/缘起与因果' },
            ],
          },
          {
            text: '条令',
            collapsed: true,
            items: [
              { text: '战场急救', link: '/战略交易/条令/战场急救' },
              { text: '抗疲劳', link: '/战略交易/条令/抗疲劳' },
            ],
          },
          { text: '工作', link: '/战略交易/工作' },
          {
            text: '纪律',
            collapsed: true,
            items: [
              { text: '战略预备仓', link: '/战略交易/纪律/战略预备仓' },
              { text: '仓位管理表', link: '/战略交易/纪律/仓位管理表' },
            ],
          },
          { text: '速览', link: '/战略交易/速览' },
          { text: '历史', link: '/战略交易/历史' },
        ],
      },
      {
        text: '战役交易',
        collapsed: false,
        items: [
          {
            text: '理论',
            collapsed: true,
            items: [
              { text: '务实的投机者', link: '/战役交易/理论/务实的投机者' },
              { text: '文笔行情', link: '/战役交易/理论/文笔行情' },
            ],
          },
          {
            text: '武器',
            collapsed: true,
            items: [{ text: '风险标尺', link: '/战役交易/武器/风险标尺' }],
          },
          {
            text: '条令',
            collapsed: true,
            items: [
              { text: '防御反击｜三层金字塔', link: '/战役交易/条令/防御反击-三层金字塔' },
              { text: '潜行突击｜三烟一炸', link: '/战役交易/条令/潜行突击-三烟一炸' },
              { text: '进攻｜三次同向加仓', link: '/战役交易/条令/进攻-三次同向加仓' },
              { text: '伏击｜等待池触发', link: '/战役交易/条令/伏击-等待池触发' },
              { text: '二次登陆｜重新执行计划', link: '/战役交易/条令/二次登陆-重新执行计划' },
              { text: '撤退与易帜｜及时认错与反转', link: '/战役交易/条令/撤退与易帜-及时认错与反转' },
            ],
          },
          { text: '工作', link: '/战役交易/工作' },
          {
            text: '纪律',
            collapsed: true,
            items: [
              { text: '交易计划', link: '/战役交易/纪律/交易计划' },
              { text: '剧本构想表', link: '/战役交易/纪律/剧本构想表' },
            ],
          },
          { text: '历史', link: '/战役交易/历史' },
        ],
      },
      {
        text: '战术交易',
        collapsed: false,
        items: [
          {
            text: '理论',
            collapsed: true,
            items: [
              { text: '辛勤的赛博农工', link: '/战术交易/理论/辛勤的赛博农工' },
              { text: '韭菜心情全鉴', link: '/战术交易/理论/韭菜心情全鉴' },
            ],
          },
          {
            text: '武器',
            collapsed: true,
            items: [{ text: '理性标尺', link: '/战术交易/武器/理性标尺' }],
          },
          {
            text: '条令',
            collapsed: true,
            items: [
              { text: '战场转移', link: '/战术交易/条令/战场转移' },
              { text: '添油增援', link: '/战术交易/条令/添油增援' },
              { text: '拉锯作战', link: '/战术交易/条令/拉锯作战' },
              { text: '空营后伏', link: '/战术交易/条令/空营后伏' },
              { text: '驻扎', link: '/战术交易/条令/驻扎' },
            ],
          },
          { text: '工作', link: '/战术交易/工作' },
          {
            text: '纪律',
            collapsed: true,
            items: [
              { text: '每日待办', link: '/战术交易/纪律/每日待办' },
              { text: '开单确认表', link: '/战术交易/纪律/开单确认表' },
            ],
          },
          { text: '历史', link: '/战术交易/历史' },
        ],
      },
      {
        text: '交易百科编写示例',
        collapsed: true,
        items: [
          { text: '条目规范', link: '/交易百科编写示例/条目规范' },
          { text: '流程图示例', link: '/交易百科编写示例/流程图示例' },
          { text: '接入架构图', link: '/交易百科编写示例/接入架构图' },
        ],
      },
    ],
    outline: { level: [2, 3], label: '本页目录' },
    docFooter: { prev: '上一篇', next: '下一篇' },
    lastUpdated: { text: '最后更新' },
    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '目录',
    darkModeSwitchLabel: '主题',
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: '搜索条目', buttonAriaLabel: '搜索条目' },
          modal: {
            noResultsText: '没有找到条目',
            resetButtonTitle: '清除',
            footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
          },
        },
        miniSearch: {
          options: {
            // 中文按字切分，保证单字/词都能命中（默认分词对中文不友好）
            tokenize: (text) =>
              (text || '')
                .split(/[\s\-_/\\、。，．！？；：（）()【】[\]「」《》"'’“”·]+/)
                .flatMap((chunk) => chunk.split(/(?=[\u4e00-\u9fff])/))
                .filter(Boolean),
          },
        },
      },
    },
  },
}))
