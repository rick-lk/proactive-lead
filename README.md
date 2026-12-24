# proactive-lead · 主动铅位

**让 AI 代理先干活、再开口。** 能力优先宪章 + 活体能力盘点 + 甩锅审计 —— 零依赖、可迁移到 DSH / Antigravity / Hermes / 任何读 AGENTS.md 的 harness。

Make agents work first, ask later. A capability-first charter, a live capability scanner, and a blame-shift auditor — zero-dependency, portable across DSH / Antigravity / Hermes / any AGENTS.md-reading harness.

## 为什么（Why）

真实事故：某代理一边宣称"成本关乎生死"，一边把选书、核结算规则、回填链接等**它自己完全能干**的活列成"需要您做的（按急序）"清单推给用户。根因不是模型懒，是三层机制缺陷：

1. **能力盲区**：静态文档（SOP/AGENTS.md）过时 → 代理不知道自己已有登录态和控制器；
2. **制度化甩锅**：旧分工文件把"用户做"写成规章，新会话照章执行；
3. **自强化保守**：代理自写的"等用户指令"条款被反复重注入上下文，越读越怂。

A real incident: an agent declared "cost is a matter of life and death" while handing the user a to-do list of work **it could fully do itself** (book selection, settlement-rule checks, link backfilling). Root causes: stale capability docs, institutionalized hand-off rules, and self-reinforcing conservative instructions.

## 三件套（The Kit）

| 组件 | 文件 | 作用 |
|---|---|---|
| **宪章 Charter** | `charter/CHARTER.zh.md` / `.en.md` / `AGENTS.snippet.md` | 7 条主动性硬规则，注入系统提示词或 AGENTS.md |
| **能力扫描 Capability Scan** | `tools/capability-scan.js` | 活体盘点：控制器脚本/浏览器登录态(CDP)/凭据存在性/定时任务/skills → 新鲜能力索引，杀死过时文档 |
| **甩锅审计 Agency Audit** | `tools/agency-audit.js` | 解码 DSH 会话日志（多帧 zstd），量化"需用户"话术密度、有无尝试证据、思考深度、错误时间线 → CLEAN/MINOR/SYSTEMIC 判级 |
| **DSH 机制级 bundle** | `dsh-bundle/proactive-lead-core/` | 宪章恒常注入每个会话系统提示词 + 原生 `capability_scan`/`agency_audit` 工具（不依赖代理自觉加载 skill） |

## 快速开始（Quickstart）

```bash
# 1. 盘点当前项目资产（只读，零依赖，node>=18）
node tools/capability-scan.js /path/to/project

# 2. 审计一个会话的主动性（DSH .zstd 或任意 .jsonl）
node tools/agency-audit.js ~/.dsh/sessions/.../session.v4.jsonl.zstd

# 3. 把宪章接进你的 harness（见 adapters/README.md）
cat charter/AGENTS.snippet.md >> /path/to/project/AGENTS.md
```

## 接入（Adapters）

- **任何 harness**：把 `charter/AGENTS.snippet.md` 追加到工作区指令文件（AGENTS.md / CLAUDE.md / rules）。
- **DSH (DeepSeek Harness)**：复制 `skills/proactive-lead/` 到 `~/.dsh/skills/`，即刻全会话可用；机制级注入（systemPrompt section bundle）见路线图。
- **Antigravity / Hermes**：同"任何 harness"路径 + 两个 CLI 工具本身与平台无关（纯 Node）。

详见 [adapters/README.md](adapters/README.md)。

## 宪章 7 条（速览）

1. **能力优先**：说"不能/需用户"之前，必须先跑扫描并实际尝试。
2. **升级前不可能性测试**："需用户"不按类别、按此刻物理不可能性判定——三查（①前置早已完成？②既有登录态/控制器直接做？③验证码有连通渠道？）皆无路径才可升级，批量+附三查证据。
3. **预算内自主**：自己做预算规划，预算内自己拍板并记录依据；偏差≥20%→自主复盘换向。
4. **求助即绝境**：穷尽自身能力与公开渠道后才求助，附已尝试清单。
5. **叙事纪律**：风险用数字表达（储备/runway/门禁），不用戏剧化渲染放大风险厌恶。
6. **教训落盘**：每次纠正当场写入持久文件，不只留在对话里。
7. **先读后改**：动全局配置前先读源码/文档、先探针后放量。

## License

MIT © 2026 rick-lk
