# 同步

## 1. 競爭條件與臨界區

- **競爭條件（race condition）**：很多程序同時存取共享資料，結果看誰先誰後，資料可能不一致。只要大家都只讀，就不會發生。
- **臨界區（critical section）**：程式中**改變共享變數**的那一段（section）程式碼。
- 程序執行就是 CPU 執行和**輸入輸出（io）等待**輪流出現。

> 動畫：os-race

### 解決方案的三個要求

| 要求 | 白話 | 考題關鍵句 |
|---|---|---|
| **互斥** | 一次只有一個人在裡面 | 沒有其他程序可以在臨界區執行 |
| **進度（progress）** | 裡面沒人，就要讓想進去的人進去 | 選擇下一個不能**無限期推遲** |
| **有限等待（bounded waiting）** | 排隊的人被插隊的**次數有上限** | 次數必須有界限 |

> 💡 口訣：**「互、進、限」**。看到「無限期推遲」選進度，看到「次數、界限」選有限等待。

- **搶佔式核心**：在核心模式也可能被打斷，所以有臨界區問題。
- **非搶佔式核心**：會執行到**離開核心模式（exits kernel mode）**或**阻塞（blocks）**為止，所以幾乎沒有臨界區問題。
- 單處理器可以**禁用中斷**來保護臨界區。

> 速記：競爭條件與臨界區 | !critical section, !正在其, race condition, 競爭條件, 競爭情況, critical-section, 臨界區, 進度, progress, bounded waiting, 界限, 搶佔式核心, preemptive kernel, 週期, cycle of cpu, 互斥, mutual exclusion

## 2. Peterson 解法

- **軟體（software）**解法，只適用**兩個程序**。
- 兩個共享變數：`int turn;` 和 `boolean flag[2];`

| 變數 | 意思 |
|---|---|
| **turn** | 輪到誰進去 |
| **flag[i]** | 程序 i **準備好**了，想進去 |

> 動畫：os-peterson

> 💡 口訣：「**flag 舉手，turn 讓位**」。互斥、進度、有限等待三個都滿足。

> 速記：Peterson | !peterson, !software solutions, turn, flag

## 3. 硬體指令與互斥鎖

| 指令 | 做什麼 | 回傳 |
|---|---|---|
| **test_and_set()** | 測試並把值**設成 true（1）** | 原本的值 |
| **compare_and_swap()** | 等於**預期值（expected value）**才換成新值 | 原本的值 |

- 兩個指令都是**原子（atomic）**的，中間不會被打斷。
- **互斥鎖**：先**取得（acquire）**，用完**釋放（release）**，兩個動作都要是原子的。
- 拿不到鎖就一直檢查，叫**忙碌等待（busy waiting）**，所以互斥鎖又叫**自旋鎖**。

> 💡 口訣：TAS「一定設成 1」，CAS「一樣才換」，兩個都「回傳舊值」。

> 速記：硬體指令與互斥鎖 | !wait(mutex) 且, !calls wait(mutex), !test_and_set, !compare_and_swap, !acquire, mutex lock, 互斥鎖, acquire, release, 自旋鎖, spinlock, 忙碌等待, busy waiting, hardware, 硬體, 原子, *swap, 鎖定技術, locking

## 4. 信號量

- 一個整數變數，只能用兩個原子操作：
  - **wait(S)**：`while (S <= 0) ; S--;`，拿一個，沒有就等。
  - **signal(S)**：`S++;`，還一個。
- 比互斥鎖更**精緻（sophisticated）**，能解決各種同步問題。

| 種類 | 值的範圍 |
|---|---|
| **二元** | 只有 0 和 1，和互斥鎖一樣 |
| **計數（counting）** | 沒有限制的整數 |

### 不用忙碌等待的做法

- 每個信號量有一個**等待（waiting）佇列**。
- **block()**：把自己放進等待佇列。**wakeup()**：移到**就緒佇列**。
- 這種做法的值**可以小於 0**，負多少就代表有幾個在等。

> 速記：信號量 | semaphore, 信號量, 信號, wait(s), signal(s), block(), wakeup, counting, sophisticated, 等待佇列, 二元

## 5. 有界緩衝區

| 信號量 | 初始值 | 意思 |
|---|---|---|
| **mutex** | **1** | 一次一個人動緩衝區 |
| **empty** | **n** | 剩幾個空位 |
| **full** | **0** | 有幾個東西可拿 |

| | 生產者（producer） | 消費者（consumer） |
|---|---|---|
| 先等 | wait(**empty**) | wait(**full**) |
| 再鎖 | wait(mutex) | wait(mutex) |
| 做事 | 放入項目 | 拿走項目 |
| 解鎖 | signal(mutex) | signal(mutex) |
| 最後通知 | signal(**full**) | signal(**empty**) |

> 💡 口訣：「**生產者等空位、報有貨；消費者等有貨、報空位**」。一定先等數量，再鎖 mutex，順序反過來會死結。

> 動畫：os-buffer

> 速記：有界緩衝區 | !bounded-buffer, !有界緩衝區, !signal(mutex), 界限緩衝區, wait(empty), signal(full), wait(full), signal(empty), signal(mutex), producer, 生產者, 消費者, consumer, 緩衝區

## 6. 讀者與寫者

- **多個（multiple）讀者**可以一起讀，**一個（single）寫者**寫的時候別人都不能進來。
- 三個共享資料：`rw_mutex` = 1、`mutex` = 1、`read_count` = 0。
- **read_count** 記錄現在有幾個讀者（readers）。第一個讀者鎖 rw_mutex，最後一個讀者解開。

> 速記：讀者與寫者 | !readers-writers, !reader-writer, !讀者-寫者, reader, writer, 讀者, 寫者, read_count, rw_mutex

## 7. 哲學家進餐

- 5 個人輪流**思考（thinking）**和**吃飯（eating）**，要拿到**兩根**筷子（chopsticks）才能吃。
- 共享資料是一碗**飯（bowl of rice）**。
- 拿筷子：`wait(chopstick[i]);` 和 `wait(chopstick[(i + 1) % 5]);`

| 解法 | 結果 |
|---|---|
| 單純用信號量 | 可能**死結（deadlock）** |
| 監視器，呼叫 pickup(i) 和 putdown(i) | 不會死結，但可能**飢餓（starvation）** |

避免死結的方法：最多 4 個人同時吃、奇數先左偶數先右、兩根都能拿才拿。

> 動畫：os-philo

> 速記：哲學家進餐 | !dining, !哲學家, dining, 哲學家, chopstick, 筷子, pickup

## 8. 監視器

- **高階的抽象（abstract）資料型別**，內部變數只能由裡面的程式碼存取。
- 一次只有**一個**程序在裡面活動，互斥是自動的。
- **條件變數**：等特定的**條件（condition）**成立。
  - **x.wait()**：停下來等。
  - **x.signal()**：叫醒一個在等的人。沒有人在等就沒有作用。

> 速記：監視器 | !monitor, !監視器, 條件變數, condition variable, x.wait, x.signal

## 9. 死結、飢餓、優先權反轉

| 問題 | 白話 |
|---|---|
| 死結 | 互相等對方，誰也動不了 |
| 飢餓 | 一個程序被**無限期阻塞（blocking）**，別人一直在跑 |
| **優先權反轉（priority inversion）** | 低優先權拿著鎖，高優先權只能等 |

- 優先權反轉的解法是**優先權繼承**：暫時提高拿鎖者的優先權。

> 速記：死結、飢餓、優先權反轉 | priority inversion, 優先權反轉, 餓死, starvation, 飢餓, 死鎖, deadlock, 挑戰

## 10. 各系統與語言

| 系統 | 記這個 |
|---|---|
| **Solaris** | **自適應（adaptive）互斥鎖**：持有者在別顆 CPU 上跑就自旋，沒在跑就阻塞。還有讀寫鎖、條件變數 |
| **Windows** | dispatcher 物件：mutexes、semaphores、**events** |
| **Linux** | 搶佔式核心，**futex** 是使用者空間和核心的混合機制 |
| **POSIX** | mutexes、semaphores、condition variables |
| **Java** | synchronized、ReentrantLock、Semaphore；volatile 避免讀寫被**重新排序（reordered）** |

替代做法：

- **事務記憶體**：一串讀寫**原子地（atomically）**執行。
- **OpenMP**：用編譯器指令標出臨界區。
- **函數式語言**（Erlang、Scala）：變數**不可變（immutable）**，沒有狀態，就沒有資料競爭。

> 速記：各系統與語言 | !solaris, !windows, !linux, !futex, !posix, !pthreads, !java, !volatile, !openmp, !functional, !功能性, !transaction, !事務, adaptive, 自適應, transaction, 事務, openmp, functional, 功能性, immutable, 替代, 核心的同步機制, operating system kernel

> 速記：其他 | *

## 11. 照題庫填的題目

這幾題題庫的答案和課本說法不同，考試照題庫填。

| 題目 | 題庫答案 | 課本的說法 |
|---|---|---|
| 有界緩衝區的 wait() 用在哪些信號量 | mutex、empty | 消費者也會 wait(full)，三個都有 |
| Pthreads 提供互斥鎖和什麼 | `semaphores` | condition variables |
| 避免哲學家死結的方法（複選） | 最多 4 人、奇偶數順序 | 「兩根都能拿才拿」也對 |
