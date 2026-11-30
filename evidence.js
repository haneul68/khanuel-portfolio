/* Commit-pinned evidence. Runtime results are never inferred from source review. */
let portfolioFocus='multiplayer';
function focusProjectIds(){return portfolioFocus==='progression'?['gn-banc','shadow-core-defense']:['chaos-arena','cops-catch'];}
function isRepresentative(project){return focusProjectIds().includes(projectId(project));}
function axEvidenceHTML(project){
  if(projectId(project)!=='gn-banc')return '';
  return `<aside class="ax-evidence ax-case" aria-labelledby="axCaseTitle">
    <header class="ax-case-heading"><span class="eyebrow">AI 활용 · 반복 검사 자동화</span><h3 id="axCaseTitle">오프라인 보상 계산을 자동으로 점검하기</h3></header>
    <p>보상 계산을 바꾼 뒤 같은 조건으로 다시 확인할 수 있도록, UI_OffLine의 입력 시간과 예상 보상을 테스트 코드로 정리했습니다. 기존 계산 검사 12개를 유지하고, 최대 24시간 제한을 확인하는 경계값 검사 4개를 추가했습니다.</p>
    <div class="ax-role-grid">
      <div><h4>직접 정한 기준</h4><p>기존 코드 기준으로 확인하고, 최대 보상 인정 시간은 24시간으로 지정했습니다.</p></div>
      <div><h4>Codex에 맡긴 작업</h4><p>테스트·기대값 초안 작성, Unity CLI 실행, 실패 로그와 변경 전후 결과 정리를 맡겼습니다.</p></div>
    </div>
    <h4 class="ax-findings-title">어떤 조건에서, 어떤 결과가 나왔나</h4>
    <div class="ax-findings">
      <article><span>24시간 경계값 4개</span><strong>초과 시간은 24시간으로 제한</strong><p>24시간 1초·48시간을 입력해도 24시간분의 재화·경험치·아이템 추첨 횟수로 계산됐습니다. 상한 직전·정확히 상한인 입력도 함께 확인했습니다.</p></article>
      <article><span>일반 수령 메서드 2회 호출</span><strong>테스트 재화 120 → 240</strong><p>한 번만 지급해야 한다는 조건으로 검사했지만, 같은 보상이 다시 더해졌습니다. 중복 호출을 막는 처리가 필요한 지점을 확인했습니다.</p></article>
      <article><span>광고 수령 메서드 2회 호출</span><strong>테스트 재화 240 → 480</strong><p>테스트용 광고 콜백을 연결한 검사에서도 두 번 지급됐습니다. 실제 광고 SDK 대신 콜백 대역으로 수령 로직을 확인한 결과입니다.</p></article>
    </div>
    <p class="ax-run-summary">원본: 12개 중 10개 통과·2개 실패 / 24시간 제한 제안: 16개 중 14개 통과·2개 실패. 추가한 경계값 4개는 통과했고, 중복 호출 2건은 두 버전에서 동일하게 확인됐습니다.</p>
    <p class="ax-application">적용 범위: 게임 원본과 분리한 Unity EditMode 검사입니다. 24시간 제한은 검토용 코드이며 게임 원본에는 반영하지 않았습니다.</p>
    <details class="ax-conditions"><summary>검사 조건 보기</summary><ul><li>고정 입력: 3초당 재화 120·경험치 30. 실제 게임 밸런스 수치가 아닌 검토용 테스트 입력입니다.</li><li>상한 경계: 86,399초·86,400초·86,401초·172,800초.</li><li>광고·인벤토리 등 외부 의존성은 테스트용 객체로 대체했습니다. 보상 계산과 수령 메서드를 검사한 결과입니다.</li><li>테스트 구성 수정: 에디터 전용 어셈블리에서 컴포넌트를 만들지 못한 오류가 발생해, 실행 대상과 테스트 어셈블리를 분리한 뒤 재실행했습니다.</li><li>실행 환경: Unity 6000.3.19f1·Unity CLI 1.1.0. 원본 프로젝트의 Unity 버전은 6000.0.58f2입니다.</li></ul></details>
  </aside>`;
}
function renderFocusOverview(){
  const host=$('focusOverview');if(!host)return;
  host.innerHTML=`<div class="focus-label">대표 프로젝트</div><div class="focus-switch" role="group" aria-label="대표 프로젝트 분야"><button type="button" data-portfolio-focus="multiplayer" aria-pressed="${portfolioFocus==='multiplayer'}">멀티플레이</button><button type="button" data-portfolio-focus="progression" aria-pressed="${portfolioFocus==='progression'}">성장·보상</button></div><div class="focus-projects">${focusProjectIds().map((id,i)=>{const p=DATA.projects.find(x=>projectId(x)===id);return `<a href="${projectHref(p)}"><span class="focus-number">0${i+1}</span><span><span class="focus-title"><b>${escapeHTML(p.title)}</b><em class="focus-platform">${escapeHTML(p.platform || '')}</em></span><small>${escapeHTML(p.cardRole || p.contribution)}</small></span><span aria-hidden="true">→</span></a>`;}).join('')}</div><a class="focus-github" href="https://github.com/haneul68" target="_blank" rel="noopener noreferrer">GitHub</a>`;
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-portfolio-focus]');if(!button)return;
  portfolioFocus=button.dataset.portfolioFocus;
  renderFocusOverview();delete $('featuredGame').dataset.project;renderLibrary();
});
