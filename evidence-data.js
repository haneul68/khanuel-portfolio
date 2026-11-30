const PORTFOLIO_EVIDENCE = {
  "checkedAt": "2026-11-30",
  "basis": "커밋 기준 정적 분석. 실행한 검증은 별도 명시.",
  "projects": {
    "chaos-arena": {
      "title": "입력에서 공격 판정까지 권한 흐름",
      "scope": "플레이어 조작, 공통 전투 구조, 어쌔신·브루트 전투 기능과 라운드 진행을 담당했습니다.",
      "flow": [
        "NetworkInputData로 입력 전달",
        "NetworkThirdPersonController.GetInput에서 입력 읽기",
        "StateAuthority에서 CharacterCombat.AttackInput 호출",
        "공격 데이터와 피격 대상을 검사",
        "PlayerCharacter.TakeDamage에서 HP 변경"
      ],
      "problem": "멀티플레이에서는 입력을 받는 클라이언트와 공격·피해 결과를 결정하는 주체를 나눠야 합니다. 플레이어 입력부터 공격 판정과 HP 반영까지 권한에 따라 처리하도록 구성했습니다.",
      "method": "방 생성·참가는 Host/Client로 구분되어 있습니다. 공격 입력과 피해 적용에는 StateAuthority 검사가 있고, 공격 인덱스 등 지속 상태는 Networked 속성, 공격 애니메이션 등 사건 전달은 RPC를 사용합니다. CharacterActionLock은 행동별 잠금 횟수를 관리합니다.",
      "alternatives": "공격 인덱스와 HP처럼 유지해야 하는 값은 Networked 속성으로 복제하고, 공격 애니메이션처럼 발생 시 전달할 연출은 RPC로 구분했습니다. CharacterActionLock은 행동별 잠금 횟수를 관리해 현재 행동에 따른 입력 제한을 처리합니다.",
      "limits": "플레이어의 사망·궁극기 사용·대쉬 상태에 따라 공격 입력을 제한하고, 피해 처리에서는 같은 팀의 공격을 제외한 뒤 피해 감소율과 HP를 반영합니다.",
      "code": [
        {
          "name": "NetworkThirdPersonController.cs",
          "path": "Assets/02.Scripts/Character/NetworkThirdPersonController.cs",
          "start": 628,
          "end": 656,
          "sha256": "5d6fdb0db6954e77131846a17d3bd76ba1037b02f6512e4920234c04ee9a2cc3",
          "text": "    private void Attack(NetworkInputData input)\n    {\n        if (_playerCharacter != null &&\n            _playerCharacter.IsDead)\n        {\n            return;\n        }\n        if (_playerCharacter != null && _playerCharacter.IsUsingUltimate)\n        {\n            return;\n        }\n\n\n        if (!input.Attack)\n            return;\n\n        if (_playerCharacter.IsDashing)\n            return;\n\n        if (HasStateAuthority)\n        {\n            _combat?.AttackInput();\n        }\n    }\n\n    private void PlayAttackAnimation()\n    {\n        _animator.SetTrigger(_animIDAttack);\n    }",
          "url": "https://github.com/Yongwankim1/Chaos-Arena/blob/887072c1ae230e739c5f4395c99e894916064fa6/Assets/02.Scripts/Character/NetworkThirdPersonController.cs#L628-L659",
          "lastAuthor": "haneul68",
          "description": "플레이어 상태에 따른 공격 입력 제한과 StateAuthority의 공격 처리"
        },
        {
          "name": "PlayerCharacter.cs",
          "path": "Assets/02.Scripts/Character/PlayerCharacter.cs",
          "start": 239,
          "end": 277,
          "sha256": "951864d2ddf9abf152973994f25b0809a24e99475f0177539d3cb49b45e40537",
          "text": "    public void TakeDamage(int damage, IAttacker attacker)\n    {\n        if (!HasStateAuthority)\n            return;\n\n        PlayerCharacter attackerPlayer = attacker?.GetAttacker()?.GetComponent<PlayerCharacter>();\n\n        if (attackerPlayer != null)\n        {\n            if (attackerPlayer.Team == Team)\n            {\n                return;\n            }\n        }\n\n        _stealth?.ExitStealth();\n\n        DelayManaRegen();\n\n        _lastAttacker = attacker;\n\n        float finalDamage = damage;\n\n        if (DamageReductionPercent > 0f)\n        {\n            finalDamage *= (1f - DamageReductionPercent * 0.01f);\n        }\n\n        CurrentHP = Mathf.Max(0,CurrentHP - Mathf.RoundToInt(finalDamage));\n\n        RPC_PlayDamageVignette();\n\n        NotifyEnemyHUD(attacker);\n\n        if (CurrentHP <= 0)\n        {\n            Die();\n        }\n    }",
          "url": "https://github.com/Yongwankim1/Chaos-Arena/blob/887072c1ae230e739c5f4395c99e894916064fa6/Assets/02.Scripts/Character/PlayerCharacter.cs#L239-L280",
          "lastAuthor": "haneul68",
          "description": "같은 팀 공격 제외, 피해 감소율 적용, HP 갱신과 사망 처리"
        }
      ],
      "resources": [
        [
          "Fusion 권한과 NetworkObject",
          "https://doc.photonengine.com/fusion/v2/manual/network-object"
        ],
        [
          "RPC와 상태 복제",
          "https://doc.photonengine.com/fusion/v2/tutorials/host-mode-basics/6-remote-procedure-calls"
        ]
      ],
      "commit": "887072c1ae230e739c5f4395c99e894916064fa6",
      "publicRepository": true,
      "repository": "https://github.com/Yongwankim1/Chaos-Arena",
      "authoredCommit": "976a52b756dc5eb778d2a61f34e35927a39be4e0"
    },
    "cops-catch": {
      "title": "효과 상태와 호송 수감 관계의 분리",
      "scope": "기획·초기 공용 구조, 플레이어 기능, 사물 변신, 감옥 상호작용, 튜토리얼 진행·보상. 감옥 자체와 연동하는 플레이어 측 인터페이스·상호작용 처리를 담당했습니다.",
      "flow": [
        "효과 플래그로 이동·상호작용 허용 판단",
        "잡기 컴포넌트에서 호송 대상 확인",
        "감옥 상호작용에서 역할·대상 검사",
        "IJailable.EnterJail로 플레이어 수감 반영",
        "서버 감옥 판정 후 ExitJail로 해제"
      ],
      "problem": "기절에서 회복하더라도 호송이나 수감 관계까지 함께 풀려서는 안 됩니다. 조작을 제한하는 효과 상태와 다른 플레이어·감옥에 연결되는 관계를 분리해 관리했습니다.",
      "method": "Player_Status_Controller_RB는 Stunned·Immobilized·Ragdoll 등 비트 플래그를 Networked 속성으로 관리합니다. 수감 여부와 감옥 식별자는 Player_Jailable_RB의 별도 Networked 속성입니다. 감옥 개발자는 IJailable 인터페이스를 호출하고 플레이어 위치·상태 복구는 해당 컴포넌트가 처리합니다.",
      "alternatives": "감옥과 플레이어의 연결은 IJailable 인터페이스로 구성했습니다. 감옥 측에서 수감·해제를 요청하면 플레이어 컴포넌트가 위치와 수감 상태를 반영하도록 역할을 나눴습니다.",
      "limits": "Stunned·Immobilized·Ragdoll 효과 플래그로 이동과 상호작용 가능 여부를 판단합니다. 호송 대상과 수감 정보는 별도로 관리하며, 수감 중 이동 허용 여부는 allowMoveWhileJailed 설정으로 제어합니다.",
      "code": [
        {
          "name": "Player_Status_Controller_RB.cs",
          "path": "Assets/02.Scripts/KHN/01.Scripts/Player/RB_Test_Code/Player_Status_Controller_RB.cs",
          "start": 53,
          "end": 71,
          "sha256": "dee502ee992badf003e6066cb819219849f6cc34cbc887172b59ec7dc82603ea",
          "text": "    public bool CanMove()\n    {\n        return HasNoBlockingStatus(StatusFlags.Stunned | StatusFlags.Immobilized | StatusFlags.Ragdoll);\n    }\n\n    public bool CanJump()\n    {\n        return HasNoBlockingStatus(StatusFlags.Stunned | StatusFlags.Immobilized | StatusFlags.Ragdoll);\n    }\n\n    public bool CanInteract()\n    {\n        return HasNoBlockingStatus(StatusFlags.Stunned | StatusFlags.Immobilized | StatusFlags.Ragdoll | StatusFlags.Hanging);\n    }\n\n    public bool CanUseItem()\n    {\n        return HasNoBlockingStatus(StatusFlags.Stunned | StatusFlags.Immobilized | StatusFlags.Ragdoll | StatusFlags.Hanging | StatusFlags.Grabbing);\n    }",
          "url": "",
          "lastAuthor": "haneul68",
          "description": "상태 플래그에 따른 이동·점프·상호작용·아이템 사용 제한"
        },
        {
          "name": "Player_Jailable_RB.cs",
          "path": "Assets/02.Scripts/KHN/01.Scripts/Player/RG_Test_Code/Player_Jailable_RB.cs",
          "start": 134,
          "end": 168,
          "sha256": "ab7a2edbea72ca1f275eda3d3ab94e67407a475448eba687cec8a42c652880db",
          "text": "    public void EnterJail(int jailId)\n    {\n        // 감옥의 서버 판정을 통과한 호출만 반영한다. 클라이언트가 직접 입감시킬 수 없다.\n        if (!CanChangeJailState() || jailId < 0 || NetworkedIsJailed)\n        {\n            return;\n        }\n\n        CacheReferences();\n        if (!TryFindJailPose(jailId, out Vector3 position, out Quaternion rotation))\n        {\n            return;\n        }\n\n        ApplyEnterJail(jailId, position, rotation);\n    }\n\n    /// <summary>\n    /// 사용: 감옥에서 플레이어를 해제한다.\n    /// 반환: 없음.\n    /// </summary>\n    public void ExitJail()\n    {\n        CacheReferences();\n\n        // 구조·탈옥 성공 판정은 서버의 Jail이 소유한다. 중복 해제도 무시한다.\n        if (!CanChangeJailState() || !NetworkedIsJailed || isExitingJail)\n        {\n            return;\n        }\n\n        isExitingJail = true;\n\n        ApplyExitJail();\n    }",
          "url": "",
          "lastAuthor": "haneul68",
          "description": "권한과 중복 요청을 검사하는 수감·해제 처리"
        },
        {
          "name": "HideAndSeek_Player_RB.Collision.cs",
          "path": "Assets/02.Scripts/KHN/01.Scripts/Hide_Player/HideAndSeek_Player_RB.Collision.cs",
          "start": 241,
          "end": 266,
          "text": "    private bool TryResolveSafeTransitionRootPosition(\n        Vector3 desiredRootPosition,\n        out Vector3 safeRootPosition)\n    {\n        if (movement.TryResolveSafeStandingPositionForPropReveal(\n                desiredRootPosition,\n                propTransitionMaximumRelocationDistance,\n                out safeRootPosition)\n            && IsSafeTransitionRootPosition(safeRootPosition))\n        {\n            return true;\n        }\n\n        if (movement.TryGetLastSafeStandingPositionNear(\n                desiredRootPosition,\n                out Vector3 lastSafeRootPosition)\n            && TryResolveAndValidateSafeTransitionCandidate(\n                lastSafeRootPosition,\n                out safeRootPosition))\n        {\n            return true;\n        }\n\n        safeRootPosition = default;\n        return false;\n    }",
          "description": "사물 해제 시 안전 위치 탐색과 후보 검증",
          "lastAuthor": "haneul68"
        }
      ],
      "transitions": [
        [
          "기절 효과",
          "Stunned 또는 Ragdoll 등 조작 차단 플래그",
          "권한 측 상태 변경 검사",
          "호송·수감 관계의 자동 해제로 해석하지 않음"
        ],
        [
          "호송 → 수감",
          "호송 대상과 감옥 상호작용 검증",
          "감옥 판정과 EnterJail",
          "중복 수감 또는 유효하지 않은 감옥 거부"
        ],
        [
          "수감 → 해제",
          "서버의 감옥 해제 판정",
          "ExitJail과 CanChangeJailState",
          "미수감·해제 중 중복 호출 거부"
        ]
      ],
      "resources": [
        [
          "Fusion Networked 속성",
          "https://doc.photonengine.com/fusion/v2/manual/network-behaviour"
        ]
      ],
      "commit": "e649f2825969ac28314685188079f002ffa36e13",
      "publicRepository": false,
      "repository": "https://github.com/Yongwankim1/CopsCatch",
      "authoredCommit": "a23f7a3ddb5fea026013d594e79e7fcbc2300c7f"
    },
    "gn-banc": {
      "title": "자동 전투에서 성장과 저장으로 이어지는 데이터 흐름",
      "scope": "개인 기획·개발. Android 방치형 RPG의 자동 전투, 성장·보상 UI, 영웅·유물 데이터, Firebase 연동과 오브젝트 풀링을 구현했습니다.",
      "flow": [
        "StageManager가 전투 상태 이벤트 발행",
        "Spawner가 상태에 따라 몬스터 관리",
        "보상을 플레이어 성장 데이터에 반영",
        "DataManager가 진행·보유 데이터 관리",
        "Firebase_Manager가 로그인과 저장·불러오기 수행"
      ],
      "problem": "자동 전투에서 얻은 보상이 성장으로 이어지고, 다시 접속했을 때 진행 상태를 이어갈 수 있도록 전투·성장 데이터와 저장 흐름을 연결했습니다. 오프라인 보상은 접속 전후의 시간 차이를 기준으로 계산합니다.",
      "method": "종료·시작 시각 문자열로 시간 차이를 계산하고, 재화·경험치는 기준값 × 경과 초 ÷ 보상 간격으로 계산합니다. 아이템 추첨은 정수 나눗셈 결과만큼 반복합니다. 저장은 DATA·CHARACTER·ITEM을 별도 비동기 요청으로 기록합니다.",
      "alternatives": "반복해서 사용하는 전투 오브젝트는 PoolManager에서 꺼내고 반환하도록 구성했습니다. 저장은 DATA·CHARACTER·ITEM으로 나눠 각 데이터의 비동기 요청을 처리합니다.",
      "limits": "원본 보상 계산은 기기의 접속·종료 시각을 기준으로 합니다. 보상량 계산과 서버 기준 시간 검증은 별개의 책임이며, 시간 상한을 두는 것만으로 기기 시간 조작을 방지할 수는 없습니다.",
      "code": [
        {
          "name": "UI_OffLine.cs",
          "path": "Assets/Scripts/UI/UI_OffLine.cs",
          "start": 39,
          "end": 58,
          "sha256": "5722e404ee730afc844b09efc69c90c35cb60ab91a6e15aa26c91147ad2db89d",
          "text": "    private void Offline_Money_Count() \n    {\n        offline_Money = (Utiles.Data.stageData.MONEY() * Utiles.Offline_Time_Check() / Reward_Time);\n        money_Text.text = StringMethod.ToCurrencyString(offline_Money);\n    }\n    private void Offline_Exp_Count()\n    {\n        offline_Exp = (Utiles.Data.levelData.EXP() * Utiles.Offline_Time_Check() / Reward_Time);\n        Exp_Text.text = StringMethod.ToCurrencyString(offline_Exp);\n    }\n\n    private void Time_Text_Check() \n    {\n        TimeSpan time = TimeSpan.FromSeconds(Utiles.Offline_Time_Check());\n        time_Text.text = string.Format(\"{0:00}시간 {1:00}분 {2:00}초\", (int)time.Hours, (int)time.Minutes, (int)time.Seconds);\n    }\n\n    private void Offline_Item_Check() \n    {\n        int value = (int)Utiles.Offline_Time_Check()/ Reward_Time;",
          "url": "",
          "lastAuthor": "haneul68",
          "description": "오프라인 경과 시간에 따른 재화·경험치 계산과 시간 표시"
        },
        {
          "name": "PoolManager.cs",
          "path": "Assets/Scripts/Manager/PoolManager.cs",
          "start": 24,
          "end": 43,
          "sha256": "85c780300dd2c60c92c17542bd7f884b5d88ec941517af4277d9d17d8f413400",
          "text": "    public GameObject Get(Action<GameObject> action = null) \n    {\n        GameObject obj = pool.Dequeue(); // 처음 들어온 오브젝트를 내보냄 \n        obj.SetActive(true);\n        if (action != null) \n        { \n            action?.Invoke(obj);\n        }\n        return obj;\n    }\n    public void Return(GameObject obj, Action<GameObject> action = null)\n    { \n        pool.Enqueue(obj);\n        obj.transform.parent = perentTransform;\n        obj.SetActive(false);\n        if (action != null)\n        {\n            action?.Invoke(obj);\n        }\n    }",
          "url": "",
          "lastAuthor": "haneul68",
          "description": "대기 중인 오브젝트 재사용과 사용이 끝난 오브젝트 반환"
        }
      ],
      "resources": [
        [
          "Firebase 비동기 읽기와 오류 처리",
          "https://firebase.google.com/docs/database/unity/retrieve-data"
        ]
      ],
      "commit": "f53e518db7a576b3b05b15882018d9c0a3028745",
      "publicRepository": false,
      "repository": "https://github.com/haneul68/GN_Banc_GIT",
      "authoredCommit": "f53e518db7a576b3b05b15882018d9c0a3028745"
    },
    "shadow-core-defense": {
      "title": "보스 패턴 데이터와 실행 객체의 분리",
      "scope": "개인 기획·개발. 중앙 코어를 지키는 라운드 전투, 보스 패턴, 캐릭터 성장·룬·인벤토리 흐름을 구현했습니다.",
      "flow": [
        "Boss_AI_Controller가 체력 비율로 페이즈 선택",
        "페이즈의 패턴에서 스킬 종류 읽기",
        "Boss_Skill_Factory에서 정의 조회",
        "Skill_Definition.Create_Runtime으로 실행 객체 생성",
        "실행 종료 후 대기하고 다음 패턴 진행"
      ],
      "problem": "보스의 페이즈별 패턴 순서와 스킬 실행 로직을 분리했습니다. 기존 스킬의 수치·순서는 데이터로 조정하고, 새로운 행동은 실행 객체를 추가하는 구조로 구성했습니다.",
      "method": "Boss_AI_Controller가 페이즈·패턴 데이터에 따라 실행 순서를 정하고, Boss_Skill_Factory가 스킬 정의를 찾아 실행 객체를 생성합니다. 보스 사망 시에는 패턴 코루틴을 중단하고 소환한 적과 보스를 풀에 반환하도록 연결했습니다.",
      "alternatives": "Factory에서 스킬 정의를 찾아 실행 객체를 생성하므로 패턴 진행 코드와 개별 스킬 동작을 분리할 수 있습니다. 스킬 종류별 생성 지점은 Factory에 모았습니다.",
      "limits": "기존 행동의 수치·순서 변경은 데이터를 수정하고, 신규 행동 종류를 추가할 때는 런타임·정의·설정 데이터와 Factory 등록을 함께 추가하는 구조입니다.",
      "code": [
        {
          "name": "Boss_AI_Controller.cs",
          "path": "Assets/01.Scripts/Boss/Boss_AI_Controller.cs",
          "start": 109,
          "end": 140,
          "sha256": "0fd76d2dc1f9f1d7267a493a627b40457d4f67d96faf99eb22d1d1467af328c0",
          "text": "    private IEnumerator Pattern_Loop()\n    {\n        Boss_Phase phase = phases[current_Phase_Index];\n\n        while (true)\n        {\n            Boss_Pattern pattern = phase.patterns[current_Pattern_Index];\n\n            Skill_Runtime skill = skill_factory.Create_Boss_Skill(pattern.skill_Data.boss_Skill_Type);\n\n            if (boss_Combat_Ani_Controller) \n            {\n                skill.On_Skill_Execute += boss_Combat_Ani_Controller.Handle_Attack;\n            }\n\n            yield return StartCoroutine(skill.Execute_Coroutine(gameObject));\n\n            if (boss_Combat_Ani_Controller)\n            {\n                skill.On_Skill_Execute -= boss_Combat_Ani_Controller.Handle_Attack;\n            }\n\n            Debug.Log(\"Idle_Start\");\n            yield return new WaitForSeconds(pattern.idle_Time);\n            Debug.Log(\"Idle_End\");\n\n            current_Pattern_Index++;\n\n            if (current_Pattern_Index >= phase.patterns.Length)\n                current_Pattern_Index = 0;\n        }\n    }",
          "url": "https://github.com/haneul68/Shadow_Core_Defense/blob/293329f32e99aa7fbc07ba8a399bef37fe29043e/Assets/01.Scripts/Boss/Boss_AI_Controller.cs#L109-L145",
          "lastAuthor": "haneul68",
          "description": "스킬 실행과 대기 시간을 연결하는 보스 패턴 순환"
        },
        {
          "name": "Boss_Skill_Factory.cs",
          "path": "Assets/01.Scripts/Skill/Boss_Skill/Boss_Skill_Factory.cs",
          "start": 83,
          "end": 94,
          "sha256": "6d0c9d0d3a05ae45b786b62da11984a1b58b211e22f3d7abcf828c159d51280f",
          "text": "    public Skill_Runtime Create_Boss_Skill(Boss_Skill_Type boss_Skill_Type)\n    {\n        if (!boss_Skills_Cache.TryGetValue(boss_Skill_Type, out Skill_Definition definition))\n        {\n            Debug.LogError($\"보스 스킬 캐시에 없음 : {boss_Skill_Type}\");\n            return null;\n        }\n\n        return definition.Create_Runtime();\n    }\n\n}",
          "url": "https://github.com/haneul68/Shadow_Core_Defense/blob/293329f32e99aa7fbc07ba8a399bef37fe29043e/Assets/01.Scripts/Skill/Boss_Skill/Boss_Skill_Factory.cs#L83-L94",
          "lastAuthor": "haneul68",
          "description": "스킬 종류에 맞는 정의를 찾아 실행 객체 생성"
        }
      ],
      "resources": [],
      "commit": "293329f32e99aa7fbc07ba8a399bef37fe29043e",
      "publicRepository": true,
      "repository": "https://github.com/haneul68/Shadow_Core_Defense",
      "authoredCommit": "293329f32e99aa7fbc07ba8a399bef37fe29043e"
    }
  }
};
