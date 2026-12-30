import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import SidebarToggle from './SidebarToggle.vue'
import KLineChart from './KLineChart.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('KLineChart', KLineChart)
  },
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'layout-bottom': () => h(SidebarToggle),
    })
  },
}
