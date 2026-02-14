# Milestone 0: Foundation Setup

**Date Started:** Feb 13, 2026  
**Estimated Time:** 30 minutes  
**Status:** In Progress

---

## Task Objective

Set up the foundational architecture for the Grok SDR System:
- Install required shadcn/ui components
- Create base layout with navigation
- Set up auth pages (login/signup)
- Implement protected route middleware
- Add toast provider for notifications

---

## Current State

- ✅ Next.js 16 project initialized
- ✅ Supabase clients configured (server + browser)
- ✅ Basic shadcn/ui components (Button, Card, Input, Label, Sonner)
- ✅ Middleware skeleton exists
- ❌ No auth pages
- ❌ No navigation layout
- ❌ Missing most shadcn components

---

## Future State

- ✅ All required shadcn components installed (15 total)
- ✅ Base layout with navigation sidebar/header
- ✅ Auth pages (login, signup)
- ✅ Protected route middleware working
- ✅ Toast provider configured
- ✅ Theme provider (dark mode support)
- ✅ App title and metadata updated

---

## Implementation Checklist

### Step 1: Install Missing shadcn Components (~5 min)
- [ ] Install zod (required dependency)
- [ ] Install remaining shadcn components in batch:
  - dialog
  - table
  - badge
  - tabs
  - select
  - form
  - alert
  - skeleton
  - progress
  - tooltip
  - checkbox
  - slider
  - textarea

**Command:**
```bash
npm install zod
npx shadcn@latest add dialog table badge tabs select form alert skeleton progress tooltip checkbox slider textarea
```

### Step 2: Create Base Layout Structure (~10 min)
- [ ] Create `/src/components/layout/nav.tsx` (navigation sidebar/header)
- [ ] Create `/src/components/layout/sidebar.tsx` (navigation links)
- [ ] Update `/src/app/layout.tsx` with theme provider and toast
- [ ] Add navigation links: Leads, Evaluation, Settings
- [ ] Add user menu placeholder

### Step 3: Auth Pages (~10 min)
- [ ] Create `/src/app/(auth)/login/page.tsx`
- [ ] Create `/src/app/(auth)/signup/page.tsx`
- [ ] Create `/src/app/(auth)/layout.tsx` (centered auth layout)
- [ ] Add Supabase auth integration (email/password)
- [ ] Add form validation with zod

### Step 4: Protected Route Middleware (~5 min)
- [ ] Update `/src/middleware.ts` to check auth
- [ ] Redirect unauthenticated users to /login
- [ ] Allow public access to /login and /signup
- [ ] Test auth flow

### Step 5: Update App Metadata & Homepage (~2 min)
- [ ] Update title to "Grok SDR"
- [ ] Update description
- [ ] Create placeholder dashboard at `/src/app/(dashboard)/page.tsx`
- [ ] Add "Coming soon" message or redirect to /leads

---

## File Structure After Milestone 0

```
/src
├── app/
│   ├── (auth)/
│   │   ├── layout.tsx                 # Centered auth layout
│   │   ├── login/
│   │   │   └── page.tsx              # Login page
│   │   └── signup/
│   │       └── page.tsx              # Signup page
│   ├── (dashboard)/
│   │   ├── layout.tsx                # Main app layout with nav
│   │   ├── page.tsx                  # Dashboard redirect
│   │   ├── leads/
│   │   │   └── page.tsx             # (Milestone 2)
│   │   ├── eval/
│   │   │   └── page.tsx             # (Milestone 6)
│   │   └── settings/
│   │       └── page.tsx             # (Later)
│   ├── layout.tsx                    # Root layout
│   ├── page.tsx                      # Public home (redirect to /login)
│   └── globals.css
├── components/
│   ├── ui/                           # shadcn components (auto-generated)
│   └── layout/
│       ├── nav.tsx                   # Navigation component
│       └── sidebar.tsx               # Sidebar with links
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── server.ts
│   │   └── middleware.ts
│   └── utils.ts
└── middleware.ts                     # Auth middleware
```

---

## Acceptance Criteria

- [ ] User can navigate to `/login` and see login form
- [ ] User can sign up with email/password at `/signup`
- [ ] After login, user is redirected to dashboard
- [ ] Unauthenticated users are redirected to `/login`
- [ ] Navigation shows: Leads, Evaluation, Settings links
- [ ] Toast notifications work (success/error)
- [ ] Dark mode toggle works (optional for now)
- [ ] All shadcn components available for use

---

## Technical Notes

### Auth Strategy
- Using Supabase Auth with email/password
- No magic link for MVP (simplifies demo)
- No OAuth providers (keeps setup minimal)
- Session stored in cookies via @supabase/ssr

### Navigation Structure
- Route groups: `(auth)` for login/signup, `(dashboard)` for protected pages
- Middleware protects all routes except `/login`, `/signup`, `/`
- Navigation component uses `<Link>` for client-side transitions

### Component Organization
- `/components/ui/` - shadcn primitives (DO NOT edit manually)
- `/components/layout/` - app-specific layout components
- `/components/leads/`, `/components/eval/` - domain components (later milestones)

---

## Dependencies Added

**Required:**
- `zod` - Form validation and schema validation

**shadcn components (15):**
- dialog, table, badge, tabs, select, form, alert
- skeleton, progress, tooltip, checkbox, slider, textarea

---

## Next Milestone

**Milestone 1: Data Layer (20 min)**
- Create database schema (4 tables)
- Add RLS policies
- Generate TypeScript types
- Seed demo data

---

## Status Log

| Time | Status | Notes |
|------|--------|-------|
| 6:30pm | Started | Created build note, ready to implement |
| 6:35pm | Components Installed | Added zod + 13 shadcn components successfully |
| 6:40pm | Auth Complete | Login/signup pages with validation working |
| 6:45pm | Layout Complete | Sidebar navigation, dashboard layout, placeholder pages |
| 6:50pm | ✅ Complete | Middleware updated, build successful, committed |
