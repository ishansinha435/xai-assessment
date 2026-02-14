#!/usr/bin/env node

/**
 * Apply database migrations to Supabase
 * 
 * This script reads SQL migration files and applies them to your Supabase database.
 * 
 * Usage:
 *   npm run migrate
 * 
 * Or manually through Supabase Dashboard:
 *   1. Go to https://supabase.com/dashboard
 *   2. Select your project
 *   3. Go to SQL Editor
 *   4. Copy and paste the contents of supabase/migrations/001_initial_schema.sql
 *   5. Click "Run"
 */

const fs = require('fs');
const path = require('path');

console.log('='.repeat(70));
console.log('SUPABASE MIGRATION HELPER');
console.log('='.repeat(70));
console.log('');
console.log('To apply the database schema:');
console.log('');
console.log('1. Go to: https://supabase.com/dashboard/project/shenjwmlucrkfwnwsqdz');
console.log('2. Navigate to: SQL Editor (left sidebar)');
console.log('3. Click: "+ New query"');
console.log('4. Copy the migration file content below');
console.log('5. Paste into the editor and click "Run"');
console.log('');
console.log('='.repeat(70));
console.log('');

const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '001_initial_schema.sql');

try {
  const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
  console.log('Migration file: supabase/migrations/001_initial_schema.sql');
  console.log('');
  console.log('='.repeat(70));
  console.log('COPY EVERYTHING BELOW THIS LINE:');
  console.log('='.repeat(70));
  console.log('');
  console.log(migrationSQL);
  console.log('');
  console.log('='.repeat(70));
  console.log('END OF MIGRATION');
  console.log('='.repeat(70));
} catch (error) {
  console.error('Error reading migration file:', error.message);
  process.exit(1);
}
