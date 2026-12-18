import { assignCandidates, buildDirections } from './core.js';

const state = { brief: null, directions: [], candidates: [], apiKey: '', serverConfigured: false, model: 'gpt-image-2' };
const id = (key) => document.getElementById(key);
const esc = (value = '') => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('ip-as-logo-studio', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('works', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function allWorks() {
  const db = await database();
  return new Promise((resolve, reject) => {
    const request = db.transaction('works').objectStore('works').getAll();
    request.onsuccess = () => { db.close(); resolve(request.result.sort((a, b) => b.createdAt - a.createdAt)); };
    request.onerror = () => { db.close(); reject(request.error); };
  });
}
async function putWork(work) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('works', 'readwrite'); tx.objectStore('works').put(work);
    tx.oncomplete = () => { db.close(); resolve(); }; tx.onerror = () => { db.close(); reject(tx.error); };
  });
}
async function deleteWork(key) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('works', 'readwrite'); tx.objectStore('works').delete(key);
    tx.oncomplete = () => { db.close(); resolve(); }; tx.onerror = () => { db.close(); reject(tx.error); };
  });
}
function toast(message, error = false) {
  const item = document.createElement('div'); item.className = 'toast' + (error ? ' error' : ''); item.textContent = message;
  id('toast-region').append(item); setTimeout(() => item.remove(), 3800);
}
function mascot(colors) {
  return `<div class="mascot" style="--fur:${esc(colors[0])};--muzzle:${esc(colors[1])};--accent:${esc(colors[1])}"><span class="mascot-ear left"></span><span class="mascot-ear right"></span><span class="mascot-eye left"></span><span class="mascot-eye right"></span><span class="mascot-muzzle"></span></div><span class="mascot-mark"></span>`;
}
function renderDirections() {
  id('direction-grid').innerHTML = state.directions.map((d) => `<label class="direction-card selected" data-direction="${d.id}"><input class="direction-toggle" type="checkbox" checked aria-label="选择${esc(d.subject)}方向" /><span class="direction-top"><span class="direction-letter">DIRECTION ${d.id}</span><span class="direction-check">✓</span></span><span class="mascot-stage" style="background:${esc(d.background.hex)}">${mascot(d.colors)}</span><span class="direction-meta">${esc(d.subject)}<i></i>${esc(d.personality)}</span><h3>${esc(d.title)}</h3><span class="direction-promise">${esc(d.promise)}</span><span class="direction-rationale">${esc(d.rationale)}</span><span class="palette-row">${d.colors.map((c) => `<span class="palette-dot" style="background:${esc(c)}"></span>`).join('')}<span class="palette-dot" style="background:${esc(d.background.hex)}"></span><span class="palette-label">${esc(d.background.name)}底色</span></span></label>`).join('');
  updateSelection();
}
function updateSelection() {
  state.directions.forEach((d) => { const card = document.querySelector('[data-direction="' + d.id + '"]'); d.selected = card.querySelector('input').checked; card.classList.toggle('selected', d.selected); });
  const selected = state.directions.filter((d) => d.selected); const count = assignCandidates(selected).length;
  id('selected-directions').textContent = selected.length;
  id('generate-batch').innerHTML = `生成 ${count} 张角色图 <span>✦</span>`; id('generate-batch').disabled = !count;
  document.querySelector('.selection-count').innerHTML = `<span>${selected.length}</span> 个方向已选 <span class="muted-dot">·</span> ${selected.length === 1 ? '同一方向的 6 个独立变化' : '每个方向约 ' + Math.ceil(6 / Math.max(1, selected.length)) + ' 张独立变化'}`;
}
function setStep(number) {
  id('step-two').classList.toggle('active', number === 2); id('step-two').classList.toggle('complete', number > 2);
  id('step-three').classList.toggle('active', number === 3); id('step-three').classList.toggle('complete', number > 3);
}
id('brief-form').addEventListener('submit', (event) => {
  event.preventDefault(); state.brief = { productName: id('product-name').value.trim(), productDesc: id('product-desc').value.trim(), audience: id('audience').value.trim(), personality: id('personality').value, subject: id('subject').value.trim(), backgroundId: id('background-color').value };
  if (!state.brief.productName || !state.brief.productDesc) return toast('请补充产品名称和产品介绍。', true);
  state.directions = buildDirections(state.brief); state.candidates = []; renderDirections();
  id('direction-section').classList.remove('hidden'); id('results-section').classList.add('hidden'); setStep(2);
  id('direction-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
});
id('direction-grid').addEventListener('change', updateSelection);
id('edit-brief').addEventListener('click', () => { id('direction-section').classList.add('hidden'); id('results-section').classList.add('hidden'); setStep(1); window.scrollTo({ top: 0, behavior: 'smooth' }); });

function renderResults() {
  const done = state.candidates.filter((c) => c.status === 'done').length, failed = state.candidates.filter((c) => c.status === 'error').length;
  const pending = state.candidates.some((c) => c.status === 'pending');
  id('results-subtitle').textContent = pending ? `正在生成 ${state.candidates.length} 张独立方图 · ${done + failed}/${state.candidates.length} 已返回` : `${done} 张完成${failed ? '，' + failed + ' 张失败，可单独重新生成。' : '。图片未经筛选或自动重试。'}`;
  id('results-grid').innerHTML = state.candidates.map((c) => {
    const image = c.status === 'done' ? `<img src="${c.image}" alt="${esc(c.direction.subject)}角色 ${c.id}" />` : `<div class="result-placeholder" style="background:${esc(c.direction.background.hex)}">${mascot(c.direction.colors)}</div>`;
    const loader = c.status === 'pending' ? '<div class="loading-overlay"><span class="loading-ring"></span></div>' : '';
    const error = c.status === 'error' ? `<div class="result-error">${esc(c.error)}</div>` : '';
    const actions = c.status === 'done' ? `<button class="result-action" data-action="save" data-id="${c.id}">${c.saved ? '已保存' : '保存作品'}</button><button class="result-action download" data-action="download" data-id="${c.id}">下载 PNG</button>` : c.status === 'error' ? `<button class="result-action" data-action="retry" data-id="${c.id}">重新生成一次</button>` : '';
    return `<article class="result-card"><div class="result-image ${c.status === 'pending' ? 'is-loading' : ''}">${image}${loader}${error}</div><div class="result-copy"><div class="result-name"><span>${esc(c.direction.subject)} · ${c.id}</span><span class="result-variant">${esc(c.variant)}</span></div><div class="result-actions">${actions}<button class="result-action prompt-action" data-action="copy" data-id="${c.id}">复制提示词</button></div></div></article>`;
  }).join('');
}
async function generateOne(candidate) {
  candidate.status = 'pending'; candidate.error = ''; renderResults();
  try {
    const headers = { 'content-type': 'application/json' }; if (state.apiKey) headers['x-openai-api-key'] = state.apiKey;
    const response = await fetch('/api/generate', { method: 'POST', headers, body: JSON.stringify({ prompt: candidate.prompt }) });
    const result = await response.json().catch(() => ({})); if (!response.ok) throw new Error(result.error || '图片服务暂时无法完成请求。');
    candidate.image = result.image; candidate.model = result.model || state.model; candidate.status = 'done';
  } catch (error) { candidate.status = 'error'; candidate.error = error.message || '无法生成图片。'; }
  renderResults();
}
id('generate-batch').addEventListener('click', async () => {
  const chosen = state.directions.filter((d) => d.selected); if (!chosen.length) return toast('至少选择一个角色方向。', true);
  if (!state.serverConfigured && !state.apiKey) { toast('先连接图片引擎，再开始生成。'); return openSettings(); }
  state.candidates = assignCandidates(chosen).map((c) => ({ ...c, status: 'pending', image: '', saved: false, error: '' }));
  setStep(3); id('results-title').textContent = '正在把灵感变成图像'; id('results-section').classList.remove('hidden'); renderResults();
  id('results-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
  await Promise.all(state.candidates.map(generateOne)); id('results-title').textContent = '看看你的新伙伴'; setStep(4);
});

function openSettings() { id('api-key').value = state.apiKey; id('settings-dialog').showModal(); }
function filename(name) { return String(name || 'mascot').replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 50) || 'mascot'; }
function download(image, name) { const a = document.createElement('a'); a.href = image; a.download = filename(name) + '.png'; document.body.append(a); a.click(); a.remove(); }
function currentCandidate(key) { return state.candidates.find((c) => c.id === key); }
async function saveCandidate(c) {
  try {
    await putWork({ id: Date.now() + '-' + c.id + '-' + Math.random().toString(36).slice(2, 7), image: c.image, productName: state.brief.productName, subject: c.direction.subject, direction: c.direction.title, prompt: c.prompt, model: c.model || state.model, createdAt: Date.now() });
    c.saved = true; renderResults(); await updateLibraryCount(); toast('已保存到此设备的作品库。');
  } catch { toast('此设备存储空间不足，作品没有保存。', true); }
}
id('results-grid').addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]'); if (!button) return; const c = currentCandidate(button.dataset.id); if (!c) return;
  if (button.dataset.action === 'download') download(c.image, state.brief.productName + '-' + c.direction.subject + '-' + c.id);
  if (button.dataset.action === 'save' && !c.saved) saveCandidate(c);
  if (button.dataset.action === 'retry') generateOne(c);
  if (button.dataset.action === 'copy') navigator.clipboard.writeText(c.prompt).then(() => toast('完整提示词已复制。')).catch(() => toast('剪贴板不可用。', true));
});

async function updateLibraryCount() { try { id('library-count').textContent = (await allWorks()).length; } catch { id('library-count').textContent = '0'; } }
async function renderLibrary() {
  let works = []; try { works = await allWorks(); } catch { toast('无法读取此浏览器的作品库。', true); }
  id('library-count').textContent = works.length; id('library-grid').classList.toggle('hidden', works.length === 0); id('library-empty').classList.toggle('hidden', works.length !== 0); id('export-library').disabled = works.length === 0;
  id('library-grid').innerHTML = works.map((w) => `<article class="library-card"><img src="${w.image}" alt="${esc(w.subject)}角色" /><h3>${esc(w.productName)} · ${esc(w.subject)}</h3><p>${esc(w.direction)} · ${new Date(w.createdAt).toLocaleDateString('zh-CN')}</p><div class="library-card-actions"><button data-action="library-download" data-id="${esc(w.id)}">下载 PNG</button><button data-action="library-delete" data-id="${esc(w.id)}">删除</button></div></article>`).join('');
}
async function exportLibrary() {
  try { const works = await allWorks(); if (!works.length) return toast('作品库还是空的。');
    const blob = new Blob([JSON.stringify({ format: 'ip-as-logo-studio-library-v1', exportedAt: new Date().toISOString(), works }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = 'ip-as-logo-library-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); URL.revokeObjectURL(url); toast('作品库备份已下载，包含图像和创作信息。');
  } catch { toast('无法读取作品库。', true); }
}
id('library-grid').addEventListener('click', async (event) => {
  const button = event.target.closest('[data-action]'); if (!button) return; const works = await allWorks(), work = works.find((w) => w.id === button.dataset.id); if (!work) return;
  if (button.dataset.action === 'library-download') download(work.image, work.productName + '-' + work.subject);
  if (button.dataset.action === 'library-delete') { await deleteWork(work.id); renderLibrary(); toast('已从此设备的作品库移除。'); }
});
function resetProject() { state.brief = null; state.directions = []; state.candidates = []; id('brief-form').reset(); id('direction-section').classList.add('hidden'); id('results-section').classList.add('hidden'); setStep(1); setView('create'); }
function setView(view) {
  document.querySelectorAll('[data-view]').forEach((link) => link.classList.toggle('active', link.dataset.view === view));
  document.querySelectorAll('[data-page]').forEach((page) => page.classList.toggle('active', page.dataset.page === view));
  id('breadcrumb-current').textContent = view === 'library' ? '我的作品' : '新建角色'; if (view === 'library') renderLibrary(); window.scrollTo({ top: 0, behavior: 'smooth' });
}

id('settings-open').addEventListener('click', openSettings); id('mobile-settings').addEventListener('click', openSettings);
id('save-settings').addEventListener('click', () => { state.apiKey = id('api-key').value.trim(); id('engine-label').textContent = state.serverConfigured || state.apiKey ? '已连接 · ' + state.model : '尚未连接图片引擎'; id('settings-dialog').close(); toast(state.serverConfigured || state.apiKey ? '图片引擎已准备好。' : '已清除当前会话密钥。'); });
id('clear-key').addEventListener('click', () => { id('api-key').value = ''; state.apiKey = ''; id('engine-label').textContent = state.serverConfigured ? '已连接 · ' + state.model : '尚未连接图片引擎'; toast('密钥已从当前会话清除。'); });
id('toggle-key').addEventListener('click', () => { id('api-key').type = id('api-key').type === 'password' ? 'text' : 'password'; });
id('new-project').addEventListener('click', resetProject); id('library-new').addEventListener('click', resetProject); id('empty-create').addEventListener('click', resetProject); id('export-library').addEventListener('click', exportLibrary);
document.querySelectorAll('[data-view]').forEach((link) => link.addEventListener('click', (event) => { event.preventDefault(); setView(link.dataset.view); }));
fetch('/api/status').then((r) => r.json()).then((info) => { state.serverConfigured = Boolean(info.configured); state.model = info.model || state.model; id('engine-label').textContent = state.serverConfigured ? '已连接 · ' + state.model : '尚未连接图片引擎'; }).catch(() => toast('无法连接本地服务，请确认工作室仍在运行。', true));
updateLibraryCount();
