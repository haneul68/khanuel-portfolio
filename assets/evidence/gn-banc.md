# 자동 전투 성장 저장과 오프라인 보상 검증

기준 커밋: f53e518db7a576b3b05b15882018d9c0a3028745

담당 범위: 개인 프로젝트. 자동 전투, 성장·보상 UI, 영웅·유물 데이터, Firebase 연동과 풀링을 구현했습니다. Android를 대상으로 개발했으며 출시·광고 수익 검증은 이 문서의 범위에 포함하지 않습니다.

## 검증할 문제
오프라인 시간 계산, 보상 계산, 보상 지급, 저장 성공은 서로 다른 검증 대상입니다. 계산식이 맞는다는 결과를 저장 안정성과 시간 조작 방지까지 확보했다는 결론으로 확대하지 않습니다.

## 코드에서 확인한 구현
종료·시작 시각 문자열로 시간 차이를 계산하고, 재화·경험치는 기준값 × 경과 초 ÷ 보상 간격으로 계산합니다. 아이템 추첨은 정수 나눗셈 결과만큼 반복합니다. 저장은 DATA·CHARACTER·ITEM을 별도 비동기 요청으로 기록합니다.

1. StageManager가 전투 상태 이벤트 발행
2. Spawner가 상태에 따라 몬스터 관리
3. 보상을 플레이어 성장 데이터에 반영
4. DataManager가 진행·보유 데이터 관리
5. Firebase_Manager가 로그인과 저장·불러오기 수행

## 대안과 판단 범위
기기 시각의 신뢰성, 다중 저장 요청의 완료 시점, 실패·취소 처리와 재시도, 중복 지급은 추가 설계·통합 검증이 필요합니다. Save_Data의 완료 검사는 성공·실패·취소를 명확히 구분하는 방향으로 보완할 필요가 있습니다.

## 코드 증빙

### UI_OffLine.cs
Assets/Scripts/UI/UI_OffLine.cs L39–L58
원문 SHA256: 5722e404ee730afc844b09efc69c90c35cb60ab91a6e15aa26c91147ad2db89d
비공개 저장소에서 본인 작성 부분만 발췌. 전체 저장소 공개를 의미하지 않습니다.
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
Assets/Scripts/Manager/PoolManager.cs L24–L46
원문 SHA256: 85c780300dd2c60c92c17542bd7f884b5d88ec941517af4277d9d17d8f413400
비공개 저장소에서 본인 작성 부분만 발췌. 전체 저장소 공개를 의미하지 않습니다.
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

## 실행 검증 현황
| 항목 | 조건 | 상태 |
|---|---|---|
| 풀링 적용 전후 비교 | 동일 기기·빌드·전투 조건, 각 3회 30초 이상 | 미측정 |
| 저장 실패와 재시도 | 실제 또는 에뮬레이터 데이터베이스 통합 검사 | 미실행 |
| 저장·수령 중복 요청 | 재접속·실패·콜백 재호출 포함 | 미실행 |

## 남은 한계
현재 확인한 원본 커밋의 계산 경로에는 시간 상한과 서버 시간 검증이 없습니다. 풀링 성능은 미측정입니다. 별도 AX 단위 검증은 원본 10개 통과·2개 실패, 개발자가 지정한 24시간 상한 제안 14개 통과·2개 실패입니다. 원본 게임에는 미적용이며 기대값과 최종 반영 여부는 검토 전입니다.

## 참고 문서
- Firebase 비동기 읽기와 오류 처리: https://firebase.google.com/docs/database/unity/retrieve-data