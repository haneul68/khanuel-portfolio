/* Commit-pinned evidence. Runtime results are never inferred from source review. */
let portfolioFocus='multiplayer';
function focusProjectIds(){return portfolioFocus==='mobile'?['gn-banc','shadow-core-defense']:['chaos-arena','cops-catch'];}
function isRepresentative(project){return focusProjectIds().includes(projectId(project));}
function axEvidenceHTML(project){
  if(projectId(project)!=='gn-banc')return '';
  return `<div class="ax-evidence"><h3>AI를 활용한 보상 검증 실험</h3><p>커밋된 보상 계산을 대상으로 Codex에 테스트 초안 작성·실행·로그 정리를 맡긴 별도 실험입니다. 원본 계산과 최대 24시간 상한 제안을 비교했으며, 아래 결과는 원본 게임에 반영한 기능이 아닌 실험용 단위 검사 결과입니다.</p><dl class="ax-results"><div><dt>원본 코드 단위 검사</dt><dd>10 통과 / 2 실패</dd></div><div><dt>24시간 상한 제안 검사</dt><dd>14 통과 / 2 실패</dd></div></dl><p>실패 2건은 동일 수령 메서드 반복 호출에 대한 방어가 없는 결과입니다. 검사는 보상 계산 메서드와 테스트용 광고 콜백을 대상으로 진행했습니다.</p><div class="evidence-actions"><a class="text-link" href="assets/ax/AX_CASE_STUDY.md" download>역할 분담과 실행 기록 ↓</a><a class="text-link" href="assets/ax/results-summary.json" download>단위 검사 결과 기록 ↓</a></div></div>`;
}
function renderFocusOverview(){
  const host=$('focusOverview');if(!host)return;
  host.innerHTML=`<div class="focus-label">대표 프로젝트</div><div class="focus-switch" role="group" aria-label="대표 프로젝트 분야"><button type="button" data-portfolio-focus="multiplayer" aria-pressed="${portfolioFocus==='multiplayer'}">멀티플레이</button><button type="button" data-portfolio-focus="mobile" aria-pressed="${portfolioFocus==='mobile'}">모바일 RPG</button></div><div class="focus-projects">${focusProjectIds().map((id,i)=>{const p=DATA.projects.find(x=>projectId(x)===id);return `<a href="${projectHref(p)}"><span class="focus-number">0${i+1}</span><span><b>${escapeHTML(p.title)}</b><small>${escapeHTML(p.cardRole || p.contribution)}</small></span><span aria-hidden="true">→</span></a>`;}).join('')}</div><a class="focus-github" href="https://github.com/haneul68" target="_blank" rel="noopener noreferrer">GitHub</a>`;
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-portfolio-focus]');if(!button)return;
  portfolioFocus=button.dataset.portfolioFocus;
  renderFocusOverview();delete $('featuredGame').dataset.project;renderLibrary();
});
