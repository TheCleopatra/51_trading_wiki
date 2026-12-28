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
      { text: '战术', link: '/战术交易/理论/辛勤的金融农工' },
      { text: '工具箱', link: '/交易百科编写示例/条目规范' },
    ],
    sidebar: [
      {
        text: '战略交易',
        items: [
          {
            text: '理论',
            collapsed: false,
            items: [
              { text: '交易宪法', link: '/战略交易/理论/交易宪法' },
              { text: '苦行的意义', link: '/战略交易/理论/苦行的意义' },
              { text: '跨频作战', link: '/战略交易/理论/跨频作战' },
            ],
          },
          {
            text: '条令',
            collapsed: false,
            items: [
              { text: '战场急救', link: '/战略交易/条令/战场急救' },
              { text: '抗疲劳', link: '/战略交易/条令/抗疲劳' },
            ],
          },
          { text: '工作', link: '/战略交易/工作' },
          { text: '纪律', link: '/战略交易/纪律' },
          { text: '速览', link: '/战略交易/速览' },
          { text: '历史', link: '/战略交易/历史' },
        ],
      },
      {
        text: '战役交易',
        items: [
          {
            text: '理论',
            collapsed: false,
            items: [
              { text: '务实的投机者', link: '/战役交易/理论/务实的投机者' },
            ],
          },
          {
            text: '条令',
            collapsed: false,
            items: [
              { text: '三层金字塔', link: '/战役交易/条令/三层金字塔' },
              { text: '三颗烟雾弹，一颗手榴弹', link: '/战役交易/条令/三颗烟雾弹一颗手榴弹' },
              { text: '直叙表达', link: '/战役交易/条令/直叙表达' },
              { text: '等待池触发', link: '/战役交易/条令/等待池触发' },
              { text: '二次进入', link: '/战役交易/条令/二次进入' },
              { text: '及时认错与反转', link: '/战役交易/条令/及时认错与反转' },
            ],
          },
          { text: '工作', link: '/战役交易/工作' },
          { text: '纪律', link: '/战役交易/纪律' },
          { text: '历史', link: '/战役交易/历史' },
        ],
      },
      {
        text: '战术交易',
        items: [
          {
            text: '理论',
            collapsed: false,
            items: [
              { text: '辛勤的金融农工', link: '/战术交易/理论/辛勤的金融农工' },
              { text: '文学式行情描述', link: '/战术交易/理论/文学式行情描述' },
              { text: '心态描述', link: '/战术交易/理论/心态描述' },
            ],
          },
          { text: '条令', link: '/战术交易/条令' },
          { text: '工作', link: '/战术交易/工作' },
          { text: '纪律', link: '/战术交易/纪律' },
          { text: '历史', link: '/战术交易/历史' },
        ],
      },
      {
        text: '交易百科编写示例',
        items: [
          { text: '条目规范', link: '/交易百科编写示例/条目规范' },
          { text: '编号体系', link: '/交易百科编写示例/编号体系' },
          { text: '颜色标注', link: '/交易百科编写示例/颜色标注' },
          { text: '流程图示例', link: '/交易百科编写示例/流程图示例' },
          { text: '接入架构图', link: '/交易百科编写示例/接入架构图' },
          { text: '示例：五度', link: '/交易百科编写示例/示例条目/五度' },
          { text: '示例：二阶清算', link: '/交易百科编写示例/示例条目/二阶清算' },
          { text: '示例：博弈与波动', link: '/交易百科编写示例/示例条目/博弈与波动' },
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
