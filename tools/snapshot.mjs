// Renders each screen of index.html in headless Edge and saves it as a Design canvas
// artboard (.dc.html) made of the app's real markup, so every button and label can be
// commented on. Usage: node tools/snapshot.mjs <outDir>
// Then upload the files in <outDir>/project to the review canvas (Claude does this step).
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const EDGE = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const out = process.argv[2] || 'snapshots';
const page = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html')).href;
mkdirSync(join(out, 'project'), { recursive: true });

// file, title, width, setup code run in the page before the snapshot
const reset = `localStorage.clear();document.querySelector('[data-a=reset]').click();document.querySelector('[data-a=setlang][data-l=en]').click();if(document.querySelector('[data-a=easy][aria-checked=true]'))document.querySelector('[data-a=easy]').click();`;
const as = w => `{const s=document.getElementById('who');s.value='${w}';s.dispatchEvent(new Event('change',{bubbles:true}))}`;
const SCREENS = [
  ['Office-schedule', 'Office: schedule', 1400, reset],
  ['Office-pay', 'Office: team pay', 1400, reset + `document.querySelector('[data-a=go][data-v=team]').click();`],
  ['Office-client', 'Office: client with codes', 1400, reset + `document.querySelector('[data-a=go][data-v=clients]').click();document.querySelector('[data-a=client][data-id=k1]').click();`],
  ['Office-request', 'Office: request payment (auto-filled)', 1400, reset + `document.querySelector('[data-a=go][data-v=invoices]').click();[...document.querySelectorAll('tbody tr')].find(r=>r.innerText.includes('R0432')).querySelector('[data-a=req]').click();`],
  ['Office-report-send', 'Office: send a cleaner report to the client', 1400, reset + `document.querySelector('[data-a=go][data-v=reports]').click();document.querySelector('.rep [data-a=rsend]').click();`],
  ['Cleaner-list', 'Cleaner phone: my cleans', 390, reset + as('c1')],
  ['Cleaner-clean', 'Cleaner phone: a clean', 390, reset + as('c1') + `document.querySelector('.cv [data-a=open]').click();`],
  ['Cleaner-clean-es-easy', 'Cleaner phone: Spanish + easy reading', 390, reset + as('c1') + `document.querySelector('.cv [data-a=open]').click();document.querySelector('[data-a=setlang][data-l=es]').click();document.querySelector('[data-a=easy]').click();`],
  ['Cleaner-notifications', 'Cleaner phone: notifications', 390, reset + as('c1') + `document.querySelector('[data-a=inbox]').click();`],
  ['Cleaner-moveout-pdf', 'Cleaner phone: 2-day move-out with client PDF', 390, reset + as('c3') + `[...document.querySelectorAll('.jr')].find(x=>x.innerText.includes('Whitlock')).click();`],
  ['Tour-language', 'First visit: pick a language', 390, reset + as('c1'), '?tour=c0'],
  ['Tour-step', 'First visit: tutorial step', 390, reset + as('c1'), '?tour=c2'],
  ['Tour-office', 'First visit: office tutorial', 1400, reset, '?tour=o2'],
];

const grab = `(()=>{document.getElementById('toast').classList.add('hide');
 const css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\\n');
 const d=document.getElementById('dlg'),dl=d.open?'<div style="position: absolute; inset: 0; background: #0a1030b0"></div>'+d.outerHTML.replace('<dialog','<dialog style="position: absolute; top: 60px; left: 0; right: 0; margin: auto"'):'';
 const tr=document.getElementById('tour'),html=document.getElementById('demo').outerHTML+document.getElementById('app').outerHTML+dl+(tr.classList.contains('hide')?'':tr.outerHTML.replace('id="tour"','id="tour" style="position: absolute"'));
 return {css,html,h:Math.max(document.documentElement.scrollHeight,d.open?d.offsetHeight+120:0)}})()`;

const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = 9800 + Math.floor(Math.random() * 100), prof = resolve(out, 'edge-profile');
const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, 'about:blank']);
let tabs; for (let i = 0; i < 40 && !tabs?.some(t => t.type === 'page'); i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch {} await sleep(250); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let n = 0; const pend = {}, errs = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; } if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description); };
const send = (method, params = {}) => new Promise(r => { const id = ++n; pend[id] = r; ws.send(JSON.stringify({ id, method, params })); });
await send('Runtime.enable');
const esc = s => s.replace(/\{\{/g, '{ {');
for (const [file, title, w, setup, q = '?notour'] of SCREENS) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Page.navigate', { url: page + q }); await sleep(1200);
  await send('Runtime.evaluate', { expression: `{${setup}}` }); await sleep(400);
  const r = (await send('Runtime.evaluate', { expression: grab, returnByValue: true })).result.result.value;
  const h = Math.ceil(r.h);
  writeFileSync(join(out, 'project', file + '.dc.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700&amp;family=Lexend:wght@400;600&amp;display=swap">
<style>
${esc(r.css)}
:root{color-scheme:light}body{margin:0}
</style>
</helmet>
<div style="width: ${w}px; min-height: ${h}px; position: relative; background: var(--page); color: var(--ink); font-family: Rubik, system-ui, sans-serif">
${esc(r.html)}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`);
  console.log(JSON.stringify({ file: file + '.dc.html', title, w, h }));
}
console.log('ERRORS', JSON.stringify(errs));
ws.close(); edge.kill(); await sleep(500); try { rmSync(prof, { recursive: true, force: true }); } catch {}
process.exit(0);
