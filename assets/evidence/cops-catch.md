# 효과 상태와 호송 수감 관계의 분리

기준 커밋: e649f2825969ac28314685188079f002ffa36e13

담당 범위: 기획·초기 공용 구조, 플레이어 기능, 사물 변신, 감옥 상호작용, 튜토리얼 진행·보상. 감옥 자체와 연동하는 플레이어 측 인터페이스·상호작용 처리를 담당했습니다.

## 검증할 문제
기절 효과가 끝나는 것과 호송·수감 관계가 해제되는 것은 같은 사건이 아닙니다. 효과 상태와 감옥 관계를 동일한 열거형으로 설명하면 실제 코드의 책임 구분이 사라집니다.

## 코드에서 확인한 구현
Player_Status_Controller_RB는 Stunned·Immobilized·Ragdoll 등 비트 플래그를 Networked 속성으로 관리합니다. 수감 여부와 감옥 식별자는 Player_Jailable_RB의 별도 Networked 속성입니다. 감옥 개발자는 IJailable 인터페이스를 호출하고 플레이어 위치·상태 복구는 해당 컴포넌트가 처리합니다.

1. 효과 플래그로 이동·상호작용 허용 판단
2. 잡기 컴포넌트에서 호송 대상 확인
3. 감옥 상호작용에서 역할·대상 검사
4. IJailable.EnterJail로 플레이어 수감 반영
5. 서버 감옥 판정 후 ExitJail로 해제

## 대안과 판단 범위
공용 코드의 연결 지점은 인터페이스와 호출부로 확인합니다. 커밋과 코드 사용처는 제시하지만, 특정 팀원이 언제 어떤 설명을 듣고 사용했는지까지 코드의 호출 관계와 별개이므로 추가 확인이 필요합니다.

## 코드 증빙

### Player_Status_Controller_RB.cs
Assets/02.Scripts/KHN/01.Scripts/Player/RB_Test_Code/Player_Status_Controller_RB.cs L53–L75
원문 SHA256: dee502ee992badf003e6066cb819219849f6cc34cbc887172b59ec7dc82603ea
비공개 저장소에서 본인 작성 부분만 발췌. 전체 저장소 공개를 의미하지 않습니다.
```csharp
    public bool CanMove()
    {
        return HasNoBlockingStatus(StatusFlags.Stunned | StatusFlags.Immobilized | StatusFlags.Ragdoll);
    }

    public bool CanJump()
    {
        return HasNoBlockingStatus(StatusFlags.Stunned | StatusFlags.Immobilized | StatusFlags.Ragdoll);
    }

    public bool CanInteract()
    {
        return HasNoBlockingStatus(StatusFlags.Stunned | StatusFlags.Immobilized | StatusFlags.Ragdoll | StatusFlags.Hanging);
    }

    public bool CanUseItem()
    {
        return HasNoBlockingStatus(StatusFlags.Stunned | StatusFlags.Immobilized | StatusFlags.Ragdoll | StatusFlags.Hanging | StatusFlags.Grabbing);
    }

    public void AddStatus(StatusFlags statusFlags)
    {
        if (!CanChangeStatus() || statusFlags == StatusFlags.None)
```

### Player_Jailable_RB.cs
Assets/02.Scripts/KHN/01.Scripts/Player/RG_Test_Code/Player_Jailable_RB.cs L134–L173
원문 SHA256: ab7a2edbea72ca1f275eda3d3ab94e67407a475448eba687cec8a42c652880db
비공개 저장소에서 본인 작성 부분만 발췌. 전체 저장소 공개를 의미하지 않습니다.
```csharp
    public void EnterJail(int jailId)
    {
        // 감옥의 서버 판정을 통과한 호출만 반영한다. 클라이언트가 직접 입감시킬 수 없다.
        if (!CanChangeJailState() || jailId < 0 || NetworkedIsJailed)
        {
            return;
        }

        CacheReferences();
        if (!TryFindJailPose(jailId, out Vector3 position, out Quaternion rotation))
        {
            return;
        }

        ApplyEnterJail(jailId, position, rotation);
    }

    /// <summary>
    /// 사용: 감옥에서 플레이어를 해제한다.
    /// 반환: 없음.
    /// </summary>
    public void ExitJail()
    {
        CacheReferences();

        // 구조·탈옥 성공 판정은 서버의 Jail이 소유한다. 중복 해제도 무시한다.
        if (!CanChangeJailState() || !NetworkedIsJailed || isExitingJail)
        {
            return;
        }

        isExitingJail = true;

        ApplyExitJail();
    }

    /// <summary>
    /// 사용: 현재 감옥에 있는지 확인한다.
    /// 반환: 감옥 상태이면 true를 반환한다.
    /// </summary>
```

## 상태와 관계 전이
| 구간 | 조건 | 처리 주체 | 거부 또는 유지 조건 |
|---|---|---|---|
| 기절 효과 | Stunned 또는 Ragdoll 등 조작 차단 플래그 | 권한 측 상태 변경 검사 | 호송·수감 관계의 자동 해제로 해석하지 않음 |
| 호송 → 수감 | 호송 대상과 감옥 상호작용 검증 | 감옥 판정과 EnterJail | 중복 수감 또는 유효하지 않은 감옥 거부 |
| 수감 → 해제 | 서버의 감옥 해제 판정 | ExitJail과 CanChangeJailState | 미수감·해제 중 중복 호출 거부 |

## 실행 검증 현황
| 항목 | 조건 | 상태 |
|---|---|---|
| 기절 중 이동과 아이템 사용 | 호스트·클라이언트 상태 및 입력 비교 | 미실행 |
| 동일 대상을 중복 잡기 | 권한·잡기 연결·결과 비교 | 미실행 |
| 구출 조건과 중복 해제 | 구출 진행 및 수감 여부 비교 | 미실행 |
| 변신 충돌 | 크기·경사·좁은 통로 조건 기록 | 미실행 |

## 남은 한계
효과 플래그와 잡기 대상·수감 관계는 서로 다른 상태입니다. 수감 중 이동 허용 여부는 allowMoveWhileJailed 설정의 영향을 받습니다. 호스트·클라이언트 비교와 예외 상황 4종은 아직 미실행입니다.

## 참고 문서
- Fusion Networked 속성: https://doc.photonengine.com/fusion/v2/manual/network-behaviour