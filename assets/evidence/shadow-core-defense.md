# 보스 패턴 데이터와 실행 객체의 분리

기준 커밋: 293329f32e99aa7fbc07ba8a399bef37fe29043e

담당 범위: 개인 기획·개발. 라운드 전투, 보스 패턴, 성장·룬·인벤토리 흐름을 구현했습니다. 최고 점수 저장과 순위 비교 기능은 포함되어 있지 않습니다.

## 검증할 문제
패턴의 수치나 순서를 바꾸는 일과 새로운 행동 종류를 추가하는 일의 수정 범위는 다릅니다. 기존 행동의 수치·순서 변경과 신규 행동의 코드 추가는 수정 범위가 다릅니다.

## 코드에서 확인한 구현
페이즈·패턴 데이터는 순서와 스킬 종류를 정하고 Factory는 정의 캐시를 관리합니다. 기존 행동을 재배치할 때와 신규 행동을 만들 때를 나눠 설명합니다. 사망 시 패턴 코루틴 중단, 소환 적 반환, 지연 풀 반환 경로를 확인했습니다.

1. Boss_AI_Controller가 체력 비율로 페이즈 선택
2. 페이즈의 패턴에서 스킬 종류 읽기
3. Boss_Skill_Factory에서 정의 조회
4. Skill_Definition.Create_Runtime으로 실행 객체 생성
5. 실행 종료 후 대기하고 다음 패턴 진행

## 대안과 판단 범위
신규 행동 종류는 런타임·정의·설정 데이터 구현과 Factory 등록이 필요합니다. 현재 중앙 등록 방식과 자동 등록 방식의 장단점은 비교할 수 있지만, 변경 파일 수와 실제 작업 시간은 패턴 추가 실험 뒤에만 기재합니다.

## 코드 증빙

### Boss_AI_Controller.cs
Assets/01.Scripts/Boss/Boss_AI_Controller.cs L109–L145
원문 SHA256: 0fd76d2dc1f9f1d7267a493a627b40457d4f67d96faf99eb22d1d1467af328c0
공개 코드: https://github.com/haneul68/Shadow_Core_Defense/blob/293329f32e99aa7fbc07ba8a399bef37fe29043e/Assets/01.Scripts/Boss/Boss_AI_Controller.cs#L109-L145
```csharp
    private IEnumerator Pattern_Loop()
    {
        Boss_Phase phase = phases[current_Phase_Index];

        while (true)
        {
            Boss_Pattern pattern = phase.patterns[current_Pattern_Index];

            Skill_Runtime skill = skill_factory.Create_Boss_Skill(pattern.skill_Data.boss_Skill_Type);

            if (boss_Combat_Ani_Controller) 
            {
                skill.On_Skill_Execute += boss_Combat_Ani_Controller.Handle_Attack;
            }

            yield return StartCoroutine(skill.Execute_Coroutine(gameObject));

            if (boss_Combat_Ani_Controller)
            {
                skill.On_Skill_Execute -= boss_Combat_Ani_Controller.Handle_Attack;
            }

            Debug.Log("Idle_Start");
            yield return new WaitForSeconds(pattern.idle_Time);
            Debug.Log("Idle_End");

            current_Pattern_Index++;

            if (current_Pattern_Index >= phase.patterns.Length)
                current_Pattern_Index = 0;
        }
    }

    private void OnDeath()
    {
        if (health_manager == null) return;
        Debug.Log("[Boss] : OnDeath");
```

### Boss_Skill_Factory.cs
Assets/01.Scripts/Skill/Boss_Skill/Boss_Skill_Factory.cs L83–L94
원문 SHA256: 6d0c9d0d3a05ae45b786b62da11984a1b58b211e22f3d7abcf828c159d51280f
공개 코드: https://github.com/haneul68/Shadow_Core_Defense/blob/293329f32e99aa7fbc07ba8a399bef37fe29043e/Assets/01.Scripts/Skill/Boss_Skill/Boss_Skill_Factory.cs#L83-L94
```csharp
    public Skill_Runtime Create_Boss_Skill(Boss_Skill_Type boss_Skill_Type)
    {
        if (!boss_Skills_Cache.TryGetValue(boss_Skill_Type, out Skill_Definition definition))
        {
            Debug.LogError($"보스 스킬 캐시에 없음 : {boss_Skill_Type}");
            return null;
        }

        return definition.Create_Runtime();
    }

}
```

## 실행 검증 현황
| 항목 | 조건 | 상태 |
|---|---|---|
| 보스 패턴 1개 추가 | 데이터·Factory·기존 코드 변경 파일 수 및 시간 | 미실행 |
| 페이즈 전환 | 경계 체력과 이전 코루틴 처리 확인 | 미실행 |
| 보스 사망과 풀 반환 | 패턴 중단·소환 적·반환 상태 확인 | 미실행 |
| 인벤토리 가득 참 | 아이템 추가 실패와 UI 표시 확인 | 미실행 |

## 남은 한계
패턴 추가 실험과 페이즈 전환·사망·인벤토리 가득 참 테스트는 아직 미실행입니다. 구조 설명과 런타임 검증 결과를 구분합니다.

## 참고 문서