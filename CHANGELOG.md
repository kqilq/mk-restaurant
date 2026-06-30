# Changelog

- 2026-06-30：建立 `.cursor/rules/project.mdc` 專案規則與 `.gitignore`
- 2026-06-30：建立 `scripts/fetchData.js`，從 Apify run-sync-get-dataset-items 抓取旺角餐廳（上限 30 間）並印出 name、rating、address；新增 `.env`、`.env.example`、dotenv 依賴
- 2026-06-30：`fetchData.js` 新增 Supabase 寫入（清空舊資料後 insert）；新增 `@supabase/supabase-js`、`supabase/migrations/001_create_restaurants.sql`
- 2026-06-30：Netlify 部署結構 — `netlify/functions/getRestaurants.js`、`index.html`、`netlify.toml`
