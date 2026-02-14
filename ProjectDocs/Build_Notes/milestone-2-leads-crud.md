# Milestone 2: Leads CRUD + UI

**Date Started:** Feb 13, 2026  
**Estimated Time:** 40 minutes  
**Status:** In Progress

---

## Task Objective

Build the leads management interface with full CRUD functionality and search/filter capabilities.

---

## Current State

- ✅ Database schema created
- ✅ RLS policies enabled
- ✅ Auth system working
- ❌ No leads dashboard UI
- ❌ No add/edit lead forms
- ❌ No lead detail page

---

## Future State

- ✅ Leads dashboard with searchable table
- ✅ Add Lead dialog with validation
- ✅ Lead detail page with tabs (Overview, AI Outputs, Activity)
- ✅ Full CRUD operations (Create, Read, Update, Delete)
- ✅ Search/filter by name, company, stage
- ✅ Empty states and loading states

---

## Implementation Checklist

### Step 1: Create Leads Dashboard (~15 min)
- [ ] Create leads page with data fetching from Supabase
- [ ] Build LeadsTable component with columns:
  - Name, Company, Title, Stage (Badge), Score, Last Updated
- [ ] Add search input (filter by name/company/title)
- [ ] Add stage filter dropdown
- [ ] Add "Add Lead" button (opens dialog)
- [ ] Show empty state when no leads
- [ ] Show loading state while fetching

### Step 2: Add Lead Dialog (~10 min)
- [ ] Create AddLeadDialog component
- [ ] Form fields: full_name*, email*, company*, title, linkedin_url, source
- [ ] Use react-hook-form + zod for validation
- [ ] Connect to Supabase insert
- [ ] Show success toast on creation
- [ ] Refresh leads list after adding

### Step 3: Lead Detail Page (~10 min)
- [ ] Create `/leads/[id]/page.tsx` route
- [ ] Fetch lead data from Supabase
- [ ] Build header card with lead info, stage selector, score badge
- [ ] Create tabs component (Overview, AI Outputs, Activity)
- [ ] Overview tab: Lead info + notes
- [ ] AI Outputs tab: Placeholder for Milestone 4
- [ ] Activity tab: Placeholder for Milestone 5

### Step 4: Edit/Delete Actions (~5 min)
- [ ] Add edit button on lead detail page
- [ ] Reuse AddLeadDialog for editing (populate with existing data)
- [ ] Add delete button with confirmation
- [ ] Handle stage changes (dropdown in header)

---

## Component Structure

```
/src/components/leads/
├── leads-table.tsx           # Main table component
├── add-lead-dialog.tsx       # Add/Edit lead form dialog
├── lead-header.tsx           # Lead detail header with stage selector
├── lead-tabs.tsx             # Tabs component (Overview, AI Outputs, Activity)
└── lead-overview.tsx         # Overview tab content
```

---

## Zod Schema for Lead Form

```typescript
import { z } from 'zod';

export const leadFormSchema = z.object({
  full_name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  company: z.string().min(1, 'Company is required'),
  title: z.string().optional(),
  linkedin_url: z.string().url('Invalid URL').optional().or(z.literal('')),
  source: z.enum(['inbound', 'outbound', 'referral']).optional(),
  notes: z.string().optional(),
});

export type LeadFormData = z.infer<typeof leadFormSchema>;
```

---

## Supabase Queries

### Fetch All Leads
```typescript
const { data: leads, error } = await supabase
  .from('leads')
  .select('*')
  .order('updated_at', { ascending: false });
```

### Insert Lead
```typescript
const { data, error } = await supabase
  .from('leads')
  .insert({
    full_name,
    email,
    company,
    title,
    linkedin_url,
    source,
    owner_id: (await supabase.auth.getUser()).data.user?.id,
    stage: 'new',
  })
  .select()
  .single();
```

### Update Lead
```typescript
const { error } = await supabase
  .from('leads')
  .update({ ...updates })
  .eq('id', leadId);
```

### Delete Lead
```typescript
const { error } = await supabase
  .from('leads')
  .delete()
  .eq('id', leadId);
```

---

## UI Components Needed

### From shadcn (already installed):
- Table
- Dialog
- Form
- Input
- Select
- Badge
- Tabs
- Button

### Custom Components to Build:
- LeadsTable (with search/filter)
- AddLeadDialog (form with validation)
- LeadHeader (stage selector + score)
- LeadTabs (3 tabs with placeholders)

---

## Acceptance Criteria

- [ ] User can view all their leads in a table
- [ ] User can search leads by name/company/title
- [ ] User can filter leads by stage
- [ ] User can add a new lead via dialog form
- [ ] Form validates all required fields (name, email, company)
- [ ] User can click a lead to view details
- [ ] Lead detail page shows all lead information
- [ ] User can edit lead information
- [ ] User can change lead stage via dropdown
- [ ] User can delete a lead (with confirmation)
- [ ] Empty state shows when no leads exist
- [ ] Loading state shows while fetching data
- [ ] Toast notifications for success/error actions

---

## Next Milestone

**Milestone 3: Grok Client Wrapper (45 min)**
- Build Grok API client with retries
- Implement circuit breaker
- Add rate limiting
- Token/cost tracking

---

## Status Log

| Time | Status | Notes |
|------|--------|-------|
| 7:20pm | Started | Creating build note and component structure |
| 7:25pm | Schema Created | Lead form validation with zod |
| 7:30pm | Dashboard Built | Leads table with search and filter |
| 7:40pm | Dialog Complete | Add Lead form with validation |
| 7:50pm | Detail Page Built | Lead header, tabs, overview with CRUD |
| 7:55pm | ✅ Complete | All CRUD operations working, build successful, committed |
