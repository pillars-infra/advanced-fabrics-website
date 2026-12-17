const lang = document.documentElement.lang === 'zh-CN' ? 'zh-CN' : 'en';
const T = {
  en: { assessments: ['Path assessments', 'Headlamp-visible resources'], ready: ['Ready nodes', n => `${n} not ready`], triangles: ['Tradeoff triangles', 'Open hypotheses'], episodes: ['Observation episodes', c => (c ? 'bounded result window' : 'complete result')], cluster: 'Cluster', capped: 'The read API returned its 200-item safety limit; this is a lower bound, not a cluster-wide total.', nodeReady: 'Ready', nodeNotReady: 'Not ready', error: 'The sanitized snapshot could not be loaded.', live: 'live from the cluster', fallback: 'last published copy (live view unavailable)' },
  'zh-CN': { assessments: ['路径评估', 'Headlamp 可见的资源'], ready: ['就绪节点', n => `${n} 个未就绪`], triangles: ['权衡三角', '未决假设'], episodes: ['观察片段', c => (c ? '结果窗口有上限' : '完整结果')], cluster: '集群', capped: '读取接口返回了 200 条的安全上限；这是下限，不是全集群总数。', nodeReady: '就绪', nodeNotReady: '未就绪', error: '无法加载脱敏快照。', live: '集群实时数据', fallback: '最近发布的副本（实时数据暂不可用）' },
}[lang];
const number = new Intl.NumberFormat(lang);
const stateClass = value => `state-${String(value).toLowerCase().replace(/[^a-z]+/g, '-')}`;
function renderBars(target, distribution) { const total = Object.values(distribution).reduce((sum, value) => sum + value, 0) || 1; target.innerHTML = Object.entries(distribution).map(([label, value]) => `<div class="bar-row"><span>${label}</span><div><i class="${stateClass(label)}" style="width:${Math.max(3, value / total * 100)}%"></i></div><b>${value}</b></div>`).join(''); }
function metric(label, value, detail) { return `<article><span>${label}</span><strong>${number.format(value)}</strong><small>${detail}</small></article>`; }
// Live view first (advfab-system/advfab-public-api); the committed copy is the fallback.
const LIVE = 'https://advfab.service.re8ch.com/v1/snapshot.json';
const ID = /^[0-9a-f]{12}$/, STATE = /^[A-Za-z][A-Za-z0-9 _-]{0,39}$/, TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/;
const count = v => Number.isInteger(v) && v >= 0;
const states = d => d && typeof d === 'object' && Object.entries(d).every(([k, v]) => STATE.test(k) && count(v));
function validLive(d) {
  try {
    return d.schemaVersion === '1.0.0' && TIME.test(d.generatedAt) && d.privacy.rawIdentifiersPublished === false && ID.test(d.source.cluster)
      && count(d.totals.pathAssessments) && count(d.totals.tradeoffTriangles) && count(d.totals.observationEpisodes.returned)
      && ['pathAssessments', 'tradeoffTriangles', 'observationEpisodes'].every(k => states(d.stateDistribution[k]))
      && count(d.nodeReadiness.true) && count(d.nodeReadiness.false)
      && Array.isArray(d.pathAssessments) && d.pathAssessments.length === d.totals.pathAssessments
      && d.pathAssessments.every(r => ID.test(r.id) && STATE.test(r.state) && [true, false, null].includes(r.nodeReady) && count(r.pathEvidence) && count(r.evidenceRefs) && (r.observedAt === null || TIME.test(r.observedAt)))
      && Array.isArray(d.triangles) && d.triangles.length === d.totals.tradeoffTriangles
      && d.triangles.every(t => ID.test(t.id) && STATE.test(t.state) && count(t.vertices) && count(t.edges) && count(t.missingEvidence));
  } catch { return false; }
}
async function fetchSnapshot() {
  try {
    const response = await fetch(LIVE, {mode: 'cors', signal: AbortSignal.timeout(8000)});
    const data = response.ok ? await response.json() : null;
    if (validLive(data)) return [data, true];
  } catch (error) { console.warn('live AdvFab view unavailable', error); }
  const response = await fetch('/wiki/data/cluster-snapshot.json', {cache: 'no-store'}); if (!response.ok) throw new Error(`snapshot request failed: ${response.status}`);
  return [await response.json(), false];
}
async function loadSnapshot() {
  const [data, live] = await fetchSnapshot();
  document.querySelector('#snapshot-time').textContent = new Date(data.generatedAt).toLocaleString(lang, {dateStyle: 'medium', timeStyle: 'short'});
  document.querySelector('#cluster-hash').textContent = `${T.cluster} ${data.source.cluster} · ${data.source.api} · ${live ? T.live : T.fallback}`;
  const capped = data.totals.observationEpisodes.capped;
  document.querySelector('#metrics').innerHTML = [metric(T.assessments[0], data.totals.pathAssessments, T.assessments[1]), metric(T.ready[0], data.nodeReadiness.true || 0, T.ready[1](data.nodeReadiness.false || 0)), metric(T.triangles[0], data.totals.tradeoffTriangles, T.triangles[1]), metric(T.episodes[0], data.totals.observationEpisodes.returned, T.episodes[1](capped))].join('');
  renderBars(document.querySelector('#assessment-states'), data.stateDistribution.pathAssessments); renderBars(document.querySelector('#episode-states'), data.stateDistribution.observationEpisodes);
  document.querySelector('#episode-note').textContent = capped ? T.capped : '';
  document.querySelector('#assessment-rows').innerHTML = data.pathAssessments.map(item => `<tr><td><code>${item.id}</code></td><td><span class="state ${stateClass(item.state)}">${item.state}</span></td><td>${item.nodeReady === true ? T.nodeReady : item.nodeReady === false ? T.nodeNotReady : '—'}</td><td>${item.pathEvidence}</td><td>${item.evidenceRefs}</td><td><time datetime="${item.observedAt}">${new Date(item.observedAt).toLocaleString(lang, {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'})}</time></td></tr>`).join('');
}
loadSnapshot().catch(error => { document.querySelector('#metrics').innerHTML = `<p class="error">${T.error}</p>`; console.error(error); });
setInterval(() => { if (document.visibilityState === 'visible') loadSnapshot().catch(error => console.warn(error)); }, 60000);
