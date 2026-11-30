/* Commit-pinned evidence. Runtime results are never inferred from source review. */
let portfolioFocus='multiplayer';
function focusProjectIds(){return portfolioFocus==='progression'?['gn-banc','shadow-core-defense']:['chaos-arena','cops-catch'];}
function isRepresentative(project){return focusProjectIds().includes(projectId(project));}
function axEvidenceHTML(project){
  if(projectId(project)!=='gn-banc')return '';
  const changedCode="    public void Collect_Button() \n    {\n        if (claimState != RewardClaimState.Available)\n            return;\n\n        claimState = RewardClaimState.Claimed;\n        GrantReward(1);\n        DisableOBJ_Get_Out();\n    }\n\n    private void GrantReward(int multiplier)\n    {\n        DataManager.m_Data.Money += offline_Money * multiplier;\n        DataManager.m_Data.EXP += offline_Exp * multiplier;\n        foreach (var item in offline_Items) \n        {\n            BaseManager.Inventory_Mng.Get_Item(item.Value.Data, item.Value.holder.Count * multiplier);\n        }\n        Main_UI.instance.TextCheck();\n    }\n    public void ADS_Collect_Button()\n    {\n        if (claimState != RewardClaimState.Available)\n            return;\n\n        claimState = RewardClaimState.WaitingForAd;\n        BaseManager.ADS_Mng.Load_Reward_ADS(() => \n        {\n            if (claimState != RewardClaimState.WaitingForAd)\n                return;\n\n            claimState = RewardClaimState.Claimed;\n            GrantReward(2);\n        });\n        DisableOBJ_Get_Out();\n    }";
  return `<aside class="ax-evidence ax-case" aria-labelledby="axCaseTitle">
  <header class="ax-case-heading"><span class="eyebrow">AI 활용 · 검증본 수정과 재검사</span><h3 id="axCaseTitle">AI로 오프라인 보상 테스트를 자동화하고, 발견한 문제를 수정하기</h3></header>
  <p>일반·광고 수령 메서드를 반복 호출하면 같은 보상이 다시 더해지는 문제를 확인했습니다. 별도 검증본의 UI_OffLine에 수령 상태를 추가하고, 동일한 21개 검사로 변경 전후를 비교했습니다.</p>
  <div class="ax-role-grid">
    <div><h4>문제의 원인</h4><p>수령 완료 여부를 검사하지 않고 호출할 때마다 재화·경험치·아이템을 지급했습니다. 광고 대기 중 재요청이나 완료 콜백 반복도 구분하지 않았습니다.</p></div>
    <div><h4>변경한 처리</h4><p>수령 가능·광고 대기·수령 완료 상태를 나눴습니다. 지급 전에 상태를 변경하고, 광고 완료는 대기 상태일 때만 한 번 처리했습니다. 실제 지급은 GrantReward로 모았습니다.</p></div>
  </div>
  <p class="ax-state-flow"><b>일반 수령</b> 수령 가능 → 완료 <span aria-hidden="true">/</span> <b>광고 수령</b> 수령 가능 → 광고 대기 → 완료</p>
  <dl class="ax-results"><div><dt>변경 전 · 같은 21개 검사</dt><dd>14 통과 / 7 실패</dd></div><div><dt>변경 후 · 같은 21개 검사</dt><dd>21 통과 / 0 실패</dd></div></dl>
  <div class="ax-findings">
    <article><span>일반 수령 메서드 2회</span><strong>변경 전 240 → 변경 후 120</strong><p>한 번 받을 테스트 보상 120이 반복 호출 후에도 한 번만 지급됐습니다.</p></article>
    <article><span>광고 수령 메서드 2회</span><strong>변경 전 480 → 변경 후 240</strong><p>광고 보상 240을 지급한 뒤에는 추가 수령 요청을 무시하도록 바뀌었습니다.</p></article>
    <article><span>광고 대기·완료 콜백 반복</span><strong>재요청 차단 · 완료는 한 번만</strong><p>대기 중 일반·광고 수령을 차단하고, 완료 콜백이 반복돼도 추가 지급하지 않았습니다.</p></article>
  </div>
  <p class="ax-run-summary">기존 동작·24시간 상한 검사 14개와 반복·교차 수령 검사 7개를 동일하게 사용했습니다. 광고는 테스트용 콜백으로 확인했습니다.</p>
  <p class="ax-application">수정·검사는 게임 원본과 분리한 검증본에서 완료했습니다. 원본 게임에는 반영하지 않았으며, 수령 상태는 같은 컴포넌트 인스턴스 안에서 유지됩니다.</p>
  <details class="ax-conditions"><summary>검사 조건과 역할 보기</summary><ul><li>직접 정한 범위: 기존 코드 기준 확인, 최대 24시간 보상, 원본 게임 변경 제외. Codex는 수정 코드·테스트 작성과 실행·결과 비교를 수행했습니다.</li><li>고정 입력: 3초당 테스트 재화 120·경험치 30. 실제 게임 밸런스 수치가 아닙니다.</li><li>기존 동작을 기록하는 음수 시간·0초 간격 검사는 유지했습니다. 이번 수정 대상은 수령 중복 방어입니다.</li><li>광고 취소·실패 시 대기 해제와 UI 재사용 시 새 보상 초기화, 재접속 이후의 지급 이력은 원본 연동 단계에서 별도로 다뤄야 합니다.</li><li>Unity 6000.3.19f1·Unity CLI 1.1.0 EditMode에서 실행했습니다. 원본 프로젝트는 Unity 6000.0.58f2입니다.</li></ul></details>
  <details class="evidence-code ax-changed-code"><summary><span><b>검증본에서 변경한 수령 처리</b><small>UI_OffLine.cs · L89–L124</small></span><span aria-hidden="true">＋</span></summary><div class="evidence-code-body"><p>검증본 Assets/Tests/Production/UI_OffLine.cs · L89–L124</p><pre tabindex="0" aria-label="검증본 보상 수령 상태 처리 코드"><code>${escapeHTML(changedCode)}</code></pre></div></details>
</aside>`;
}
function renderFocusOverview(){
  const host=$('focusOverview');if(!host)return;
  host.innerHTML=`<div class="focus-label">대표 게임</div><div class="focus-switch" role="group" aria-label="대표 프로젝트 분야"><button type="button" data-portfolio-focus="multiplayer" aria-pressed="${portfolioFocus==='multiplayer'}">멀티플레이</button><button type="button" data-portfolio-focus="progression" aria-pressed="${portfolioFocus==='progression'}">모바일 RPG</button></div><div class="focus-projects">${focusProjectIds().map((id,i)=>{const p=DATA.projects.find(x=>projectId(x)===id);return `<a href="${projectHref(p)}"><span class="focus-number">0${i+1}</span><span><span class="focus-title"><b>${escapeHTML(p.title)}</b><em class="focus-platform">${escapeHTML(p.platform || '')}</em></span><small>${escapeHTML(p.cardRole || p.contribution)}</small></span><span aria-hidden="true">→</span></a>`;}).join('')}</div><a class="focus-github" href="https://github.com/haneul68" target="_blank" rel="noopener noreferrer">GitHub</a>`;
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-portfolio-focus]');if(!button)return;
  portfolioFocus=button.dataset.portfolioFocus;
  renderFocusOverview();delete $('featuredGame').dataset.project;renderLibrary();
});
