# 입력에서 공격 판정까지 권한 흐름

커밋 887072c1ae230e739c5f4395c99e894916064fa6

## 담당 범위
플레이어 조작, 공통 전투 구조, 어쌔신·브루트 전투 기능과 라운드 진행을 담당했습니다.

## 설계 과제
멀티플레이에서는 입력을 받는 클라이언트와 공격·피해 결과를 결정하는 주체를 나눠야 합니다. 플레이어 입력부터 공격 판정과 HP 반영까지 권한에 따라 처리하도록 구성했습니다.

## 구현 방식
방 생성·참가는 Host/Client로 구분되어 있습니다. 공격 입력과 피해 적용에는 StateAuthority 검사가 있고, 공격 인덱스 등 지속 상태는 Networked 속성, 공격 애니메이션 등 사건 전달은 RPC를 사용합니다. CharacterActionLock은 행동별 잠금 횟수를 관리합니다.

1. NetworkInputData로 입력 전달
2. NetworkThirdPersonController.GetInput에서 입력 읽기
3. StateAuthority에서 CharacterCombat.AttackInput 호출
4. 공격 데이터와 피격 대상을 검사
5. PlayerCharacter.TakeDamage에서 HP 변경

## 구현 기준
공격 인덱스와 HP처럼 유지해야 하는 값은 Networked 속성으로 복제하고, 공격 애니메이션처럼 발생 시 전달할 연출은 RPC로 구분했습니다. CharacterActionLock은 행동별 잠금 횟수를 관리해 현재 행동에 따른 입력 제한을 처리합니다.

## 구현 코드
### NetworkThirdPersonController.cs
플레이어 상태에 따른 공격 입력 제한과 StateAuthority의 공격 처리

Assets/02.Scripts/Character/NetworkThirdPersonController.cs L628–L659
[코드 원문](https://github.com/Yongwankim1/Chaos-Arena/blob/887072c1ae230e739c5f4395c99e894916064fa6/Assets/02.Scripts/Character/NetworkThirdPersonController.cs#L628-L659)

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
같은 팀 공격 제외, 피해 감소율 적용, HP 갱신과 사망 처리

Assets/02.Scripts/Character/PlayerCharacter.cs L239–L280
[코드 원문](https://github.com/Yongwankim1/Chaos-Arena/blob/887072c1ae230e739c5f4395c99e894916064fa6/Assets/02.Scripts/Character/PlayerCharacter.cs#L239-L280)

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

## 구조와 적용 범위
플레이어의 사망·궁극기 사용·대쉬 상태에 따라 공격 입력을 제한하고, 피해 처리에서는 같은 팀의 공격을 제외한 뒤 피해 감소율과 HP를 반영합니다.
