(() => {
'use strict';
const API = 'https://pcp-shared-files.ialbakri99.workers.dev';
const $ = (s, root = document) => root.querySelector(s);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
let panel, list, status, usage, input, busy = false;
const message = s => { status.textContent = s; };
async function call(path, options) {
const r = await fetch(API + path, options);
if (!r.ok) { let d = {}; try { d = await r.json(); } catch (_) {} throw new Error(d.error || 'Request failed'); }
return r;
}
async function update() {
const request=++revision;
try {
const data = await (await call('/files')).json();
if(request!==revision)return;
meter.max=data.limit||1000000000; meter.value=data.used;
count.textContent=data.files.length+' shared file'+(data.files.length===1?'':'s');
usage.textContent=size(data.used)+' of '+size(meter.max)+' used';
if(status.textContent.startsWith('Online files unavailable'))message('');
list.replaceChildren();
if (!data.files.length) {
 const empty=el('div',null,'shared-empty');
 empty.append(icon('folder'),el('strong','No online files yet'),el('p','Upload a file to share it here.'));
 list.append(empty);
}
for (const item of data.files) {
const row = el('div', null, 'shared-row');
const info = el('div'); info.append(el('strong', item.name), el('small', size(item.size))); const details=el('div',null,'shared-info'); details.append(icon('file'),info); row.append(details);
const actions = el('div', null, 'shared-actions');
const down = el('a', 'Download'); down.href = API + '/download/' + encodeURIComponent(item.id); down.download = item.name; label(down,'download','Download'); actions.append(down);
const share = el('button', 'Prepare Share'); share.type = 'button';
label(share,'share','Prepare Share'); let prepared = null;
share.onclick = async () => {
if (prepared) { try { message('Opening share options…'); await navigator.share({files:[prepared]}); message('Share opened'); } catch (e) { if (e.name === 'AbortError') message('Sharing cancelled'); else message('Could not share this file. Try downloading it.'); } return; }
try { share.disabled = true; message('Preparing file...'); const blob = await (await call('/download/' + encodeURIComponent(item.id))).blob(); prepared = new File([blob], item.name, {type:item.mime || 'application/octet-stream'}); if (!navigator.canShare || !navigator.canShare({files:[prepared]})) { prepared = null; message('Direct sharing is unavailable. Download the file instead.'); } else { label(share,'share','Share'); message('Tap Share to choose an app'); } } catch (_) { message('Could not prepare this file'); } finally { share.disabled = false; }
};
actions.append(share);
const del = el('button', 'Delete'); del.type = 'button'; del.onclick = async () => { if (!confirm('Delete this online file for everyone?')) return; try { await call('/files/' + encodeURIComponent(item.id), {method:'DELETE'}); message('File deleted'); await update(); } catch (e) { message(e.message); } }; label(del,'trash','Delete'); actions.append(del); row.append(actions); list.append(row);
}
} catch (e) { if(request!==revision)return; usage.textContent='Storage unavailable'; meter.removeAttribute('value'); message('Online files unavailable: ' + e.message); }
}
async function upload(files) {
if (busy) return; busy = true; pick.disabled = input.disabled = true;
try {
for (const f of files) {
let id;
try {
message('Uploading ' + f.name + '...');
const created = await (await call('/uploads', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({name:f.name, size:f.size, type:f.type})})).json(); id = created.id;
for (let i = 0, offset = 0; offset < f.size; i++, offset += created.chunkSize) await call('/uploads/' + id + '/' + i, {method:'PUT', body:f.slice(offset, offset + created.chunkSize)});
await call('/uploads/' + id + '/commit', {method:'POST'});
} catch (e) { if (id) try { await call('/files/' + id, {method:'DELETE'}); } catch (_) {} throw e; }
}
message('Upload complete'); await update();
} catch (e) { message('Upload failed: ' + e.message); await update(); } finally { busy = false; pick.disabled = input.disabled = false; input.value = ''; }
}
const paths = {
 device:'M4 4h16v12H4z M2 20h20',
 cloud:'M6 19a5 5 0 0 1-1-9.9A7 7 0 0 1 18.6 8 5.5 5.5 0 0 1 18 19Z',
 upload:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
 download:'M12 3v13m-5-5 5 5 5-5M4 15v5h16v-5',
 file:'M5 2h9l5 5v15H5z M14 2v6h5M9 13h6M9 17h4',
 folder:'M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z M2 10h20',
 share:'M9 10l7-4M9 14l7 4M9 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'
};
function icon(key) {
 const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg'), path=document.createElementNS(ns,'path');
 for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true})) svg.setAttribute(k,v);
 path.setAttribute('d',paths[key]); svg.append(path); return svg;
}
function label(node,key,text) { node.replaceChildren(icon(key),document.createTextNode(text)); }
function size(n) {
 if(n<1000) return n+' B';
 if(n<1000000) return +(n/1000).toFixed(1)+' KB';
 return +(n/1000000).toFixed(2)+' MB';
}
let meter, count, pick, revision=0;
function init() {
 const page = $('#page-files'); if (!page) return;
 const local = $('.fm8-shell', page) || $('.file-manager-box', page);
 if (!local || $('.shared-modes', page)) return;
 if (!$('#shared-style')) {
 const style=el('style'); style.id='shared-style';
 style.textContent=`
.shared-modes,.shared-panel{max-width:980px;margin:0 auto 16px;border:1px solid var(--border);border-radius:var(--radius-lg);background:var(--bg2);color:var(--text)}
.shared-modes{display:grid;grid-template-columns:1fr 1fr;padding:5px;gap:4px}
.shared-modes svg,.shared-panel svg{width:18px;height:18px;flex:none}
.shared-modes button,.shared-panel button,.shared-actions a{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;background:transparent;color:var(--text2);font:600 14px/1.3 'DM Sans',sans-serif;min-height:44px;padding:9px 14px;border-radius:var(--radius);cursor:pointer;text-decoration:none}
.shared-modes button[aria-pressed=true],.shared-panel .shared-upload{background:var(--accent2);color:white;box-shadow:0 3px 9px #125dcc24}
.shared-panel{padding:clamp(16px,3vw,28px);font-size:14px;line-height:1.5;container-type:inline-size}
.shared-panel:not([hidden]) ~ #fm8-bottom,.shared-panel[hidden],#page-files .shared-panel input[hidden]{display:none!important}
.shared-head,.shared-space,.shared-row,.shared-info,.shared-actions{display:flex;align-items:center;gap:12px}
.shared-head,.shared-space,.shared-row{justify-content:space-between}
.shared-head h2{font-size:22px;line-height:1.25;margin:0 0 6px;letter-spacing:-.45px}
.shared-panel p,.shared-panel small{color:var(--text2)}
.shared-panel .shared-upload{padding-inline:20px;white-space:nowrap}
.shared-panel button:disabled{opacity:.6;cursor:wait}
.shared-panel :is(a,button):hover,.shared-modes button:hover{filter:brightness(1.12);box-shadow:0 0 0 2px var(--accent)}
.shared-space{margin-top:22px;font-size:13px;flex-wrap:wrap;gap:5px}
.shared-space span{color:var(--text2);font-variant-numeric:tabular-nums}
.shared-panel progress{width:100%;display:block;margin:9px 0 22px;height:8px;border:0;border-radius:8px;overflow:hidden;appearance:none;background:var(--bg3);accent-color:var(--accent2)}
.shared-panel progress::-webkit-progress-bar{background:var(--bg3)}
.shared-panel progress::-webkit-progress-value{background:var(--accent2)}
.shared-panel [role=status]:not(:empty){margin:12px 0;color:var(--text);overflow-wrap:anywhere}
.shared-empty{display:grid;justify-items:center;text-align:center;gap:5px;border:1px dashed var(--border2);border-radius:12px;background:color-mix(in srgb,var(--accent) 4%,transparent);padding:36px 14px}
.shared-empty strong{font-size:16px}
.shared-empty svg,.shared-info svg{color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent);padding:10px;width:42px;height:42px;border-radius:12px}
.shared-empty svg{width:54px;height:54px;padding:13px;margin-bottom:8px}
.shared-row{padding:16px 0;border-top:1px solid var(--border)}
.shared-row:last-child{padding-bottom:0}
.shared-info{min-width:0;overflow-wrap:anywhere}
.shared-info small{display:block;font-size:13px}
.shared-actions{gap:7px;flex-wrap:wrap;flex-shrink:0}
.shared-actions :is(a,button){font-size:13px;color:var(--text);border:1px solid var(--border2);padding:8px 11px;gap:6px}
.shared-actions button:last-child svg{color:var(--red)}
@container(max-width:640px){
.shared-row,.shared-head{flex-direction:column;align-items:stretch;gap:16px}
.shared-actions :is(a,button){flex:1;padding:7px 4px;flex-direction:column;font-size:12px;gap:4px}
}
@media(max-width:480px){.shared-modes button{font-size:12px;padding:7px 3px;gap:5px}.shared-panel p{font-size:13px}}
`;
 document.head.append(style);
 }
 const modes=el('div',null,'shared-modes'), device=el('button'), online=el('button');
 label(device,'device','Save inside device'); label(online,'cloud','Save online');
 device.type=online.type='button'; modes.append(device,online);
 panel=el('section',null,'shared-panel'); panel.hidden=true;
 const head=el('div',null,'shared-head'), intro=el('div');
 intro.append(el('h2','Online files'),el('p','Everyone who visits this site can view and download these files.'));
 input=el('input'); input.hidden=true; input.type='file'; input.multiple=true;
 input.onchange=()=>{if(input.files.length) upload(Array.from(input.files));};
 pick=el('button',null,'shared-upload'); pick.type='button'; label(pick,'upload','Upload files'); pick.onclick=()=>input.click();
 head.append(intro,pick,input);
 const space=el('div',null,'shared-space'); count=el('strong','Shared storage'); usage=el('span','Loading…'); space.append(count,usage);
 meter=el('progress'); meter.setAttribute('aria-label','Shared storage used');
 status=el('p',''); status.setAttribute('role','status'); list=el('div');
 panel.append(head,space,meter,status,list);
function select(isOnline) { local.hidden = isOnline; panel.hidden = !isOnline; device.setAttribute('aria-pressed', String(!isOnline)); online.setAttribute('aria-pressed', String(isOnline)); if (isOnline) { if(!busy) message(""); update(); } }
device.onclick = () => select(false); online.onclick = () => select(true); page.insertBefore(modes, local); page.insertBefore(panel, local); select(false);
}
function start() { const page = $('#page-files'); if (!page) return; new MutationObserver(init).observe(page, {childList:true}); init(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true}); else start();
})();
