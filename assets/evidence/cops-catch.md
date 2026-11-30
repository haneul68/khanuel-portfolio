# 효과 상태와 호송 수감 관계의 분리

커밋 e649f2825969ac28314685188079f002ffa36e13

## 담당 범위
기획·초기 공용 구조, 플레이어 기능, 사물 변신, 감옥 상호작용, 튜토리얼 진행·보상. 감옥 자체와 연동하는 플레이어 측 인터페이스·상호작용 처리를 담당했습니다.

## 설계 과제
기절에서 회복하더라도 호송이나 수감 관계까지 함께 풀려서는 안 됩니다. 조작을 제한하는 효과 상태와 다른 플레이어·감옥에 연결되는 관계를 분리해 관리했습니다.

## 구현 방식
Player_Status_Controller_RB는 Stunned·Immobilized·Ragdoll 등 비트 플래그를 Networked 속성으로 관리합니다. 수감 여부와 감옥 식별자는 Player_Jailable_RB의 별도 Networked 속성입니다. 감옥 개발자는 IJailable 인터페이스를 호출하고 플레이어 위치·상태 복구는 해당 컴포넌트가 처리합니다.

1. 효과 플래그로 이동·상호작용 허용 판단
2. 잡기 컴포넌트에서 호송 대상 확인
3. 감옥 상호작용에서 역할·대상 검사
4. IJailable.EnterJail로 플레이어 수감 반영
5. 서버 감옥 판정 후 ExitJail로 해제

## 구현 기준
감옥과 플레이어의 연결은 IJailable 인터페이스로 구성했습니다. 감옥 측에서 수감·해제를 요청하면 플레이어 컴포넌트가 위치와 수감 상태를 반영하도록 역할을 나눴습니다.

## 구현 코드
### Player_Status_Controller_RB.cs
상태 플래그에 따른 이동·점프·상호작용·아이템 사용 제한

Assets/02.Scripts/KHN/01.Scripts/Player/RB_Test_Code/Player_Status_Controller_RB.cs L53–L75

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
권한과 중복 요청을 검사하는 수감·해제 처리

Assets/02.Scripts/KHN/01.Scripts/Player/RG_Test_Code/Player_Jailable_RB.cs L134–L173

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

## 구조와 적용 범위
Stunned·Immobilized·Ragdoll 효과 플래그로 이동과 상호작용 가능 여부를 판단합니다. 호송 대상과 수감 정보는 별도로 관리하며, 수감 중 이동 허용 여부는 allowMoveWhileJailed 설정으로 제어합니다.
