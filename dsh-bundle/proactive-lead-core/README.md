# proactive-lead-core（DSH bundle · Phase 2 机制级注入）

把宪章从"代理自觉加载的 skill"升级为**机制层恒常注入**：

- `ctx.systemPrompt.section()` → 每个会话的系统提示词永远带宪章七条（无法被遗忘）；
- `capability_scan` 工具 → 会话内随时活体盘点资产（回答"新会话如何知道你有什么"）；
- `agency_audit` 工具 → 会话内直接审计任意会话甩锅率（回答"如何监督主动性"）；
- Config 可调（cordis.patch.yml）：`charter` 开关、`scanDepth`、`cdpPorts`。

## 安装

```
plugin_manager action=install_bundle target=<本目录绝对路径>
```

或 DSH GUI：**Plugins > Add plugin** 选择本目录。安装即时生效（HMR），跨重启保留。

## 与 CLI/skill 的关系

| 层 | 载体 | 生效方式 |
|---|---|---|
| CLI 工具 | `tools/*.js` | 任何机器/任何 harness，手动或脚本调用 |
| Skill | `skills/proactive-lead/` | DSH 会话按需匹配加载 |
| **Bundle（本目录）** | `@local/proactive-lead-core` | **每个会话恒常注入 + 原生工具** |

三层同一套逻辑（index.js 从 tools/*.js 移植，行为一致），按 harness 能力选用。
