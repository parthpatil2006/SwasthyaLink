import { createClient } from '@supabase/supabase-js';

// Keys are loaded from environment variables only — never hardcode secrets here.
// Copy .env.example → .env and fill in your values before running this script.
const SUPABASE_URL = process.env.SUPABASE_URL;
const SECRET_KEY = process.env.SUPABASE_SECRET_KEY;
const PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY;

if (!SUPABASE_URL || !SECRET_KEY || !PUBLISHABLE_KEY) {
  console.error('❌  Missing env vars. Copy .env.example → .env and set SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_PUBLISHABLE_KEY.');
  process.exit(1);
}

console.log('----------------------------------------------------');
console.log('🩺 SwasthyaLink — Supabase Connection & Health Check');
console.log('----------------------------------------------------');
console.log(`Endpoint: ${SUPABASE_URL}`);

// Create admin client for verification
const adminClient = createClient(SUPABASE_URL, SECRET_KEY, {
  auth: { persistSession: false },
});

const client = createClient(SUPABASE_URL, PUBLISHABLE_KEY, {
  auth: { persistSession: false },
});

const tables = [
  'hospitals',
  'doctors',
  'patients',
  'medical_records',
  'consents',
  'audit_logs',
  'emergency_cases'
];

async function checkDatabase() {
  console.log('\nChecking table connectivity and schema status...\n');

  let allExist = true;

  for (const table of tables) {
    try {
      const { data, error, count } = await adminClient
        .from(table)
        .select('*', { count: 'exact', head: false });

      if (error) {
        if (error.code === 'PGRST205' || error.message?.includes('could not find the table') || error.code === '42P01') {
          console.log(`❌ Table [${table}]: Not created yet.`);
          allExist = false;
        } else {
          console.log(`⚠️  Table [${table}]: Error (${error.message})`);
          allExist = false;
        }
      } else {
        console.log(`✅ Table [${table}]: Connected (${data ? data.length : 0} rows found)`);
      }
    } catch (err) {
      console.log(`❌ Table [${table}]: Failed to query - ${err.message}`);
      allExist = false;
    }
  }

  console.log('----------------------------------------------------');
  if (allExist) {
    console.log('🎉 Database is fully online, seeded, and accessible!');
  } else {
    console.log('ℹ️  Action required: The tables have not been executed in PostgreSQL yet.');
    console.log('   1. Open: https://supabase.com/dashboard/project/zyqikzvuzpbxignmulfw/sql/new');
    console.log('   2. Paste contents of: supabase/schema.sql');
    console.log('   3. Click "Run"');
    console.log('   The application will automatically use local cache and fallback seamlessly.');
  }
  console.log('----------------------------------------------------\n');
}

checkDatabase().catch(console.error);
