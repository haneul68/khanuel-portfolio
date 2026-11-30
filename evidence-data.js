const PORTFOLIO_EVIDENCE = {
  "checkedAt": "2026-11-30",
  "basis": "커밋 기준 정적 분석. 실행한 검증은 별도 명시.",
  "projects": {
    "chaos-arena": {
      "title": "입력에서 공격 판정까지 권한 흐름",
      "scope": "플레이어 조작·공통 전투 구조·어쌔신과 브루트 전투·라운드 진행. 마법사 고유 스킬은 담당 범위에서 제외합니다.",
      "flow": [
        "NetworkInputData로 입력 전달",
        "NetworkThirdPersonController.GetInput에서 입력 읽기",
        "StateAuthority에서 CharacterCombat.AttackInput 호출",
        "공격 데이터와 피격 대상을 검사",
        "PlayerCharacter.TakeDamage에서 HP 변경"
      ],
      "problem": "멀티플레이 전투에서는 입력을 전달한 플레이어와 게임 상태를 결정하는 주체를 구분해야 합니다. 커밋된 입력·공격·피해 처리 경로를 기준으로 책임을 구분했습니다. 지연 환경의 실측 결과는 아직 없습니다.",
      "method": "방 생성·참가는 Host/Client로 구분되어 있습니다. 공격 입력과 피해 적용에는 StateAuthority 검사가 있고, 공격 인덱스 등 지속 상태는 Networked 속성, 공격 애니메이션 등 사건 전달은 RPC를 사용합니다. CharacterActionLock은 행동별 잠금 횟수를 관리합니다.",
      "alternatives": "RPC는 이미 발생한 사건의 전달에, Networked 속성은 현재 상태의 복제에 사용됩니다. 늦게 접속한 플레이어의 복원과 권한 없는 요청 검증은 별도 확인 대상입니다. 입력 전달, 지속 상태 복제, 일회성 연출을 각각 분리했으며, 지연 환경에서도 의도대로 동작하는지는 별도 실행 검증이 필요합니다.",
      "limits": "CharacterCombat·CharacterActionLock·대쉬 파일에는 팀원의 후속 변경이 포함됩니다. 공통 전투 구조의 담당 범위와 팀의 후속 수정 범위를 구분합니다. 2개 클라이언트의 0/100/200ms 조건 검증은 아직 미실행입니다.",
      "code": [
        {
          "name": "NetworkThirdPersonController.cs",
          "path": "Assets/02.Scripts/Character/NetworkThirdPersonController.cs",
          "start": 628,
          "end": 659,
          "sha256": "5d6fdb0db6954e77131846a17d3bd76ba1037b02f6512e4920234c04ee9a2cc3",
          "text": "    private void Attack(NetworkInputData input)\n    {\n        if (_playerCharacter != null &&\n            _playerCharacter.IsDead)\n        {\n            return;\n        }\n        if (_playerCharacter != null && _playerCharacter.IsUsingUltimate)\n        {\n            return;\n        }\n\n\n        if (!input.Attack)\n            return;\n\n        if (_playerCharacter.IsDashing)\n            return;\n\n        if (HasStateAuthority)\n        {\n            _combat?.AttackInput();\n        }\n    }\n\n    private void PlayAttackAnimation()\n    {\n        _animator.SetTrigger(_animIDAttack);\n    }\n\n    [Rpc(RpcSources.StateAuthority, RpcTargets.All)]\n    private void RPC_PlayAttackAnimation()",
          "url": "https://github.com/Yongwankim1/Chaos-Arena/blob/887072c1ae230e739c5f4395c99e894916064fa6/Assets/02.Scripts/Character/NetworkThirdPersonController.cs#L628-L659",
          "lastAuthor": "haneul68"
        },
        {
          "name": "PlayerCharacter.cs",
          "path": "Assets/02.Scripts/Character/PlayerCharacter.cs",
          "start": 239,
          "end": 280,
          "sha256": "951864d2ddf9abf152973994f25b0809a24e99475f0177539d3cb49b45e40537",
          "text": "    public void TakeDamage(int damage, IAttacker attacker)\n    {\n        if (!HasStateAuthority)\n            return;\n\n        PlayerCharacter attackerPlayer = attacker?.GetAttacker()?.GetComponent<PlayerCharacter>();\n\n        if (attackerPlayer != null)\n        {\n            if (attackerPlayer.Team == Team)\n            {\n                return;\n            }\n        }\n\n        _stealth?.ExitStealth();\n\n        DelayManaRegen();\n\n        _lastAttacker = attacker;\n\n        float finalDamage = damage;\n\n        if (DamageReductionPercent > 0f)\n        {\n            finalDamage *= (1f - DamageReductionPercent * 0.01f);\n        }\n\n        CurrentHP = Mathf.Max(0,CurrentHP - Mathf.RoundToInt(finalDamage));\n\n        RPC_PlayDamageVignette();\n\n        NotifyEnemyHUD(attacker);\n\n        if (CurrentHP <= 0)\n        {\n            Die();\n        }\n    }\n\n    private void NotifyEnemyHUD(IAttacker attacker)\n    {",
          "url": "https://github.com/Yongwankim1/Chaos-Arena/blob/887072c1ae230e739c5f4395c99e894916064fa6/Assets/02.Scripts/Character/PlayerCharacter.cs#L239-L280",
          "lastAuthor": "haneul68"
        }
      ],
      "tests": [
        [
          "동시 공격",
          "0 / 100 / 200ms × 각 3회",
          "미실행"
        ],
        [
          "공격과 대쉬 동시 입력",
          "0 / 100 / 200ms × 각 3회",
          "미실행"
        ],
        [
          "라운드 재시작",
          "0 / 100 / 200ms × 각 3회",
          "미실행"
        ]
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
      "problem": "기절 효과가 끝나는 것과 호송·수감 관계가 해제되는 것은 같은 사건이 아닙니다. 효과 상태와 감옥 관계를 동일한 열거형으로 설명하면 실제 코드의 책임 구분이 사라집니다.",
      "method": "Player_Status_Controller_RB는 Stunned·Immobilized·Ragdoll 등 비트 플래그를 Networked 속성으로 관리합니다. 수감 여부와 감옥 식별자는 Player_Jailable_RB의 별도 Networked 속성입니다. 감옥 개발자는 IJailable 인터페이스를 호출하고 플레이어 위치·상태 복구는 해당 컴포넌트가 처리합니다.",
      "alternatives": "공용 코드의 연결 지점은 인터페이스와 호출부로 확인합니다. 커밋과 코드 사용처는 제시하지만, 특정 팀원이 언제 어떤 설명을 듣고 사용했는지까지 코드의 호출 관계와 별개이므로 추가 확인이 필요합니다.",
      "limits": "효과 플래그와 잡기 대상·수감 관계는 서로 다른 상태입니다. 수감 중 이동 허용 여부는 allowMoveWhileJailed 설정의 영향을 받습니다. 호스트·클라이언트 비교와 예외 상황 4종은 아직 미실행입니다.",
      "code": [
        {
          "name": "Player_Status_Controller_RB.cs",
          "path": "Assets/02.Scripts/KHN/01.Scripts/Player/RB_Test_Code/Player_Status_Controller_RB.cs",
          "start": 53,
          "end": 75,
          "sha256": "dee502ee992badf003e6066cb819219849f6cc34cbc887172b59ec7dc82603ea",
          "text": "    public bool CanMove()\n    {\n        return HasNoBlockingStatus(StatusFlags.Stunned | StatusFlags.Immobilized | StatusFlags.Ragdoll);\n    }\n\n    public bool CanJump()\n    {\n        return HasNoBlockingStatus(StatusFlags.Stunned | StatusFlags.Immobilized | StatusFlags.Ragdoll);\n    }\n\n    public bool CanInteract()\n    {\n        return HasNoBlockingStatus(StatusFlags.Stunned | StatusFlags.Immobilized | StatusFlags.Ragdoll | StatusFlags.Hanging);\n    }\n\n    public bool CanUseItem()\n    {\n        return HasNoBlockingStatus(StatusFlags.Stunned | StatusFlags.Immobilized | StatusFlags.Ragdoll | StatusFlags.Hanging | StatusFlags.Grabbing);\n    }\n\n    public void AddStatus(StatusFlags statusFlags)\n    {\n        if (!CanChangeStatus() || statusFlags == StatusFlags.None)",
          "url": "",
          "lastAuthor": "haneul68"
        },
        {
          "name": "Player_Jailable_RB.cs",
          "path": "Assets/02.Scripts/KHN/01.Scripts/Player/RG_Test_Code/Player_Jailable_RB.cs",
          "start": 134,
          "end": 173,
          "sha256": "ab7a2edbea72ca1f275eda3d3ab94e67407a475448eba687cec8a42c652880db",
          "text": "    public void EnterJail(int jailId)\n    {\n        // 감옥의 서버 판정을 통과한 호출만 반영한다. 클라이언트가 직접 입감시킬 수 없다.\n        if (!CanChangeJailState() || jailId < 0 || NetworkedIsJailed)\n        {\n            return;\n        }\n\n        CacheReferences();\n        if (!TryFindJailPose(jailId, out Vector3 position, out Quaternion rotation))\n        {\n            return;\n        }\n\n        ApplyEnterJail(jailId, position, rotation);\n    }\n\n    /// <summary>\n    /// 사용: 감옥에서 플레이어를 해제한다.\n    /// 반환: 없음.\n    /// </summary>\n    public void ExitJail()\n    {\n        CacheReferences();\n\n        // 구조·탈옥 성공 판정은 서버의 Jail이 소유한다. 중복 해제도 무시한다.\n        if (!CanChangeJailState() || !NetworkedIsJailed || isExitingJail)\n        {\n            return;\n        }\n\n        isExitingJail = true;\n\n        ApplyExitJail();\n    }\n\n    /// <summary>\n    /// 사용: 현재 감옥에 있는지 확인한다.\n    /// 반환: 감옥 상태이면 true를 반환한다.\n    /// </summary>",
          "url": "",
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
      "tests": [
        [
          "기절 중 이동과 아이템 사용",
          "호스트·클라이언트 상태 및 입력 비교",
          "미실행"
        ],
        [
          "동일 대상을 중복 잡기",
          "권한·잡기 연결·결과 비교",
          "미실행"
        ],
        [
          "구출 조건과 중복 해제",
          "구출 진행 및 수감 여부 비교",
          "미실행"
        ],
        [
          "변신 충돌",
          "크기·경사·좁은 통로 조건 기록",
          "미실행"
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
      "title": "자동 전투 성장 저장과 오프라인 보상 검증",
      "scope": "개인 프로젝트. 자동 전투, 성장·보상 UI, 영웅·유물 데이터, Firebase 연동과 풀링을 구현했습니다. Android를 대상으로 개발했으며 출시·광고 수익 검증은 이 문서의 범위에 포함하지 않습니다.",
      "flow": [
        "StageManager가 전투 상태 이벤트 발행",
        "Spawner가 상태에 따라 몬스터 관리",
        "보상을 플레이어 성장 데이터에 반영",
        "DataManager가 진행·보유 데이터 관리",
        "Firebase_Manager가 로그인과 저장·불러오기 수행"
      ],
      "problem": "오프라인 시간 계산, 보상 계산, 보상 지급, 저장 성공은 서로 다른 검증 대상입니다. 계산식이 맞는다는 결과를 저장 안정성과 시간 조작 방지까지 확보했다는 결론으로 확대하지 않습니다.",
      "method": "종료·시작 시각 문자열로 시간 차이를 계산하고, 재화·경험치는 기준값 × 경과 초 ÷ 보상 간격으로 계산합니다. 아이템 추첨은 정수 나눗셈 결과만큼 반복합니다. 저장은 DATA·CHARACTER·ITEM을 별도 비동기 요청으로 기록합니다.",
      "alternatives": "기기 시각의 신뢰성, 다중 저장 요청의 완료 시점, 실패·취소 처리와 재시도, 중복 지급은 추가 설계·통합 검증이 필요합니다. Save_Data의 완료 검사는 성공·실패·취소를 명확히 구분하는 방향으로 보완할 필요가 있습니다.",
      "limits": "현재 확인한 원본 커밋의 계산 경로에는 시간 상한과 서버 시간 검증이 없습니다. 풀링 성능은 미측정입니다. 별도 AX 단위 검증은 원본 10개 통과·2개 실패, 개발자가 지정한 24시간 상한 제안 14개 통과·2개 실패입니다. 원본 게임에는 미적용이며 기대값과 최종 반영 여부는 검토 전입니다.",
      "code": [
        {
          "name": "UI_OffLine.cs",
          "path": "Assets/Scripts/UI/UI_OffLine.cs",
          "start": 39,
          "end": 58,
          "sha256": "5722e404ee730afc844b09efc69c90c35cb60ab91a6e15aa26c91147ad2db89d",
          "text": "    private void Offline_Money_Count() \n    {\n        offline_Money = (Utiles.Data.stageData.MONEY() * Utiles.Offline_Time_Check() / Reward_Time);\n        money_Text.text = StringMethod.ToCurrencyString(offline_Money);\n    }\n    private void Offline_Exp_Count()\n    {\n        offline_Exp = (Utiles.Data.levelData.EXP() * Utiles.Offline_Time_Check() / Reward_Time);\n        Exp_Text.text = StringMethod.ToCurrencyString(offline_Exp);\n    }\n\n    private void Time_Text_Check() \n    {\n        TimeSpan time = TimeSpan.FromSeconds(Utiles.Offline_Time_Check());\n        time_Text.text = string.Format(\"{0:00}시간 {1:00}분 {2:00}초\", (int)time.Hours, (int)time.Minutes, (int)time.Seconds);\n    }\n\n    private void Offline_Item_Check() \n    {\n        int value = (int)Utiles.Offline_Time_Check()/ Reward_Time;",
          "url": "",
          "lastAuthor": "haneul68"
        },
        {
          "name": "PoolManager.cs",
          "path": "Assets/Scripts/Manager/PoolManager.cs",
          "start": 24,
          "end": 46,
          "sha256": "85c780300dd2c60c92c17542bd7f884b5d88ec941517af4277d9d17d8f413400",
          "text": "    public GameObject Get(Action<GameObject> action = null) \n    {\n        GameObject obj = pool.Dequeue(); // 처음 들어온 오브젝트를 내보냄 \n        obj.SetActive(true);\n        if (action != null) \n        { \n            action?.Invoke(obj);\n        }\n        return obj;\n    }\n    public void Return(GameObject obj, Action<GameObject> action = null)\n    { \n        pool.Enqueue(obj);\n        obj.transform.parent = perentTransform;\n        obj.SetActive(false);\n        if (action != null)\n        {\n            action?.Invoke(obj);\n        }\n    }\n}\n\npublic class PoolManager // Pooling_OBJ, Add_Pool, Add_Queue",
          "url": "",
          "lastAuthor": "haneul68"
        }
      ],
      "tests": [
        [
          "풀링 적용 전후 비교",
          "동일 기기·빌드·전투 조건, 각 3회 30초 이상",
          "미측정"
        ],
        [
          "저장 실패와 재시도",
          "실제 또는 에뮬레이터 데이터베이스 통합 검사",
          "미실행"
        ],
        [
          "저장·수령 중복 요청",
          "재접속·실패·콜백 재호출 포함",
          "미실행"
        ]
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
      "scope": "개인 기획·개발. 라운드 전투, 보스 패턴, 성장·룬·인벤토리 흐름을 구현했습니다. 최고 점수 저장과 순위 비교 기능은 포함되어 있지 않습니다.",
      "flow": [
        "Boss_AI_Controller가 체력 비율로 페이즈 선택",
        "페이즈의 패턴에서 스킬 종류 읽기",
        "Boss_Skill_Factory에서 정의 조회",
        "Skill_Definition.Create_Runtime으로 실행 객체 생성",
        "실행 종료 후 대기하고 다음 패턴 진행"
      ],
      "problem": "패턴의 수치나 순서를 바꾸는 일과 새로운 행동 종류를 추가하는 일의 수정 범위는 다릅니다. 기존 행동의 수치·순서 변경과 신규 행동의 코드 추가는 수정 범위가 다릅니다.",
      "method": "페이즈·패턴 데이터는 순서와 스킬 종류를 정하고 Factory는 정의 캐시를 관리합니다. 기존 행동을 재배치할 때와 신규 행동을 만들 때를 나눠 설명합니다. 사망 시 패턴 코루틴 중단, 소환 적 반환, 지연 풀 반환 경로를 확인했습니다.",
      "alternatives": "신규 행동 종류는 런타임·정의·설정 데이터 구현과 Factory 등록이 필요합니다. 현재 중앙 등록 방식과 자동 등록 방식의 장단점은 비교할 수 있지만, 변경 파일 수와 실제 작업 시간은 패턴 추가 실험 뒤에만 기재합니다.",
      "limits": "패턴 추가 실험과 페이즈 전환·사망·인벤토리 가득 참 테스트는 아직 미실행입니다. 구조 설명과 런타임 검증 결과를 구분합니다.",
      "code": [
        {
          "name": "Boss_AI_Controller.cs",
          "path": "Assets/01.Scripts/Boss/Boss_AI_Controller.cs",
          "start": 109,
          "end": 145,
          "sha256": "0fd76d2dc1f9f1d7267a493a627b40457d4f67d96faf99eb22d1d1467af328c0",
          "text": "    private IEnumerator Pattern_Loop()\n    {\n        Boss_Phase phase = phases[current_Phase_Index];\n\n        while (true)\n        {\n            Boss_Pattern pattern = phase.patterns[current_Pattern_Index];\n\n            Skill_Runtime skill = skill_factory.Create_Boss_Skill(pattern.skill_Data.boss_Skill_Type);\n\n            if (boss_Combat_Ani_Controller) \n            {\n                skill.On_Skill_Execute += boss_Combat_Ani_Controller.Handle_Attack;\n            }\n\n            yield return StartCoroutine(skill.Execute_Coroutine(gameObject));\n\n            if (boss_Combat_Ani_Controller)\n            {\n                skill.On_Skill_Execute -= boss_Combat_Ani_Controller.Handle_Attack;\n            }\n\n            Debug.Log(\"Idle_Start\");\n            yield return new WaitForSeconds(pattern.idle_Time);\n            Debug.Log(\"Idle_End\");\n\n            current_Pattern_Index++;\n\n            if (current_Pattern_Index >= phase.patterns.Length)\n                current_Pattern_Index = 0;\n        }\n    }\n\n    private void OnDeath()\n    {\n        if (health_manager == null) return;\n        Debug.Log(\"[Boss] : OnDeath\");",
          "url": "https://github.com/haneul68/Shadow_Core_Defense/blob/293329f32e99aa7fbc07ba8a399bef37fe29043e/Assets/01.Scripts/Boss/Boss_AI_Controller.cs#L109-L145",
          "lastAuthor": "haneul68"
        },
        {
          "name": "Boss_Skill_Factory.cs",
          "path": "Assets/01.Scripts/Skill/Boss_Skill/Boss_Skill_Factory.cs",
          "start": 83,
          "end": 94,
          "sha256": "6d0c9d0d3a05ae45b786b62da11984a1b58b211e22f3d7abcf828c159d51280f",
          "text": "    public Skill_Runtime Create_Boss_Skill(Boss_Skill_Type boss_Skill_Type)\n    {\n        if (!boss_Skills_Cache.TryGetValue(boss_Skill_Type, out Skill_Definition definition))\n        {\n            Debug.LogError($\"보스 스킬 캐시에 없음 : {boss_Skill_Type}\");\n            return null;\n        }\n\n        return definition.Create_Runtime();\n    }\n\n}",
          "url": "https://github.com/haneul68/Shadow_Core_Defense/blob/293329f32e99aa7fbc07ba8a399bef37fe29043e/Assets/01.Scripts/Skill/Boss_Skill/Boss_Skill_Factory.cs#L83-L94",
          "lastAuthor": "haneul68"
        }
      ],
      "tests": [
        [
          "보스 패턴 1개 추가",
          "데이터·Factory·기존 코드 변경 파일 수 및 시간",
          "미실행"
        ],
        [
          "페이즈 전환",
          "경계 체력과 이전 코루틴 처리 확인",
          "미실행"
        ],
        [
          "보스 사망과 풀 반환",
          "패턴 중단·소환 적·반환 상태 확인",
          "미실행"
        ],
        [
          "인벤토리 가득 참",
          "아이템 추가 실패와 UI 표시 확인",
          "미실행"
        ]
      ],
      "resources": [],
      "commit": "293329f32e99aa7fbc07ba8a399bef37fe29043e",
      "publicRepository": true,
      "repository": "https://github.com/haneul68/Shadow_Core_Defense",
      "authoredCommit": "293329f32e99aa7fbc07ba8a399bef37fe29043e"
    }
  }
};
