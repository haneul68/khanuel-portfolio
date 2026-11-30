/* Technical explanations live with their gameplay chapter. */
function technicalCodeHTML(code) {
  return `<details class="evidence-code"><summary><span><b>${escapeHTML(code.name)}</b><small>${escapeHTML(code.description)} · L${code.start}–L${code.end}</small></span><span aria-hidden="true">＋</span></summary><div class="evidence-code-body"><p>${escapeHTML(code.path)} · L${code.start}–L${code.end}</p><pre tabindex="0" aria-label="${escapeHTML(code.name)} 코드"><code>${escapeHTML(code.text)}</code></pre></div></details>`;
}
function renderTechnicalStory(section) {
  const detail=section.technical;
  const record=PORTFOLIO_EVIDENCE.projects[detail.projectId];
  const media=(section.blocks||[]).filter(block=>block.kind==='media');
  const step=(number,title,text)=>`<div class="technical-story-step" data-step="${number}"><h4><span>${number}</span>${title}</h4><p>${escapeHTML(text)}</p></div>`;
  const codes=detail.codes.map(name=>record.code.find(code=>code.name===name)).filter(Boolean);
  const transitions=detail.transitions&&record.transitions?`<div class="evidence-table" tabindex="0" role="region" aria-label="상태와 관계 전이"><table><thead><tr><th>구간</th><th>조건</th><th>처리 주체</th><th>거부 또는 유지 조건</th></tr></thead><tbody>${record.transitions.map(row=>`<tr>${row.map(value=>`<td>${escapeHTML(value)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'';
  return `${media.length?renderShowcaseSection({...section,technical:null,blocks:media}):''}<div class="technical-story">${step('01','문제',detail.problem)}${step('02','원인',detail.cause)}${step('03','해결 방법',detail.solution)}${transitions}${step('04','대안과 선택',detail.alternatives)}<div class="technical-story-step technical-story-code"><h4><span>05</span>관련 코드</h4><div class="evidence-code-grid">${codes.map(technicalCodeHTML).join('')}</div></div>${step('06','검증 결과',detail.verification)}${detail.ax?axEvidenceHTML({id:detail.projectId}):''}${step('07','한계',detail.limits)}</div>`;
}
