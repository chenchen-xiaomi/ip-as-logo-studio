import { assignCandidates, buildDirections } from './core.js';

const state = { brief: null, directions: [], candidates: [], textModels: [], imageModels: [], textModel: '', imageModel: '' };
const id = (key) => document.getElementById(key);
const esc = (value = '') => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function renderModelOptions(elementId, models, preferred) {
  const select = id(elementId);
  const ready = models.filter((model) => model.ready);
  select.innerHTML = models.length
    ? models.map((model) => '<option value="' + esc(model.id) + '" ' + (model.ready ? '' : 'disabled') + '>' + esc(model.label) + (model.ready ? '' : '（暂不可用）') + '</option>').join('')
    : '<option value="">暂无可用模型</option>';
  select.disabled = ready.length === 0;
  select.value = ready.some((model) => model.id === preferred) ? preferred : (ready[0]?.id || '');
  return select.value;
}

function updateEngineLabel() {
  const text = state.textModels.find((model) => model.id === state.textModel)?.label;
  const image = state.imageModels.find((model) => model.id === state.imageModel)?.label;
  id('engine-label').textContent = text && image ? text + ' · ' + image : (text || image || '模型暂不可用');
}

const DATABASE_NAME = 'logo-design-studio';
const LEGACY_DATABASE_NAME = 'ip-as-logo-studio';
let legacyMigration;
function openDatabase(name, createStore = false) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = (event) => {
      if (createStore) request.result.createObjectStore('works', { keyPath: 'id' });
      else if (event.oldVersion === 0) event.target.transaction.abort();
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function migrateLegacyWorks(db) {
  let legacy;
  try { legacy = await openDatabase(LEGACY_DATABASE_NAME); } catch { return; }
  let works;
  try {
    works = await new Promise((resolve, reject) => {
      const request = legacy.transaction('works').objectStore('works').getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally { legacy.close(); }
  if (!works.length) return;
  await new Promise((resolve, reject) => {
    const tx = db.transaction('works', 'readwrite');
    const store = tx.objectStore('works');
    works.forEach((work) => store.put(work));
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('作品迁移失败'));
  });
}
async function database() {
  const db = await openDatabase(DATABASE_NAME, true);
  legacyMigration ||= migrateLegacyWorks(db);
  try { await legacyMigration; } catch (error) { db.close(); throw error; }
  return db;
}
function savedModelPreference(name) {
  try {
    const key = 'logo-design-studio-' + name;
    const legacyKey = 'ip-as-logo-' + name;
    let value = localStorage.getItem(key);
    if (!value) {
      value = localStorage.getItem(legacyKey) || '';
      if (value) localStorage.setItem(key, value);
    }
    return value;
  } catch { return ''; }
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
id('brief-form').addEventListener('submit', async (event) => {
  event.preventDefault(); state.brief = { productName: id('product-name').value.trim(), productDesc: id('product-desc').value.trim(), audience: id('audience').value.trim(), personality: id('personality').value, subject: id('subject').value.trim(), backgroundId: id('background-color').value };
  if (!state.brief.productName || !state.brief.productDesc) return toast('请补充产品名称和产品介绍。', true);
  const submit = event.currentTarget.querySelector('[type="submit"]'); const originalLabel = submit.innerHTML;
  submit.disabled = true; submit.textContent = '正在构思角色方向…';
  try {
    const response = await fetch('/api/directions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ brief: state.brief, model: state.textModel }) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !Array.isArray(result.directions)) throw new Error(result.error || '文本模型暂时不可用。');
    state.directions = result.directions;
  } catch {
    state.directions = buildDirections(state.brief);
    toast('文本模型暂不可用，已用内置方向继续。');
  } finally {
    submit.disabled = false; submit.innerHTML = originalLabel;
  }
  state.candidates = []; renderDirections();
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
    const response = await fetch('/api/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: candidate.prompt, model: state.imageModel }) });
    const result = await response.json().catch(() => ({})); if (!response.ok) throw new Error(result.error || '图片服务暂时无法完成请求。');
    candidate.image = result.image; candidate.model = result.model || state.imageModel; candidate.status = 'done';
  } catch (error) { candidate.status = 'error'; candidate.error = error.message || '无法生成图片。'; }
  renderResults();
}
id('generate-batch').addEventListener('click', async () => {
  const chosen = state.directions.filter((d) => d.selected); if (!chosen.length) return toast('至少选择一个角色方向。', true);
  if (!state.imageModels.some((model) => model.id === state.imageModel && model.ready)) { toast('当前图片模型不可用，请在设置中选择已启用模型。', true); return openSettings(); }
  state.candidates = assignCandidates(chosen).map((c) => ({ ...c, status: 'pending', image: '', saved: false, error: '' }));
  setStep(3); id('results-title').textContent = '正在把灵感变成图像'; id('results-section').classList.remove('hidden'); renderResults();
  id('results-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
  await Promise.all(state.candidates.map(generateOne)); id('results-title').textContent = '看看你的新伙伴'; setStep(4);
});

function openSettings() { id('text-model').value = state.textModel; id('image-model').value = state.imageModel; id('settings-dialog').showModal(); }
function filename(name) { return String(name || 'mascot').replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 50) || 'mascot'; }
function download(image, name) { const a = document.createElement('a'); a.href = image; a.download = filename(name) + '.png'; document.body.append(a); a.click(); a.remove(); }
function currentCandidate(key) { return state.candidates.find((c) => c.id === key); }
async function saveCandidate(c) {
  try {
    await putWork({ id: Date.now() + '-' + c.id + '-' + Math.random().toString(36).slice(2, 7), image: c.image, productName: state.brief.productName, subject: c.direction.subject, direction: c.direction.title, prompt: c.prompt, model: c.model || state.imageModel, createdAt: Date.now() });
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
    const blob = new Blob([JSON.stringify({ format: 'logo-design-studio-library-v1', exportedAt: new Date().toISOString(), works }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = 'logo-design-studio-library-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); URL.revokeObjectURL(url); toast('作品库备份已下载，包含图像和创作信息。');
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
id('save-settings').addEventListener('click', () => {
  state.textModel = id('text-model').value; state.imageModel = id('image-model').value;
  try { localStorage.setItem('logo-design-studio-text-model', state.textModel); localStorage.setItem('logo-design-studio-image-model', state.imageModel); } catch {}
  updateEngineLabel(); id('settings-dialog').close(); toast('模型选择已保存到此浏览器。');
});
id('new-project').addEventListener('click', resetProject); id('library-new').addEventListener('click', resetProject); id('empty-create').addEventListener('click', resetProject); id('export-library').addEventListener('click', exportLibrary);
document.querySelectorAll('[data-view]').forEach((link) => link.addEventListener('click', (event) => { event.preventDefault(); setView(link.dataset.view); }));
fetch('/api/status').then((r) => r.json()).then((info) => {
  state.textModels = Array.isArray(info.textModels) ? info.textModels : [];
  state.imageModels = Array.isArray(info.imageModels) ? info.imageModels : [];
  const savedText = savedModelPreference('text-model'); const savedImage = savedModelPreference('image-model');
  state.textModel = renderModelOptions('text-model', state.textModels, savedText || info.defaultTextModel);
  state.imageModel = renderModelOptions('image-model', state.imageModels, savedImage || info.defaultImageModel);
  updateEngineLabel();
}).catch(() => toast('无法连接模型服务，请稍后刷新页面。', true));
updateLibraryCount();
