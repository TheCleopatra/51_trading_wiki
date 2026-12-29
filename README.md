# 凯撒法典（发布仓库）

VitePress 静态站源码 + GitHub Pages 自动发布。**这是内容的唯一来源**。

- 在线阅读：https://thecleopatra.github.io/51_trading_wiki/
- 技术栈：Markdown + VitePress 1.6 + Mermaid
- 私有主仓 `tradingflow-codebase` 中以 submodule 形式挂在 `51_trading_wiki/`

## 日常写作

```bash
npm ci          # 首次
npm run dev     # http://localhost:5188
```

改完 `git add -A && git commit -m "docs: ..." && git push`，约 2 分钟后线上自动更新。

## 目录

| 目录 | 内容 |
|---|---|
| `战略交易/` `战役交易/` `战术交易/` | 三级正文 |
| `交易百科编写示例/` | 写作工具箱：条目规范（最小必读）、流程图示例、接入架构图 |
| `public/diagrams/` | 自包含架构图 HTML（原样发布，勿压缩） |
| `.vitepress/config.mts` | 导航 / 侧边栏 / 搜索配置 |
| `scripts/` | 双链、颜色标注等 Markdown 插件 |

## 注意

- 本仓库**公开可见**，不要放密钥、内部服务器地址、客户数据。
- `base` 由 workflow 注入 `WIKI_BASE=/51_trading_wiki/`，本地无需设置；**改仓库名时必须同步改这一行**。
- 不要提交 `node_modules/`、`.vitepress/cache/`、`.vitepress/dist/`（已在 `.gitignore`）。
