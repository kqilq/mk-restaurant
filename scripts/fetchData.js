require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const ws = require('ws');

const APIFY_TOKEN = process.env.APIFY_TOKEN;
const APIFY_ENDPOINT = process.env.APIFY_ENDPOINT;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
const MAX_RESULTS = 30;

if (!APIFY_TOKEN || !APIFY_ENDPOINT) {
  console.error('Missing APIFY_TOKEN or APIFY_ENDPOINT in .env');
  process.exit(1);
}

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY in .env');
  process.exit(1);
}

function pickName(item) {
  return item.name ?? item.title ?? '';
}

function pickRating(item) {
  const value = item.rating ?? item.totalScore ?? item.stars ?? null;
  if (value === null) return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function pickAddress(item) {
  return item.address ?? item.fullAddress ?? item.street ?? '';
}

const EXCLUDED_ADDRESS = /Canada|加拿大|North York|\bON\b/i;
const LOCAL_ADDRESS = /香港|旺角|Mong Kok|MK/i;

function isMongKokRestaurant(row) {
  if (EXCLUDED_ADDRESS.test(row.address)) return false;
  return LOCAL_ADDRESS.test(row.address);
}

function mapToRestaurant(item) {
  return {
    name: pickName(item),
    rating: pickRating(item),
    address: pickAddress(item),
  };
}

async function fetchFromApify() {
  const response = await fetch(APIFY_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${APIFY_TOKEN}`,
    },
    body: JSON.stringify({
      searchStringsArray: ['餐廳 旺角', 'restaurant Mong Kok'],
      maxCrawledPlacesPerSearch: MAX_RESULTS,
      maxResults: MAX_RESULTS,
      language: 'zh-TW',
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Apify request failed (${response.status}): ${text}`);
  }

  const items = await response.json();
  if (!Array.isArray(items)) {
    throw new Error('Unexpected Apify response: expected an array of dataset items');
  }

  return items
    .slice(0, MAX_RESULTS)
    .map(mapToRestaurant)
    .filter((row) => row.name && row.address)
    .filter(isMongKokRestaurant);
}

async function writeToSupabase(rows) {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    realtime: { transport: ws },
  });

  const { error: deleteError } = await supabase
    .from('restaurants')
    .delete()
    .not('id', 'is', null);

  if (deleteError) {
    throw new Error(`Supabase delete failed: ${deleteError.message}`);
  }

  if (rows.length === 0) {
    return 0;
  }

  const { error: insertError } = await supabase.from('restaurants').insert(rows);

  if (insertError) {
    throw new Error(`Supabase insert failed: ${insertError.message}`);
  }

  return rows.length;
}

async function fetchData() {
  const rows = await fetchFromApify();
  const count = await writeToSupabase(rows);
  console.log(`已寫入 ${count} 筆`);
}

fetchData().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
