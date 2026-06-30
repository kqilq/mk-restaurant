# 喺旺角食咩好 App — 產品需求文件（PRD）

> **版本**：v0.1  
> **最後更新**：2026-06-30  
> **技術棧**：Cursor · Apify · Supabase · Netlify

---

## 1. 功能範圍

### 1.1 做（In Scope）

| 功能 | 說明 |
|------|------|
| 一鍵推薦 | 首頁提供單一主按鈕，點擊後從旺角餐廳清單中隨機選出一間 |
| 結果展示 | 顯示餐廳 **name**、**rating**、**address** |
| 資料來源 | 透過 **Apify** Actor 抓取／更新 Google Maps（或同等來源）旺角餐廳資料 |
| 資料儲存 | 將 Apify 輸出寫入 **Supabase** PostgreSQL，作為推薦池 |
| 前端部署 | 靜態前端部署至 **Netlify**，透過 Supabase Client 讀取資料 |
| 基本載入狀態 | 按鈕點擊後顯示 loading；無資料或錯誤時顯示簡短提示 |
| 再抽一次 | 同一頁面可重複按鈕，取得不同推薦（不重載頁面） |

### 1.2 不做（Out of Scope — v0.1）

| 項目 | 原因 |
|------|------|
| 使用者帳號／登入 | MVP 不需個人化 |
| 收藏、歷史紀錄 | 增加複雜度，非核心價值 |
| 篩選（評分門檻、菜系、距離、價位） | 後續版本再考慮 |
| 地圖嵌入、導航、一鍵叫車 | 僅顯示文字地址即可 |
| 多區域（非旺角） | 資料範圍鎖定旺角 |
| 後台管理介面 | 資料更新由 Apify 排程／手動觸發 |
| 原生 App（iOS / Android） | 僅 Web |
| 多語言 | 繁體中文 UI 即可 |
| 即時 Apify 抓取 | 前端不直接呼叫 Apify；資料預先寫入 Supabase |
| 餐廳圖片、菜單、營業時間 | v0.1 僅三個核心欄位 |

---

## 2. 前端 UI 構想

### 2.1 設計原則

- **極簡**：一屏完成任務，行動裝置優先（Mobile First）
- **在地感**：呼應旺角街頭飲食文化，按鈕與結果卡片視覺清晰
- **可及性**：按鈕具備足夠點擊區域；文字對比度符合基本可讀性

### 2.2 頁面結構（單頁 SPA）

```
┌─────────────────────────────────────┐
│  Header                             │
│  🍜 喺旺角食咩好                    │
│  旺角餐廳 · 一鍵決定                │
├─────────────────────────────────────┤
│                                     │
│         [  幫我揀一間！  ]          │  ← Primary CTA
│                                     │
├─────────────────────────────────────┤
│  Result Card（初始隱藏 / 空狀態）    │
│  ┌─────────────────────────────┐   │
│  │  餐廳名稱（name）            │   │
│  │  ⭐ 4.5（rating）            │   │
│  │  📍 旺角道 xxx 號（address） │   │
│  └─────────────────────────────┘   │
│                                     │
├─────────────────────────────────────┤
│  Footer                             │
│  資料來源 · 僅供參考                │
└─────────────────────────────────────┘
```

### 2.3 UI 狀態

| 狀態 | 畫面行為 |
|------|----------|
| **Idle** | 僅顯示標題與按鈕；結果區顯示佔位文案（例：「撳掣，話咗去邊食！」） |
| **Loading** | 按鈕 disabled + spinner；結果區顯示「揀緊…」 |
| **Success** | 結果卡片淡入，顯示 name / rating / address |
| **Empty** | Supabase 無資料：「暫無旺角餐廳資料，請稍後再試」 |
| **Error** | 網路或 API 失敗：「連線失敗，請檢查網路後重試」 |

### 2.4 視覺方向（建議）

- **主色**：紅／橙（呼應旺角霓虹與街頭小食）；**背景**：淺灰或米白
- **字體**：系統 sans-serif（例：`system-ui`, `-apple-system`）
- **結果卡片**：圓角、輕微陰影，rating 以星號或數字並列

### 2.5 互動流程

```mermaid
sequenceDiagram
    participant User
    participant Web as Netlify 前端
    participant SB as Supabase

    User->>Web: 打開網頁
    User->>Web: 點擊「幫我揀一間！」
    Web->>SB: 查詢 restaurants（旺角）
    SB-->>Web: 回傳列表
    Web->>Web: 前端隨機選一筆
    Web-->>User: 顯示 name / rating / address
```

> **備註**：v0.1 採「前端拉全表 + 隨機」以簡化實作；若資料量增大，可改為 Supabase RPC `get_random_restaurant()`。

---

## 3. Apify 欄位

### 3.1 Actor 用途

- 抓取**旺角區**餐廳地點資料（Google Maps 或同等來源）
- 輸出標準化 JSON，供寫入 Supabase

### 3.2 必要輸出欄位

| Apify 欄位 | 型別 | 說明 | 範例 |
|------------|------|------|------|
| `name` | string | 餐廳名稱 | `妹記生滾粥品` |
| `rating` | number | 評分（0–5，小數一位） | `4.5` |
| `address` | string | 完整地址 | `旺角通菜街 147 號` |

### 3.3 Apify Dataset 範例

```json
{
  "name": "妹記生滾粥品",
  "rating": 4.5,
  "address": "旺角通菜街 147 號"
}
```

### 3.4 資料更新策略

1. Apify Actor 完成 → Webhook 或排程觸發 **sync 腳本**
2. Sync 腳本將 dataset 項目 **upsert** 至 Supabase `restaurants` 表
3. 前端僅讀 Supabase，不持有 Apify Token

---

## 4. Supabase 資料表設計

### 4.1 資料表：`restaurants`

| 欄位 | 型別 | 約束 | 說明 |
|------|------|------|------|
| `id` | `uuid` | PK, default `gen_random_uuid()` | 主鍵 |
| `name` | `text` | NOT NULL | 餐廳名稱（對應 Apify `name`） |
| `rating` | `numeric(2,1)` | NULL 允許 | 評分（對應 Apify `rating`） |
| `address` | `text` | NOT NULL | 地址（對應 Apify `address`） |
| `place_id` | `text` | UNIQUE, NULL 允許 | 外部 place ID，用於 upsert 去重 |
| `source` | `text` | default `'apify'` | 資料來源標記 |
| `is_active` | `boolean` | default `true` | 是否納入推薦池 |
| `created_at` | `timestamptz` | default `now()` | 建立時間 |
| `updated_at` | `timestamptz` | default `now()` | 更新時間 |

### 4.2 索引

```sql
CREATE INDEX idx_restaurants_is_active ON restaurants (is_active);
CREATE UNIQUE INDEX idx_restaurants_place_id ON restaurants (place_id) WHERE place_id IS NOT NULL;
```

### 4.3 Row Level Security（RLS）

| 政策 | 角色 | 操作 | 說明 |
|------|------|------|------|
| 公開讀取 | `anon` | `SELECT` | 僅 `is_active = true` 的列 |
| 寫入 | `service_role` | `INSERT`, `UPDATE`, `DELETE` | 僅 sync 腳本／後端使用 |

### 4.4 建表 SQL（migration 參考）

```sql
CREATE TABLE restaurants (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  rating      numeric(2, 1),
  address     text NOT NULL,
  place_id    text UNIQUE,
  source      text NOT NULL DEFAULT 'apify',
  is_active   boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read active restaurants"
  ON restaurants FOR SELECT
  TO anon
  USING (is_active = true);
```

---

## 5. 檔案結構

```
mongkok-food/
├── PRD.md                    # 本文件
├── README.md                 # 專案說明、本地開發與部署步驟（後續建立）
├── .env.example              # 環境變數範本（不含真實 secret）
├── .gitignore
│
├── index.html                # 入口頁（或 frontend/ 子目錄）
├── netlify.toml              # Netlify 建置／redirect 設定
├── package.json
│
├── netlify/
│   └── functions/            # 可選：Netlify Functions（若需 server-side sync）
│
├── scripts/
│   └── sync-apify-to-supabase.ts   # Apify dataset → Supabase upsert
│
└── supabase/
    └── migrations/
        └── 001_create_restaurants.sql
```

### 5.1 各目錄職責

| 路徑 | 職責 |
|------|------|
| `index.html` / 根目錄前端 | 使用者可見的 Web UI，部署至 Netlify |
| `scripts/` | Apify → Supabase 同步，於 CI 或本機執行 |
| `supabase/migrations/` | 資料表、RLS、RPC 的 SQL 版本管理 |
| `netlify/` | Netlify Functions 或部署相關設定（可選） |

### 5.2 環境變數（參考）

| 變數 | 用途 | 暴露位置 |
|------|------|----------|
| `VITE_SUPABASE_URL` | Supabase 專案 URL | 前端（Netlify） |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key | 前端（Netlify） |
| `SUPABASE_SERVICE_ROLE_KEY` | 寫入權限 | 僅 sync 腳本 |
| `APIFY_TOKEN` | Apify API | 僅 sync 腳本 |
| `APIFY_ACTOR_ID` | Actor ID | 僅 sync 腳本 |

---

## 6. 驗收標準（Acceptance Criteria）

- [ ] 使用者打開部署後的 Netlify URL，可看到標題與「幫我揀一間！」按鈕
- [ ] 點擊按鈕後，於 5 秒內顯示一間旺角餐廳的 **name**、**rating**、**address**
- [ ] 重複點擊可得到不同推薦（在資料池 > 1 筆時）
- [ ] 資料來自 Supabase，且與 Apify 同步欄位一致
- [ ] 前端 bundle 不含 Apify Token 或 Supabase service_role key

---

*本 PRD 為 v0.1 MVP 範圍；後續功能以新版本文件追蹤。*
