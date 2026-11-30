# 입력에서 공격 판정까지 권한 흐름

기준 커밋: 887072c1ae230e739c5f4395c99e894916064fa6

담당 범위: 플레이어 조작·공통 전투 구조·어쌔신과 브루트 전투·라운드 진행. 마법사 고유 스킬은 담당 범위에서 제외합니다.

## 검증할 문제
멀티플레이 전투에서는 입력을 전달한 플레이어와 게임 상태를 결정하는 주체를 구분해야 합니다. 커밋된 입력·공격·피해 처리 경로를 기준으로 책임을 구분했습니다. 지연 환경의 실측 결과는 아직 없습니다.

## 코드에서 확인한 구현
방 생성·참가는 Host/Client로 구분되어 있습니다. 공격 입력과 피해 적용에는 StateAuthority 검사가 있고, 공격 인덱스 등 지속 상태는 Networked 속성, 공격 애니메이션 등 사건 전달은 RPC를 사용합니다. CharacterActionLock은 행동별 잠금 횟수를 관리합니다.

1. NetworkInputData로 입력 전달
2. NetworkThirdPersonController.GetInput에서 입력 읽기
3. StateAuthority에서 CharacterCombat.AttackInput 호출
4. 공격 데이터와 피격 대상을 검사
5. PlayerCharacter.TakeDamage에서 HP 변경

## 대안과 판단 범위
RPC는 이미 발생한 사건의 전달에, Networked 속성은 현재 상태의 복제에 사용됩니다. 늦게 접속한 플레이어의 복원과 권한 없는 요청 검증은 별도 확인 대상입니다. 입력 전달, 지속 상태 복제, 일회성 연출을 각각 분리했으며, 지연 환경에서도 의도대로 동작하는지는 별도 실행 검증이 필요합니다.

## 코드 증빙

### NetworkThirdPersonController.cs
Assets/02.Scripts/Character/NetworkThirdPersonController.cs L628–L659
원문 SHA256: 5d6fdb0db6954e77131846a17d3bd76ba1037b02f6512e4920234c04ee9a2cc3
공개 코드: https://github.com/Yongwankim1/Chaos-Arena/blob/887072c1ae230e739c5f4395c99e894916064fa6/Assets/02.Scripts/Character/NetworkThirdPersonController.cs#L628-L659
```csharp
    private void Attack(NetworkInputData input)
    {
        if (_playerCharacter != null &&
            _playerCharacter.IsDead)
        {
            return;
        }
        if (_playerCharacter != null && _playerCharacter.IsUsingUltimate)
        {
            return;
        }


        if (!input.Attack)
            return;

        if (_playerCharacter.IsDashing)
            return;

        if (HasStateAuthority)
        {
            _combat?.AttackInput();
        }
    }

    private void PlayAttackAnimation()
    {
        _animator.SetTrigger(_animIDAttack);
    }

    [Rpc(RpcSources.StateAuthority, RpcTargets.All)]
    private void RPC_PlayAttackAnimation()
```

### PlayerCharacter.cs
Assets/02.Scripts/Character/PlayerCharacter.cs L239–L280
원문 SHA256: 951864d2ddf9abf152973994f25b0809a24e99475f0177539d3cb49b45e40537
공개 코드: https://github.com/Yongwankim1/Chaos-Arena/blob/887072c1ae230e739c5f4395c99e894916064fa6/Assets/02.Scripts/Character/PlayerCharacter.cs#L239-L280
```csharp
    public void TakeDamage(int damage, IAttacker attacker)
    {
        if (!HasStateAuthority)
            return;

        PlayerCharacter attackerPlayer = attacker?.GetAttacker()?.GetComponent<PlayerCharacter>();

        if (attackerPlayer != null)
        {
            if (attackerPlayer.Team == Team)
            {
                return;
            }
        }

        _stealth?.ExitStealth();

        DelayManaRegen();

        _lastAttacker = attacker;

        float finalDamage = damage;

        if (DamageReductionPercent > 0f)
        {
            finalDamage *= (1f - DamageReductionPercent * 0.01f);
        }

        CurrentHP = Mathf.Max(0,CurrentHP - Mathf.RoundToInt(finalDamage));

        RPC_PlayDamageVignette();

        NotifyEnemyHUD(attacker);

        if (CurrentHP <= 0)
        {
            Die();
        }
    }

    private void NotifyEnemyHUD(IAttacker attacker)
    {
```

## 실행 검증 현황
| 항목 | 조건 | 상태 |
|---|---|---|
| 동시 공격 | 0 / 100 / 200ms × 각 3회 | 미실행 |
| 공격과 대쉬 동시 입력 | 0 / 100 / 200ms × 각 3회 | 미실행 |
| 라운드 재시작 | 0 / 100 / 200ms × 각 3회 | 미실행 |

## 남은 한계
CharacterCombat·CharacterActionLock·대쉬 파일에는 팀원의 후속 변경이 포함됩니다. 공통 전투 구조의 담당 범위와 팀의 후속 수정 범위를 구분합니다. 2개 클라이언트의 0/100/200ms 조건 검증은 아직 미실행입니다.

## 참고 문서
- Fusion 권한과 NetworkObject: https://doc.photonengine.com/fusion/v2/manual/network-object
- RPC와 상태 복제: https://doc.photonengine.com/fusion/v2/tutorials/host-mode-basics/6-remote-procedure-calls