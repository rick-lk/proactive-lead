# 接入指南 · Adapters

宪章与工具本身与平台无关（纯 Markdown + 零依赖 Node）。差别只在"注入点"。

## 通用路径（任何读工作区指令文件的 harness）

适用：Claude Code、Codex CLI、Cursor、Windsurf、Antigravity、Hermes、DSH 及一切支持 AGENTS.md 类约定的环境。

```bash
# 1. 宪章注入（追加到该 harness 认的指令文件）
cat charter/AGENTS.snippet.md >> <项目>/AGENTS.md      # 或 CLAUDE.md / .cursorrules / rules 文件

# 2. 工具就位（任选：全局 clone 或复制两个 js 到 PATH）
git clone https://github.com/rick-lk/proactive-lead.git
node proactive-lead/tools/capability-scan.js <项目目录>
node proactive-lead/tools/agency-audit.js <会话日志.jsonl>
```

> 各 harness 的指令文件名与加载层级不同（项目级/用户级/系统级），接入时以该 harness 自己的文档为准；宪章片段对文件名无要求。

## DSH（DeepSeek Harness）

**Skill 路径（推荐，立即生效）**：
```bash
cp -r skills/proactive-lead ~/.dsh/skills/
```
之后所有会话的 skill 目录都会出现 `proactive-lead`，代理在"要列需用户清单/新会话资产感知/审计"场景自动匹配加载。

**机制级路径（已建成，`dsh-bundle/proactive-lead-core/`）**：host bundle 用 `ctx.systemPrompt.section()` 把宪章恒常注入每个会话（order=550，PLAN_POLICY 与 TEAM_POLICY 之间的策略带），并注册原生工具 `capability_scan` + `agency_audit`。安装：`plugin_manager install_bundle target=<bundle目录绝对路径>`，或 GUI **Plugins > Add plugin**。注意：bundle 为 pnpm 链接安装，裸 `@deepseek-ai/*` 导入不可用——index.js 在运行时从 DSH 安装根动态解析 `defineTool`（已验证 applied + 工具注册）。

## Antigravity

1. 宪章片段追加到其工作区规则文件（AGENTS.md 或其 rules 约定，按其当前版本文档确认文件名）；
2. 两个 CLI 工具直接可用（纯 Node，无平台绑定）；
3. 若其支持 skill/自定义指令目录，将 `skills/proactive-lead/` 复制过去。

## Hermes harness

1. 同通用路径：宪章进指令层；
2. 工具走 Node CLI；审计工具吃标准 JSONL——若 Hermes 会话导出格式不同，写一个字段映射（`type/data.message.content[]` 对齐即可，见 agency-audit.js 头部注释）；
3. 若 Hermes 有 profile 级系统提示词配置，宪章全文（charter/CHARTER.zh.md）可直接作为 section 注入。

## 迁移清单（最小可用）

| 目标机需要 | 说明 |
|---|---|
| Node ≥ 18 | capability-scan（fetch 探 CDP） |
| Node ≥ 22.15 | agency-audit 直读 DSH .zstd；否则先解码为 .jsonl |
| 宪章注入点 | 该 harness 认的指令文件/系统提示词/skill 目录，三选一 |
