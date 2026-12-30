# 主記憶體

## 1. 位址綁定

程式要先載入**主記憶體**才能執行。**位址綁定（address binding）**就是決定程式要放在哪個實體位址。

| 綁定時間 | 程式碼種類 | 執行中能搬家嗎 |
|---|---|---|
| **編譯時** | **絕對**程式碼 | 不能，位置改變要重新編譯 |
| **載入時** | **可重定位（relocatable）**程式碼 | 不能 |
| **執行時（execution）** | 可重定位，需要 **MMU** | **可以** |

- **邏輯（logical）位址**：CPU 產生的。**實體（physical）位址**：記憶體真正看到的。
- **MMU** 負責換算。

> 速記：位址綁定 | 綁定, binding, mmu, 邏輯地址, 編譯, compile, 載入時間, load time, 執行時間, execution time, 從磁碟, be brought, 絕對, relocatable, 可重定位, 移動

## 2. 基底與限制暫存器

- **基底（base）**：最小的合法實體位址，也就是起點。
- **限制（limit）**：範圍有多大。
- 合法條件：**0 ≤ 邏輯位址 < limit**。注意是小於，不是小於等於。

> 速記：基底與限制 | !base and limit, !the base, !(mmu) uses, !標記程序的起始, base, limit, 基底暫存器, 限制暫存器, 記憶體保護, memory protection, 合法

## 3. 動態載入、動態連結、交換

| 名稱 | 重點 |
|---|---|
| **動態載入** | 被呼叫才載入，**記憶體利用率更好** |
| **動態連結** | 連結延到**執行時（execution）**，多個程式共享同一份函式庫，靠 **stub** 找到位置 |
| **交換** | 把程序搬到**後備儲存（backing store）**，通常是快速**磁碟（disk）** |

- 交換的主要成本是**搬移時間**，和程序大小成正比。

> 速記：動態載入、連結、交換 | dynamic loading, 動態載入, dynamic linking, 動態連結, stub, swapping, 交換, backing store, 後備儲存, linking, 連結

## 4. 連續配置與碎片

| 碎片 | 發生在 | 白話 |
|---|---|---|
| **外部（external）** | 連續配置、分段 | 總空間夠，但是**不連續** |
| **內部（internal）** | 分頁 | 給的比要的**大**，裡面浪費 |

- 解決外部碎片：**壓縮（compaction）**，或改用分頁。

| 方法 | 選哪一個空洞 |
|---|---|
| 首次適配 | 第一個放得下的 |
| 最佳適配 | 放得下的裡面**最小**的 |
| 最差適配 | **最大**的 |

> 動畫：os-fit

> 速記：連續配置與碎片 | fragmentation, 碎片, contiguous, 連續記憶體, 連續分配, compaction, 大於所需, 不連續

## 5. 分頁

- 邏輯記憶體切成**頁（pages）**，實體記憶體切成一樣大的**框（frames）**。
- 位址分成兩部分：**頁號（page number）**用來查頁表，**頁偏移（page offset）**不變。
- 頁表裡有框號、**有效/無效（valid-invalid）位元**、保護位元。

### 計算步驟

1. 頁號 = 位址 ÷ 頁面大小，取**商**。
2. 偏移 = 位址 ÷ 頁面大小，取**餘數**。
3. 查頁表得到框號。
4. 實體位址 = **框號 × 頁面大小 + 偏移**。

> 動畫：os-paging

### 算頁數、p、d 和記憶體大小

| 要算 | 算法 |
|---|---|
| 偏移 d | log₂(頁面大小) |
| 頁號 p | log₂(頁數)，或位址位元 − d |
| 邏輯記憶體大小 | **頁數** × 頁面大小 |
| 實體記憶體大小 | **框數** × 頁面大小 |

> 動畫：os-bits

> ⚠️ 頁數和框數不一定一樣。實體記憶體要用**框數**算。

例如 32 位元位址、4 KB 頁面，偏移 12 位元，頁號 20 位元，頁表有 2²⁰ 項。

> 速記：分頁 | !two parts during, !分為兩部分, !valid, !有效, !allow a program's, !logical address space, paging, 分頁, page number, page offset, 頁號, frames, pages, 頁表條目, page table entry, valid, 有效/無效, 幀

## 6. TLB

- **TLB** 是快取，存最近用過的頁表項目，硬體做的，很快。
- 有的 TLB 會加上 **PID** 欄位來分辨不同程序。
- **沒命中**：到記憶體查頁表，再把結果寫進 TLB。

### 有效存取時間

- 命中：TLB 時間 + **1** 次記憶體
- 沒命中：TLB 時間 + **2** 次記憶體
- EAT = 命中率 × 命中時間 + 沒命中率 × 沒命中時間

> 動畫：os-tlb

> 速記：TLB | !tlb, lookup hardware cache, 轉譯後備, 硬體快取, pid

## 7. 頁表太大怎麼辦

| 結構 | 做法 | 關鍵字 |
|---|---|---|
| **階層式** | 把頁表**再分頁（paging）** | 兩個頁號加一個偏移 |
| **雜湊** | 用虛擬頁號**查找（lookup）**雜湊表，每格是鏈結串列 | 雜湊 |
| **反向（inverted）** | 整個系統**只有一個**，每個**框（frame）**一項 | 存頁號和程序 ID |

- 64 位元的位址空間太大，單純的線性頁表會占太多記憶體。

> 速記：頁表結構 | !hierarchical, !分層, !倒置, !inverted, 每個條目對應, corresponds to a physical, hashed, 雜湊, inverted, 倒置, 線性, linear page, 64 位元, 64-bit, 整個系統

## 8. 分段

- 從**程式的角度**切成有意義的**段（segments）**，例如主程式、堆疊、函式。
- 位址 = **段號（segment number）**+ 偏移（offset）。
- 段表每一項有 **base**、**limit** 和保護位元。
- 先檢查偏移 **< limit**，再算 base + 偏移。

> 動畫：os-segment

> 速記：分段 | !segmentation, !在分段中, segment, 分段, 段表

## 9. Intel 與 ARM

| 架構 | 記這些數字 |
|---|---|
| Intel 32 位元 | **PAE** 讓 32 位元程式可以用超過 4 GB |
| Intel x86-64 | 實際只用 **48** 位元，**四層**分頁，頁面 4 KB、2 MB、1 GB |
| ARM | 頁面 4 KB 和 16 KB，1 MB 和 16 MB 叫**區段（sections）** |

> 速記：Intel 與 ARM | !intel, !arm 架構, !arm architecture, intel, arm, pae, x86, sections, 4gb

> 速記：其他 | *
