# Database Setup Instructions

This document guides you through setting up the Supabase database for the Grok SDR System.

---

## Quick Start

### Option 1: Using Supabase Dashboard (Recommended)

1. **Go to your Supabase Project**
   - URL: https://supabase.com/dashboard/project/shenjwmlucrkfwnwsqdz
   - Or visit: https://supabase.com/dashboard and select your project

2. **Open SQL Editor**
   - Click "SQL Editor" in the left sidebar
   - Click "+ New query"

3. **Run Schema Migration**
   - Copy the contents of `supabase/migrations/001_initial_schema.sql`
   - Paste into the SQL editor
   - Click "Run" (or press Cmd/Ctrl + Enter)
   - Verify: You should see "Success. No rows returned"

4. **Create a Test User (Optional but recommended)**
   - Sign up in the application at http://localhost:3000/signup
   - Use a test email (e.g., `test@example.com`) and password
   - This creates a user in `auth.users` table

5. **Run Seed Data Migration**
   - Copy the contents of `supabase/migrations/002_seed_data.sql`
   - Paste into a new SQL query
   - **Important:** You must be "logged in" in SQL context:
     ```sql
     -- First, get your user ID
     SELECT id, email FROM auth.users;
     
     -- Then run the seed data (it uses auth.uid())
     ```
   - Or manually replace `auth.uid()` with your user ID
   - Click "Run"
   - Verify: Check the leads and eval_cases tables

6. **Verify Setup**
   ```sql
   -- Check tables exist
   SELECT table_name FROM information_schema.tables 
   WHERE table_schema = 'public' 
   ORDER BY table_name;
   
   -- Check RLS is enabled
   SELECT tablename, rowsecurity FROM pg_tables 
   WHERE schemaname = 'public';
   
   -- Check your data
   SELECT COUNT(*) as lead_count FROM leads;
   SELECT COUNT(*) as eval_case_count FROM eval_cases;
   ```

---

## Option 2: Using Helper Script

We provide a helper script that outputs the migration SQL:

```bash
npm run migrate
```

This will display the migration SQL in your terminal. Copy and paste it into the Supabase SQL Editor.

---

## Database Schema Overview

### Tables Created

1. **`leads`** - Core lead/contact information
   - Fields: full_name, email, company, title, linkedin_url, source, stage, score, notes
   - Indexes: owner_id + stage, owner_id + updated_at, owner_id + email
   - RLS: Users can only access their own leads

2. **`activities`** - Append-only audit log
   - Fields: lead_id, type, payload (JSONB), status, model, latency_ms, tokens, cost
   - Indexes: lead_id + created_at, owner_id + type
   - RLS: Users can only access their own activities

3. **`eval_cases`** - Test dataset for model evaluation
   - Fields: name, category, input (JSONB), expected (JSONB), notes
   - Indexes: owner_id + category
   - RLS: Users can only access their own eval cases

4. **`eval_results`** - Evaluation run results
   - Fields: case_id, model, output (JSONB), scores (JSONB), latency, tokens, cost, failure_tags
   - Indexes: case_id + model, owner_id + created_at
   - RLS: Users can only access their own eval results

### Row Level Security (RLS)

All tables have RLS enabled with the policy:
```sql
CREATE POLICY "Users can manage their own <table>"
  ON <table> FOR ALL
  USING (auth.uid() = owner_id);
```

This ensures users can only:
- View their own data
- Insert data with their own owner_id
- Update their own data
- Delete their own data

---

## Seed Data

The seed migration (`002_seed_data.sql`) creates:

### 5 Demo Leads
1. **Sarah Chen** (TechCorp, VP Engineering) - Qualified, Score: 87
2. **Marcus Johnson** (Scaleway, Head of Sales) - Outreach, Score: 72
3. **Emily Rodriguez** (NovaHealth, Director Ops) - New, No score
4. **James Park** (FinLogic, CTO) - Meeting, Score: 94
5. **Aisha Patel** (GrowthWorks, CEO) - Qualified, Score: 81

### 4 Evaluation Test Cases
1. **Enterprise SaaS Lead** - Standard qualification test
2. **SMB Cold Outbound** - Low authority role edge case
3. **High-Intent Inbound** - Outreach generation test
4. **Ambiguous Company Size** - Missing data handling test

---

## Troubleshooting

### Issue: "permission denied for table auth.users"

**Solution:** You're trying to query auth.users directly. Use the Supabase dashboard or:
```sql
-- Instead of: SELECT * FROM auth.users
-- Use: SELECT * FROM auth.users(); -- (function call)
```

### Issue: Seed data not visible in application

**Causes:**
1. RLS policy blocked access (owner_id doesn't match auth.uid())
2. User not authenticated when running seed script
3. Used wrong user ID

**Solution:**
1. Sign up in the app first
2. Get your user ID: `SELECT id FROM auth.users WHERE email = 'your@email.com';`
3. Manually replace `auth.uid()` with your UUID in seed script
4. Re-run seed migration

### Issue: "relation does not exist"

**Cause:** Schema migration not run yet

**Solution:** Run `001_initial_schema.sql` first, then `002_seed_data.sql`

### Issue: Build errors about database types

**Cause:** TypeScript types out of sync with schema

**Solution:** Update `src/types/database.ts` manually or regenerate:
```bash
npx supabase gen types typescript --project-id shenjwmlucrkfwnwsqdz > src/types/database.ts
```

---

## Verifying Setup

### Check Tables
```sql
\dt public.*
```

Expected output: leads, activities, eval_cases, eval_results

### Check RLS Policies
```sql
SELECT schemaname, tablename, policyname, permissive, roles, cmd 
FROM pg_policies 
WHERE schemaname = 'public';
```

Expected: 4 policies (one per table), all with `(auth.uid() = owner_id)`

### Check Indexes
```sql
SELECT tablename, indexname FROM pg_indexes 
WHERE schemaname = 'public' 
ORDER BY tablename, indexname;
```

Expected: Multiple indexes on leads, activities, eval_cases, eval_results

### Check Data (as authenticated user)
```sql
SELECT COUNT(*) FROM leads; -- Should show 5 (or 0 if not seeded)
SELECT COUNT(*) FROM eval_cases; -- Should show 4 (or 0 if not seeded)
```

---

## Next Steps

After database setup is complete:

1. **Test Authentication**
   - Sign up at http://localhost:3000/signup
   - Verify login works
   - Check user appears in `auth.users`

2. **Test Data Access**
   - Navigate to http://localhost:3000/leads
   - Should see empty state (Milestone 2 not complete yet)
   - No errors in console about database access

3. **Proceed to Milestone 2**
   - Build Leads CRUD UI
   - Connect to Supabase
   - Display seeded leads

---

## Migration Files

- `001_initial_schema.sql` - Creates tables, indexes, RLS policies
- `002_seed_data.sql` - Inserts demo leads and eval cases

To add new migrations:
1. Create `003_your_migration_name.sql`
2. Add to this README
3. Apply via Supabase dashboard

---

## Supabase Project Details

- **Project ID:** shenjwmlucrkfwnwsqdz
- **Dashboard URL:** https://supabase.com/dashboard/project/shenjwmlucrkfwnwsqdz
- **API URL:** https://shenjwmlucrkfwnwsqdz.supabase.co
- **Anon Key:** (in .env.local)

---

**Status:** Ready for Milestone 2 (Leads CRUD + UI)
