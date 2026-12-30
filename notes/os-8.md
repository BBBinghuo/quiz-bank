# 死結

## 1. 死結與四個必要條件

**死結（deadlock）**：一群程序在等一個**永遠不會發生**的事件。四個條件要**同時**成立才會發生。

| 條件 | 白話 | 考題關鍵句 |
|---|---|---|
| **互斥（mutual exclusion）** | 資源一次只能一個人用 | 非共享資源 |
| **佔用與等待（hold and wait）** | 手上拿著，又等別的 | 至少佔用一個，同時等待其他 |
| **無搶佔（no preemption）** | 不能硬搶，只能自己放 | 不能被強制取回 |
| **循環等待（circular wait）** | 繞成一圈互相等 | P0 等 P1，…，Pn 等 P0 |

> 💡 口訣：「**互、佔、不搶、繞圈**」。資源優先順序、臨界區都**不是**必要條件。

> 速記：必要條件 | !條件是指, !四個必要, !經典的死結, !classic example of deadlock, 必要條件, necessary condition, 無搶佔, no preemption, hold and wait condition, 循環等待（circular, 指什麼, is one of the four, 永遠不會發生, never occur, 例子, 典型場景, 非共享, 可搶佔資源, 系統行為, 一定會成立

## 2. 資源分配圖

- **圓形**是程序，**方形**是資源，方形裡的點是實例。
- **請求邊**（request edge）：P → R，正在等。
- **分配邊**：R → P，已經拿到。題庫的寫法是 `assign edge`。

| 圖的樣子 | 結論 |
|---|---|
| 沒有循環 | 一定**沒有**死結 |
| 有循環，每種資源**一個**實例 | **一定**死結 |
| 有循環，資源有**多個**實例 | **可能**死結 |

> 動畫：os-rag

> 速記：資源分配圖 | resource-allocation graph, 資源分配圖, request edge, assign edge, 邊代表, 圓, circle, 循環的存在

## 3. 四種處理方法

| 方法 | 時機 | 優點 | 缺點 |
|---|---|---|---|
| **預防** | 發生前，打破條件 | 最簡單 | **資源利用率低**，可能飢餓 |
| **避免** | 發生前，每次檢查 | 不會進入不安全狀態 | 要**預先知道最大需求** |
| **偵測** | 發生後 | 最靈活，不需要預先資訊 | **開銷（overhead）高** |
| **恢復** | 發生後 | 打破死結 | 要選犧牲者，可能飢餓 |

> 💡 口訣：「**防、避、測、復**」。前兩個在發生前，後兩個在發生後。

> 速記：四種方法比較 | !的缺點, !的優點, 處理方法, 處理的, handling, 優點, 缺點, advantage, disadvantage, 最靈活, 最簡單, 基於, 非結構化

## 4. 死結預防：打破一個條件

| 打破 | 做法 |
|---|---|
| 互斥 | 把資源變成可共享。**最難**，很多資源天生不能共享 |
| 佔用與等待 | 開始前**一次要齊**，或要新的之前先**全部放掉（release）** |
| 無搶佔 | 要不到新的，就把手上的**全部放掉** |
| 循環等待 | 資源**編號排序**，照順序要 |

> 速記：死結預防 | 預防, prevention, 打破, broken, 排序, ordering, 一次請求所有, release, 要求程序, request all its resources, prevent

## 5. 死結避免與銀行家演算法

- **安全（safe）狀態**：找得到一個**安全序列**，讓大家輪流完成。
- **不安全（unsafe）狀態**：找不到。不安全**不一定**會死結，但死結一定是不安全。
- 每次要求都先問：「給了之後還安全嗎？」安全才給。

| 演算法 | 適用 |
|---|---|
| **資源分配圖演算法** | 每種資源**一個**實例 |
| **銀行家演算法（banker's algorithm）** | 每種資源**多個**實例 |

### 四個表

| 表 | 意思 |
|---|---|
| Available | 現在可用多少 |
| Max | 每個程序最多會要多少 |
| Allocation | 已經給了多少 |
| **Need** | 還差多少，是 Max 和 Allocation 的**差（difference）** |

### 計算步驟

1. Need = Max − Allocation。
2. Work = Available（Work 就是計算中的 Available）。
3. 從 P0 開始，找 **Need ≤ Work** 的程序（每一種資源都要 ≤）。
4. 找到就 **Work = Work + Allocation**（把它借的全部收回），標記完成。
5. 重複到全部完成就是安全。找不到下一個就是不安全。

有新的要求時，先檢查 Request ≤ Need 和 Request ≤ Available，兩個都過才假裝給它，再做上面的步驟。

> 動畫：os-banker

> ⚠️ 收回的是 **Allocation**，不是 Need。這是最常算錯的地方。

> 速記：避免與銀行家 | avoidance, 避免, banker, 銀行家, safe, 安全, unsafe, 不安全, need, available, 安全序列, 最大資源

## 6. 死結偵測

| 資源實例 | 用什麼 |
|---|---|
| 每種一個 | **等待圖（wait-for graph）**，找循環 |
| 每種多個 | 類似銀行家的演算法，但是比 **Request** |

- 什麼時候跑：定期、要求失敗時、系統負載太高時。

> 動畫：os-detect

> 速記：死結偵測 | !允許系統進入不安全, !wait-for, !等待圖, !典型應用, detection, 偵測, 等待圖, wait-for, wait for graph, overhead, 簡化

## 7. 死結恢復

| 方法 | 做法 |
|---|---|
| **程序終止（process termination）** | 全部終止，或一次終止一個直到解開 |
| **資源搶佔（resource preemption）** | 把資源搶走給別人 |

資源搶佔要處理三件事：

1. **選犧牲者**：看優先權、已經跑多久、用了多少資源、終止的代價。
2. **回滾（rollback）**：退回安全的狀態再重新開始。
3. **避免飢餓（starvation）**：不要每次都選同一個。

> 速記：死結恢復 | !terminate one or more, !來終止一個, !程序終止時, recovery, 恢復, termination, 終止, 回滾, rollback, 犧牲, victim, starvation, 飢餓, 搶佔（, resource preemption, break a deadlock

> 速記：其他 | *

## 8. 照題庫填的題目

這幾題題庫的答案和課本說法不同，考試照題庫填。

| 題目 | 題庫答案 | 課本的說法 |
|---|---|---|
| 從不安全狀態進入死結的過程 | `livelock` | 沒有專有名詞，活鎖是另一件事 |
| 藉由什麼來終止一個或多個程序 | `preemption` | process termination |
| R → P 的邊 | `assign edge` | assignment edge |
| 死結避免的主要優點（單選） | 資源利用率較高 | 不會發生死結 |
