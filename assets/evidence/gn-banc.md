# 자동 전투에서 성장과 저장으로 이어지는 데이터 흐름

커밋 f53e518db7a576b3b05b15882018d9c0a3028745

## 담당 범위
개인 기획·개발. Android 방치형 RPG의 자동 전투, 성장·보상 UI, 영웅·유물 데이터, Firebase 연동과 오브젝트 풀링을 구현했습니다.

## 설계 과제
자동 전투에서 얻은 보상이 성장으로 이어지고, 다시 접속했을 때 진행 상태를 이어갈 수 있도록 전투·성장 데이터와 저장 흐름을 연결했습니다. 오프라인 보상은 접속 전후의 시간 차이를 기준으로 계산합니다.

## 구현 방식
종료·시작 시각 문자열로 시간 차이를 계산하고, 재화·경험치는 기준값 × 경과 초 ÷ 보상 간격으로 계산합니다. 아이템 추첨은 정수 나눗셈 결과만큼 반복합니다. 저장은 DATA·CHARACTER·ITEM을 별도 비동기 요청으로 기록합니다.

1. StageManager가 전투 상태 이벤트 발행
2. Spawner가 상태에 따라 몬스터 관리
3. 보상을 플레이어 성장 데이터에 반영
4. DataManager가 진행·보유 데이터 관리
5. Firebase_Manager가 로그인과 저장·불러오기 수행

## 구현 기준
반복해서 사용하는 전투 오브젝트는 PoolManager에서 꺼내고 반환하도록 구성했습니다. 저장은 DATA·CHARACTER·ITEM으로 나눠 각 데이터의 비동기 요청을 처리합니다.

## 구현 코드
### UI_OffLine.cs
오프라인 경과 시간에 따른 재화·경험치 계산과 시간 표시

Assets/Scripts/UI/UI_OffLine.cs L39–L58

```csharp
    private void Offline_Money_Count()
    {
        offline_Money = (Utiles.Data.stageData.MONEY() * Utiles.Offline_Time_Check() / Reward_Time);
        money_Text.text = StringMethod.ToCurrencyString(offline_Money);
    }
    private void Offline_Exp_Count()
    {
        offline_Exp = (Utiles.Data.levelData.EXP() * Utiles.Offline_Time_Check() / Reward_Time);
        Exp_Text.text = StringMethod.ToCurrencyString(offline_Exp);
    }

    private void Time_Text_Check()
    {
        TimeSpan time = TimeSpan.FromSeconds(Utiles.Offline_Time_Check());
        time_Text.text = string.Format("{0:00}시간 {1:00}분 {2:00}초", (int)time.Hours, (int)time.Minutes, (int)time.Seconds);
    }

    private void Offline_Item_Check()
    {
        int value = (int)Utiles.Offline_Time_Check()/ Reward_Time;
```

### PoolManager.cs
대기 중인 오브젝트 재사용과 사용이 끝난 오브젝트 반환

Assets/Scripts/Manager/PoolManager.cs L24–L46

```csharp
    public GameObject Get(Action<GameObject> action = null)
    {
        GameObject obj = pool.Dequeue(); // 처음 들어온 오브젝트를 내보냄
        obj.SetActive(true);
        if (action != null)
        {
            action?.Invoke(obj);
        }
        return obj;
    }
    public void Return(GameObject obj, Action<GameObject> action = null)
    {
        pool.Enqueue(obj);
        obj.transform.parent = perentTransform;
        obj.SetActive(false);
        if (action != null)
        {
            action?.Invoke(obj);
        }
    }
}

public class PoolManager // Pooling_OBJ, Add_Pool, Add_Queue
```

## 구조와 적용 범위
원본 보상 계산은 기기의 접속·종료 시각을 기준으로 합니다. 보상량 계산과 서버 기준 시간 검증은 별개의 책임이며, 시간 상한을 두는 것만으로 기기 시간 조작을 방지할 수는 없습니다.
