// Dev-only eval of the on-device "their asks" reader and of reply coverage. Talks to the real engine.

import { LAB_SAMPLES } from './lab-samples.js';
import { resolveCoverage } from '../core/thread.js';

const $ = (id) => document.getElementById(id);
const cell = (text, cls) => { const td = document.createElement('td'); td.textContent = text; if (cls) td.className = cls; return td; };

/** Indexes of the expected asks this extracted ask covers (one ask can merge two, e.g. "Send Q3 numbers by Friday"). */
const expectIndexes = (sample, askText) => sample.expect
  .map((words, i) => (words.some((w) => askText.toLowerCase().includes(w)) ? i : -1)).filter((i) => i >= 0);

function scoreAsks(sample, asks) {
  const matched = new Set(asks.flatMap((a) => expectIndexes(sample, a.text)));
  const allFound = sample.expect.every((_, i) => matched.has(i));
  const notTooMany = sample.expect.length === 0 ? asks.length === 0 : asks.length <= sample.expect.length + 1;
  return allFound && notTooMany;
}

function scoreCoverage(sample, asks, answeredIds) {
  const got = new Set(asks.filter((a) => answeredIds.includes(a.id)).flatMap((a) => expectIndexes(sample, a.text)));
  const want = new Set(sample.answers);
  return got.size === want.size && [...want].every((i) => got.has(i));
}

async function runOne(sample, i) {
  const read = await chrome.runtime.sendMessage({ type: 'simmer:thread', payload: { context: sample.their } });
  if (read?.error) return { i, sample, error: read.reason || read.error };
  const check = await chrome.runtime.sendMessage({ type: 'simmer:check', payload: { text: sample.reply, audience: 'coworker', asks: read.asks } });
  const aiAnswered = check?.ai?.answered || [];
  const resolved = resolveCoverage(read.asks, check?.ai ? { text: sample.reply, result: check.ai } : null, sample.reply);
  return {
    i, sample, read, check, aiAnswered,
    asksOk: scoreAsks(sample, read.asks),
    coverageOk: scoreCoverage(sample, read.asks, resolved.filter((c) => c.answered).map((c) => c.id))
  };
}

function renderRow(r) {
  const tr = document.createElement('tr');
  tr.append(cell(String(r.i + 1)), cell(`${r.sample.name}\n“${r.sample.reply}”`));
  if (r.error) { tr.append(cell(r.error, 'fail'), cell('—'), cell('—'), cell('—')); return tr; }
  const asks = r.read.asks.map((a) => `${a.id}. ${a.text}`).join('\n') || '(none)';
  tr.append(
    cell(`${asks}\nheat ${r.read.heat} · ${r.read.ms} ms`),
    cell(r.asksOk ? 'PASS' : 'FAIL', r.asksOk ? 'pass' : 'fail'),
    cell(`[${r.aiAnswered.join(', ')}] · ${r.check?.source || '?'} ${r.check?.ms ?? ''} ms`),
    cell(r.coverageOk ? 'PASS' : 'FAIL', r.coverageOk ? 'pass' : 'fail'));
  tr.querySelectorAll('td').forEach((td) => { td.style.whiteSpace = 'pre-wrap'; });
  return tr;
}

async function runAll() {
  $('run').disabled = true;
  $('rows').replaceChildren();
  const results = [];
  for (const [i, sample] of LAB_SAMPLES.entries()) {
    $('summary').textContent = `Running ${i + 1} / ${LAB_SAMPLES.length}…`;
    const r = await runOne(sample, i).catch((error) => ({ i, sample, error: String(error?.message || error) }));
    results.push(r);
    $('rows').append(renderRow(r));
  }
  const asks = results.filter((r) => r.asksOk).length;
  const cov = results.filter((r) => r.coverageOk).length;
  const ms = results.filter((r) => r.read?.ms).map((r) => r.read.ms);
  const avg = ms.length ? Math.round(ms.reduce((a, b) => a + b, 0) / ms.length) : 0;
  $('summary').textContent = `Asks ${asks}/${LAB_SAMPLES.length} · Coverage ${cov}/${LAB_SAMPLES.length} · avg read ${avg} ms`;
  $('run').disabled = false;
}

$('run').addEventListener('click', runAll);
