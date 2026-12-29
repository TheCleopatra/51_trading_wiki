<script setup>
import { onBeforeUnmount, onMounted } from 'vue'

// 给侧栏每个顶层板块（战略交易 / 战役交易 / 战术交易）标题行最右侧注入一个
// 「全部展开 / 全部折叠」按钮。VitePress 侧栏折叠状态在组件内部，没有对外 API，
// 所以通过点击对应节点的 .item / .caret 触发其自身的 toggle。
const ICON = `<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
  <path d="M8 2.2 11.8 6.6H4.2z"/>
  <path d="M8 13.8 4.2 9.4h7.6z"/>
</svg>`

let observer = null
let scheduled = false

function toggleItem(el) {
  // 带链接的条目：点 caret 才会折叠；无链接的条目：点 .item 触发 toggle
  const item = el.querySelector(':scope > .item')
  if (!item) return
  const link = item.querySelector(':scope > .link')
  const target = link ? item.querySelector(':scope > .caret') : item
  if (target) target.click()
}

function toggleAll(group) {
  const root = group.querySelector(':scope > .VPSidebarItem')
  if (!root) return
  const items = [root, ...root.querySelectorAll('.VPSidebarItem.collapsible')]
  const rootCollapsed = root.classList.contains('collapsed')
  // 只要根节点是展开的，就视为「全部折叠」；否则「全部展开」
  for (const el of items) {
    const isCollapsed = el.classList.contains('collapsed')
    if (rootCollapsed ? isCollapsed : !isCollapsed) toggleItem(el)
  }
}

function inject() {
  document.querySelectorAll('.VPSidebar .group').forEach((group) => {
    const root = group.querySelector(':scope > .VPSidebarItem')
    if (!root) return
    // 只给含可折叠子分组（理论 / 条令 / 纪律）的板块加按钮
    if (!root.classList.contains('collapsible') && !root.querySelector('.VPSidebarItem.collapsible')) return
    const header = root.querySelector(':scope > .item')
    if (!header || header.querySelector('.group-toggle')) return

    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'group-toggle'
    btn.title = '展开 / 折叠全部'
    btn.setAttribute('aria-label', '展开或折叠全部')
    btn.innerHTML = ICON
    btn.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopPropagation()
      toggleAll(group)
    })
    header.appendChild(btn)
  })
}

function scheduleInject() {
  if (scheduled) return
  scheduled = true
  requestAnimationFrame(() => {
    scheduled = false
    inject()
  })
}

onMounted(() => {
  inject()
  observer = new MutationObserver(scheduleInject)
  observer.observe(document.body, { childList: true, subtree: true })
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})
</script>

<template>
  <span hidden />
</template>
