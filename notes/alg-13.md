# 單源最短路徑

## 1. 問題在問什麼

- 在**有向（directed）**的加權圖裡，從一個起點 s 出發，找到**所有其他頂點**的最短路徑。
- 路徑的長度 = 路徑上所有邊的**權重（weight）**相加。
- δ(s, v)：真正的最短距離。走不到就是 ∞。
- d[v]：**目前找到**的最短距離，會越來越小，最後等於 δ(s, v)。
- π[v]：**前驅（predecessor）**，最短路徑上 v 的前一個點。
- 所有前驅連起來就是**最短路徑（shortest path）樹**，可能不只一棵。
- **最佳（optimal）子結構**：最短路徑裡的任何一段，也是最短路徑。

| 問題變體 | 意思 |
|---|---|
| 單源 | 一個起點到所有點 |
| 單目標 | 所有點到一個終點 |
| 單對 | 一個起點到一個終點 |
| 全對 | 所有點到所有點 |

- **負權環**：繞一圈總和是負的。從起點走得到負權環時，可以一直繞、越繞越短，所以最短路徑不存在。只有負的邊、沒有負權環則沒有問題。

> 相關題目：directed, 定義, 目標, 變體, 前驅, predecessor, 最短路徑樹, 子結構, 不存在, d[v] 代表, ∞, shortest path

## 2. 鬆弛：所有演算法的核心

**鬆弛（relaxation）**就是問：「先走到 u，再走 u → v 這條邊，會不會比較近？」會就更新。

> 動畫：relax

```
INITIALIZE-SINGLE-SOURCE(G, s)
1  for each vertex v ∈ V[G]
2      do d[v] ← ∞
3         π[v] ← NIL
4  d[s] ← 0

RELAX(u, v, w)
1  if d[v] > d[u] + w(u, v)
2      then d[v] ← d[u] + w(u, v)
3           π[v] ← u
```

| 鬆弛的性質 | 白話 |
|---|---|
| 三角不等式 | δ(s, v) ≤ δ(s, u) + w(u, v) |
| 上界性質 | d[v] 永遠 ≥ δ(s, v)，一旦相等就不再改變 |
| 無路徑性質 | 走不到的點，d[v] 一直是 ∞ |
| 收斂性質 | u 已經是最短，鬆弛 (u, v) 後 v 也是最短（這條邊在最短路徑上時） |
| 路徑鬆弛性質 | 照順序鬆弛最短路徑上的每條邊，終點就會正確 |

> 相關題目：鬆弛, relaxation, 初始化

## 3. Bellman-Ford：可以有負邊

想法：不挑順序，把**所有邊**鬆弛一輪，重複 **V − 1** 輪。

- 為什麼是 V − 1：最短路徑沒有迴路，最多只有 V − 1 條邊，每一輪至少確定一條。
- 做完後**再檢查一次所有邊**，如果還能更新，就代表有**負（negative）權環**，回傳 FALSE。加上這次一共是 V 次。
- 時間 **O(VE)**。

> 動畫：bellman

```
BELLMAN-FORD(G, w, s)
1  INITIALIZE-SINGLE-SOURCE(G, s)
2  for i ← 1 to |V[G]| − 1
3      do for each edge (u, v) ∈ E[G]
4          do RELAX(u, v, w)
5  for each edge (u, v) ∈ E[G]
6      do if d[v] > d[u] + w(u, v)     ▷ 還能更近
7          then return FALSE           ▷ 有負權環
8  return TRUE
```

> 💡 同一輪裡邊的順序不同，中間數字會不同，但做完 V − 1 輪的結果一樣。

> 相關題目：bellman, 負權環, V-1

## 4. 有向無環圖：照順序做一遍就好

- 圖裡沒有迴路時，先做**拓樸排序**，讓所有的邊都往右。
- 再照順序處理每個頂點，每條邊只鬆弛**一次**。
- 可以有負邊，因為根本沒有環。時間 **O(V + E)**，是最快的。
- 應用：找最長路徑（專案的關鍵路徑），把權重全部變號再跑一次就可以。

> 動畫：dag

```
DAG-SHORTEST-PATHS(G, w, s)
1  topological sort the vertices of G
2  INITIALIZE-SINGLE-SOURCE(G, s)
3  for each vertex u, 依拓樸順序
4      do for each vertex v ∈ Adj[u]
5          do RELAX(u, v, w)
```

## 5. Dijkstra：不能有負邊

想法：貪婪。每次從還沒定案的頂點中，選 **d 最小**的那個定案，再鬆弛它出去的邊。

- S：已經定案的頂點，放進去就**不再改變**。
- 用**優先（priority）**佇列取出 d 最小的頂點。
- 權重必須**非負**。有負邊時，已經定案的點可能後來又變短，答案就錯了。它也不能偵測負權環。
- 時間：二元堆積 **O(E log V)**，用陣列是 O(V²)。

> 動畫：dijkstra

```
DIJKSTRA(G, w, s)
1  INITIALIZE-SINGLE-SOURCE(G, s)
2  S ← ∅
3  Q ← V[G]
4  while Q ≠ ∅
5      do u ← EXTRACT-MIN(Q)           ▷ 最近的點
6         S ← S ∪ {u}                  ▷ 定案
7         for each vertex v ∈ Adj[u]
8             do RELAX(u, v, w)
```

> ⚠️ Prim 和 Dijkstra 很像。Prim 的 key 只比**一條邊**的權重，Dijkstra 的 d 比的是**從起點累加**的距離。

> 相關題目：dijkstra, 優先佇列, priority

## 6. 三個演算法怎麼選

| 演算法 | 負邊 | 有環 | 時間 | 策略 |
|---|---|---|---|---|
| Bellman-Ford | 可以 | 可以，還能偵測負權環 | O(VE) | 全部邊重複鬆弛 |
| 有向無環圖 | 可以 | 不可以 | O(V + E) | 照拓樸順序 |
| Dijkstra | **不可以** | 可以 | O(E log V) | 貪婪 |

## 7. 補充：差分限制

- 一組像 xⱼ − xᵢ ≤ b 的不等式，可以畫成圖：每個 x 是一個頂點，每條不等式是一條 i → j、權重 b 的邊。
- 再加一個起點 v₀，連到所有頂點，權重都是 0，然後跑 Bellman-Ford。
- 沒有負權環：最短距離就是一組解，全部加上同一個數字也還是解。
- 有負權環：**無解**。

## 8. 考前必背

| 看到這個 | 填這個 |
|---|---|
| 最短路徑定義在哪種圖 | `directed` |
| 核心操作、d[v] 太大時要執行什麼 | `relaxation` |
| w(u, v) 代表邊的什麼 | `weight` |
| Bellman-Ford 偵測哪種權環 | `negative` |
| Bellman-Ford 要做幾次全圖鬆弛 | `v-1` |
| 連同檢查負權環一共幾次 | `v` |
| Bellman-Ford 時間 | `O(VE)` |
| Dijkstra 用哪種佇列 | `priority` |
| Dijkstra 不能有哪種邊 | `negative` |
| 最短路徑樹由哪種指標組成 | `predecessor` |
| 最短路徑具備哪種子結構 | `optimal` |
| 最後產生什麼樹 | `shortest path` |
