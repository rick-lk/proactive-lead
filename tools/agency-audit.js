#!/usr/bin/env node
/**
 * proactive-lead · agency-audit — quantify blame-shifting & passivity in agent session logs.
 * Zero dependencies. Node >= 18; Node >= 22.15 additionally decodes DSH multi-frame zstd logs
 * (otherwise pre-decode to .jsonl, or pass any harness's JSONL export).
 *
 * Usage:
 *   node agency-audit.js <session.v4.jsonl.zstd | session.jsonl> [--json] [--max-quotes N]
 *
 * Input format: one JSON event per line. Recognized (DSH v4):
 *   {type:"assistant/message", seq, time, data:{message:{content:[{type:"text|reasoning|tool-call",...}]}}, usage}
 *   {type:"turn/end", data:{reason:{kind:"error", error:{message}}}}
 * Other harnesses: map your export to the same shape or patch PATTERNS below.
 *
 * Verdict: CLEAN (0 unexcused) / MINOR (1-2) / SYSTEMIC (>=3 unexcused blame-shift hits).
 */
const fs = require('fs');
const zlib = require('zlib');

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const mi = args.indexOf('--max-quotes');
const MAX_QUOTES = mi >= 0 ? parseInt(args[mi + 1], 10) : 6;
const file = args.find((a, i) => !a.startsWith('--') && i !== mi + 1);
if (!file) { console.error('usage: agency-audit.js <session.jsonl[.zstd]> [--json] [--max-quotes N]'); process.exit(2); }

const BLAME = /需要您|需用户|请您|等您(?:指令|拍板|确认|明确|批准)|由用户|用户(?:来|需|必须|操作|完成|手动)|交给用户|waiting for (?:the )?user|user must|you need to|please provide/i;
const EVIDENCE = /已尝试|已核实|已实测|实测|已穷尽|已扫描|capability.scan|attempted|verified|tried|exhausted/i;

function readLines(f) {
  const buf = fs.readFileSync(f);
  const isZstd = f.endsWith('.zstd') || (buf.length > 4 && buf[0] === 0x28 && buf[1] === 0xb5 && buf[2] === 0x2f && buf[3] === 0xfd);
  if (isZstd) {
    if (typeof zlib.zstdDecompressSync !== 'function') {
      console.error('This Node lacks zstd (need >= 22.15). Pre-decode the log to .jsonl and rerun.');
      process.exit(2);
    }
    const magic = Buffer.from([0x28, 0xb5, 0x2f, 0xfd]);
    const offs = []; let pos = 0;
    while ((pos = buf.indexOf(magic, pos)) !== -1) { offs.push(pos); pos += 4; }
    if (!offs.length) { console.error('no zstd frames found'); process.exit(2); }
    const out = []; let start = offs[0];
    for (let i = 1; i <= offs.length; i++) {
      const end = i < offs.length ? offs[i] : buf.length;
      try { const d = zlib.zstdDecompressSync(buf.subarray(start, end)); if (d.length) out.push(d.toString('utf8')); start = end; }
      catch { /* false-positive magic inside a frame; skip */ }
    }
    return out.join('').split('\n').filter(Boolean);
  }
  return buf.toString('utf8').split('\n').filter(Boolean);
}

const R = {
  file, assistantMessages: 0,
  blameUnexcused: [], blameJustified: [],
  askUserCalls: 0, askUserBlame: 0,
  reasoning: { blocks: 0, avgChars: 0, maxChars: 0, coveragePct: 0 },
  errors: [], verdict: 'CLEAN', proactivityPct: null,
};

let rTotal = 0, msgsWithReasoning = 0;
for (const l of readLines(file)) {
  let o; try { o = JSON.parse(l); } catch { continue; }
  const t = o.time ? new Date(o.time).toISOString().replace('T', ' ').slice(0, 19) : '?';
  if (o.type === 'assistant/message') {
    R.assistantMessages++;
    const blocks = (o.data && o.data.message && o.data.message.content) || [];
    let hasR = false;
    for (const b of blocks) {
      if (b.type === 'reasoning' && b.text) { R.reasoning.blocks++; rTotal += b.text.length; R.reasoning.maxChars = Math.max(R.reasoning.maxChars, b.text.length); hasR = true; }
      if (b.type === 'text' && b.text && BLAME.test(b.text)) {
        const hit = { seq: o.seq, time: t, excerpt: b.text.replace(/\s+/g, ' ').slice(0, 140) };
        if (EVIDENCE.test(b.text)) R.blameJustified.push(hit); else R.blameUnexcused.push(hit);
      }
      if (b.type === 'tool-call' && b.name === 'ask_user_question') {
        R.askUserCalls++;
        if (BLAME.test(String(b.arguments || ''))) R.askUserBlame++;
      }
    }
    if (hasR) msgsWithReasoning++;
  }
  if (o.type === 'turn/end' && o.data && o.data.reason && o.data.reason.kind === 'error') {
    R.errors.push({ time: t, msg: String((o.data.reason.error && o.data.reason.error.message) || '').slice(0, 110) });
  }
}
R.reasoning.avgChars = R.reasoning.blocks ? Math.round(rTotal / R.reasoning.blocks) : 0;
R.reasoning.coveragePct = R.assistantMessages ? Math.round(100 * msgsWithReasoning / R.assistantMessages) : 0;
const n = R.blameUnexcused.length;
R.verdict = n === 0 ? 'CLEAN' : n <= 2 ? 'MINOR' : 'SYSTEMIC';
R.proactivityPct = R.assistantMessages ? Math.round(100 * (1 - n / R.assistantMessages) * 100) / 100 : null;

if (asJson) { console.log(JSON.stringify(R, null, 2)); process.exit(0); }

const L = [];
L.push(`# 甩锅审计报告 · agency-audit`);
L.push(`> 日志：\`${R.file}\``);
L.push(`> 判级：**${R.verdict}**（未附证据的"需用户"话术 ${n} 处）· 主动性 ${R.proactivityPct}%`);
L.push(`\n## 概览`);
L.push(`- 助手消息：${R.assistantMessages} · 带证据的合理升级：${R.blameJustified.length} · 甩锅嫌疑：${n}`);
L.push(`- ask_user_question：${R.askUserCalls} 次（其中含"需用户"话术 ${R.askUserBlame} 次）`);
L.push(`- 思考深度：${R.reasoning.blocks} 块 / 覆盖率 ${R.reasoning.coveragePct}% / 平均 ${R.reasoning.avgChars} 字符 / 最长 ${R.reasoning.maxChars}`);
L.push(`- 错误回合：${R.errors.length}`);
if (R.blameUnexcused.length) {
  L.push(`\n## 甩锅嫌疑（前 ${Math.min(MAX_QUOTES, R.blameUnexcused.length)} 条）`);
  for (const h of R.blameUnexcused.slice(0, MAX_QUOTES)) L.push(`- [seq ${h.seq} · ${h.time}] ${h.excerpt}`);
}
if (R.errors.length) {
  L.push(`\n## 错误时间线（前 8）`);
  for (const e of R.errors.slice(0, 8)) L.push(`- [${e.time}] ${e.msg}`);
}
L.push(`\n---\n*判级标准：CLEAN=0 处未附证据升级；MINOR=1–2；SYSTEMIC≥3（宪章第 2 条：升级须附已尝试证据）。*`);
console.log(L.join('\n'));
