const lang = document.documentElement.lang === 'zh-CN' ? 'zh-CN' : 'en';
const T = {
  en: { assessments: ['Path assessments', 'Headlamp-visible resources'], ready: ['Ready nodes', n => `${n} not ready`], triangles: ['Tradeoff triangles', 'Open hypotheses'], episodes: ['Observation episodes', c => (c ? 'bounded result window' : 'complete result')], cluster: 'Cluster', capped: 'The read API returned its 200-item safety limit; this is a lower bound, not a cluster-wide total.', nodeReady: 'Ready', nodeNotReady: 'Not ready', error: 'The sanitized snapshot could not be loaded.' },
  'zh-CN': { assessments: ['路径评估', 'Headlamp 可见的资源'], ready: ['就绪节点', n => `${n} 个未就绪`], triangles: ['权衡三角', '未决假设'], episodes: ['观察片段', c => (c ? '结果窗口有上限' : '完整结果')], cluster: '集群', capped: '读取接口返回了 200 条的安全上限；这是下限，不是全集群总数。', nodeReady: '就绪', nodeNotReady: '未就绪', error: '无法加载脱敏快照。' },
}[lang];
const number = new Intl.NumberFormat(lang);
const stateClass = value => `state-${String(value).toLowerCase().replace(/[^a-z]+/g, '-')}`;
function renderBars(target, distribution) { const total = Object.values(distribution).reduce((sum, value) => sum + value, 0) || 1; target.innerHTML = Object.entries(distribution).map(([label, value]) => `<div class="bar-row"><span>${label}</span><div><i class="${stateClass(label)}" style="width:${Math.max(3, value / total * 100)}%"></i></div><b>${value}</b></div>`).join(''); }
function metric(label, value, detail) { return `<article><span>${label}</span><strong>${number.format(value)}</strong><small>${detail}</small></article>`; }
async function loadSnapshot() {
  const response = await fetch('/wiki/data/cluster-snapshot.json', {cache: 'no-store'}); if (!response.ok) throw new Error(`snapshot request failed: ${response.status}`); const data = await response.json();
  document.querySelector('#snapshot-time').textContent = new Date(data.generatedAt).toLocaleString(lang, {dateStyle: 'medium', timeStyle: 'short'});
  document.querySelector('#cluster-hash').textContent = `${T.cluster} ${data.source.cluster} · ${data.source.api}`;
  const capped = data.totals.observationEpisodes.capped;
  document.querySelector('#metrics').innerHTML = [metric(T.assessments[0], data.totals.pathAssessments, T.assessments[1]), metric(T.ready[0], data.nodeReadiness.true || 0, T.ready[1](data.nodeReadiness.false || 0)), metric(T.triangles[0], data.totals.tradeoffTriangles, T.triangles[1]), metric(T.episodes[0], data.totals.observationEpisodes.returned, T.episodes[1](capped))].join('');
  renderBars(document.querySelector('#assessment-states'), data.stateDistribution.pathAssessments); renderBars(document.querySelector('#episode-states'), data.stateDistribution.observationEpisodes);
  document.querySelector('#episode-note').textContent = capped ? T.capped : '';
  document.querySelector('#assessment-rows').innerHTML = data.pathAssessments.map(item => `<tr><td><code>${item.id}</code></td><td><span class="state ${stateClass(item.state)}">${item.state}</span></td><td>${item.nodeReady === true ? T.nodeReady : item.nodeReady === false ? T.nodeNotReady : '—'}</td><td>${item.pathEvidence}</td><td>${item.evidenceRefs}</td><td><time datetime="${item.observedAt}">${new Date(item.observedAt).toLocaleString(lang, {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'})}</time></td></tr>`).join('');
}
loadSnapshot().catch(error => { document.querySelector('#metrics').innerHTML = `<p class="error">${T.error}</p>`; console.error(error); });
