# 보스 패턴 데이터와 실행 객체의 분리

커밋 293329f32e99aa7fbc07ba8a399bef37fe29043e

## 담당 범위
개인 기획·개발. 중앙 코어를 지키는 라운드 전투, 보스 패턴, 캐릭터 성장·룬·인벤토리 흐름을 구현했습니다.

## 설계 과제
보스의 페이즈별 패턴 순서와 스킬 실행 로직을 분리했습니다. 기존 스킬의 수치·순서는 데이터로 조정하고, 새로운 행동은 실행 객체를 추가하는 구조로 구성했습니다.

## 구현 방식
Boss_AI_Controller가 페이즈·패턴 데이터에 따라 실행 순서를 정하고, Boss_Skill_Factory가 스킬 정의를 찾아 실행 객체를 생성합니다. 보스 사망 시에는 패턴 코루틴을 중단하고 소환한 적과 보스를 풀에 반환하도록 연결했습니다.

1. Boss_AI_Controller가 체력 비율로 페이즈 선택
2. 페이즈의 패턴에서 스킬 종류 읽기
3. Boss_Skill_Factory에서 정의 조회
4. Skill_Definition.Create_Runtime으로 실행 객체 생성
5. 실행 종료 후 대기하고 다음 패턴 진행

## 구현 기준
Factory에서 스킬 정의를 찾아 실행 객체를 생성하므로 패턴 진행 코드와 개별 스킬 동작을 분리할 수 있습니다. 스킬 종류별 생성 지점은 Factory에 모았습니다.

## 구현 코드
### Boss_AI_Controller.cs
스킬 실행과 대기 시간을 연결하는 보스 패턴 순환

Assets/01.Scripts/Boss/Boss_AI_Controller.cs L109–L145
[코드 원문](https://github.com/haneul68/Shadow_Core_Defense/blob/293329f32e99aa7fbc07ba8a399bef37fe29043e/Assets/01.Scripts/Boss/Boss_AI_Controller.cs#L109-L145)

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
스킬 종류에 맞는 정의를 찾아 실행 객체 생성

Assets/01.Scripts/Skill/Boss_Skill/Boss_Skill_Factory.cs L83–L94
[코드 원문](https://github.com/haneul68/Shadow_Core_Defense/blob/293329f32e99aa7fbc07ba8a399bef37fe29043e/Assets/01.Scripts/Skill/Boss_Skill/Boss_Skill_Factory.cs#L83-L94)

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

## 구조와 적용 범위
기존 행동의 수치·순서 변경은 데이터를 수정하고, 신규 행동 종류를 추가할 때는 런타임·정의·설정 데이터와 Factory 등록을 함께 추가하는 구조입니다.
