# Grok SDR System — UI Design Guide

**Version:** 1.0  
**Last Updated:** Feb 13, 2026  
**Mockups Location:** `/ProjectDocs/mockups/`

---

## Overview

This document defines the complete UI specification for the Grok Enterprise SDR System, including page layouts, component specifications, interaction patterns, and "assessment-perfect" enhancements that demonstrate production engineering maturity.

**Design Principles:**
1. **Operational Transparency** — Make resilience mechanisms (circuit breakers, retries, degraded mode) visible
2. **Data-Driven** — Surface AI metadata (tokens, latency, cost) throughout
3. **Enterprise Polish** — Clean, professional shadcn/ui-based design
4. **Mobile-First Responsive** — All views work on tablets and mobile

---

## Color & Status Conventions

### Pipeline Stage Colors
- **New** → Gray (`bg-gray-100 text-gray-800`)
- **Qualified** → Blue (`bg-blue-100 text-blue-800`)
- **Outreach** → Yellow (`bg-yellow-100 text-yellow-800`)
- **Meeting** → Green (`bg-green-100 text-green-800`)
- **Closed** → Purple (`bg-purple-100 text-purple-800`)

### Score Color Coding
- **80-100** → Green (high fit)
- **50-79** → Yellow (medium fit)
- **0-49** → Red (low fit)

### AI Status Indicators
- **✅ Success** → Green checkmark (all steps completed)
- **⚠️ Degraded** → Yellow warning (fallback templates used)
- **⛔ Failed** → Red X (hard failure, retry available)

---

## Page 1: Leads Dashboard (`/leads`)

**Reference:** `01-leads-dashboard.png`

### Layout Structure

```
┌─────────────────────────────────────────────────────────────┐
│ Top Bar: Logo | Leads | Evaluation | Settings     [User]    │
├─────────────────────────────────────────────────────────────┤
│ [Degraded Mode Banner] (conditional)                        │
├─────────────────────────────────────────────────────────────┤
│ Leads Header                              [+ Add Lead]      │
│ Qualify, score, and generate outreach with Grok            │
│                                                             │
│ [Search by name, company, title...]  [All Stages ▼]        │
├─────────────────────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ TABLE                                                   │ │
│ │ Lead | Company | Title | Stage | Score | AI | Updated  │ │
│ │ ──────────────────────────────────────────────────────  │ │
│ │ Sarah Chen | TechCorp | VP Eng | [Qualified] | 87 | ✅ │ │
│ │   [👁 View] [⚡ Qualify] [✉ Outreach] [•••]           │ │
│ │                                                         │ │
│ │ Marcus Johnson | Scaleway | Head Sales | [Outreach]... │ │
│ └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Component Specifications

#### 1. Degraded Mode Banner (Conditional)
**When to Show:** When circuit breaker is open or Grok API unavailable

```tsx
<Alert variant="warning" className="mb-4">
  <AlertTriangle className="h-4 w-4" />
  <AlertTitle>Grok Degraded Mode</AlertTitle>
  <AlertDescription>
    Circuit breaker open (cooldown: 30s). Using fallback templates.
    <Button variant="link" size="sm">Retry Now</Button>
    <Button variant="link" size="sm">View Error Details</Button>
  </AlertDescription>
</Alert>
```

**Properties:**
- Auto-dismisses when circuit closes
- "Retry Now" attempts single probe request
- "View Error Details" opens dialog with error log

#### 2. Search & Filter Bar

```tsx
<div className="flex gap-4 mb-4">
  <Input 
    placeholder="Search by name, company, title..." 
    className="max-w-md"
  />
  <Select defaultValue="all">
    <SelectTrigger className="w-[180px]">
      <SelectValue placeholder="All Stages" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="all">All Stages</SelectItem>
      <SelectItem value="new">New</SelectItem>
      <SelectItem value="qualified">Qualified</SelectItem>
      <SelectItem value="outreach">Outreach</SelectItem>
      <SelectItem value="meeting">Meeting</SelectItem>
      <SelectItem value="closed">Closed</SelectItem>
    </SelectContent>
  </Select>
</div>
```

#### 3. Leads Table

**Columns:**
1. **Lead** — Name + Email (stacked, name bold)
2. **Company** — Company name
3. **Title** — Job title
4. **Stage** — Badge with color coding
5. **Score** — Numerical score 0-100 (color-coded)
6. **AI** — Status indicator (✅/⚠️/⛔) with tooltip
7. **Last Updated** — Relative time ("Feb 12, 2026")
8. **Actions** — Row-level action buttons

**AI Status Column (NEW):**
```tsx
<TooltipProvider>
  <Tooltip>
    <TooltipTrigger>
      {aiStatus === 'success' && <CheckCircle className="text-green-600" />}
      {aiStatus === 'degraded' && <AlertTriangle className="text-yellow-600" />}
      {aiStatus === 'failed' && <XCircle className="text-red-600" />}
    </TooltipTrigger>
    <TooltipContent>
      <p>Last run: {lastRunTime}</p>
      <p>Model: {modelUsed}</p>
      <p>Status: {statusMessage}</p>
    </TooltipContent>
  </Tooltip>
</TooltipProvider>
```

#### 4. Row Actions

**Primary Actions (always visible):**
- 👁 **View** — Navigate to lead detail page
- ⚡ **Qualify** — Run AI chain (qualify → score → outreach)
- ✉ **Outreach** — Jump to lead detail, AI Outputs tab

**Secondary Actions (... menu):**
- Edit Lead
- Change Stage
- Delete Lead
- View Activity Log

#### 5. Add Lead Dialog

**Trigger:** Blue button "Add Lead" (top right)

**Form Fields:**
- Full Name* (text input)
- Email* (email input with validation)
- Company* (text input)
- Title (text input)
- LinkedIn URL (text input, optional)
- Source (select: Inbound, Outbound, Referral)

**Footer:**
- Cancel (secondary)
- Add Lead (primary, disabled until valid)

### Empty State

```tsx
<div className="text-center py-12">
  <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
  <h3 className="text-lg font-semibold mb-2">No leads yet</h3>
  <p className="text-gray-600 mb-4">Add your first lead to get started.</p>
  <Button>Add Lead</Button>
</div>
```

---

## Page 2: Lead Detail (`/leads/[id]`)

**Reference:** `02-lead-detail.png`, `06-settings-rubric.png`

### Layout Structure

```
┌─────────────────────────────────────────────────────────────┐
│ [← Back to Leads]                                           │
├─────────────────────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ HEADER CARD                                             │ │
│ │ Marcus Johnson                    [Outreach ▼] [72]    │ │
│ │ Head of Sales at Scaleway                              │ │
│ │ m.johnson@scaleway.com                                 │ │
│ │                                                         │ │
│ │ [⚡ Run Grok Chain] [✉ Generate Outreach]              │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ TABS: [Overview] [AI Outputs] [Activity]               │ │
│ │ ───────────────────────────────────────────────────────  │ │
│ │                                                         │ │
│ │ (Tab content area)                                      │ │
│ └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Header Card

**Components:**
1. **Lead Identity**
   - Name (h2, font-semibold)
   - Title + Company (text-gray-600)
   - Email (text-sm, text-gray-500)
   - LinkedIn icon link (if URL exists)

2. **Stage Selector**
   - Select dropdown (top right)
   - Updates stage immediately
   - Logs stage change to activity timeline

3. **Score Badge**
   - Large circular badge (next to stage)
   - Color-coded (green/yellow/red)
   - Shows "—" if not yet scored

4. **Primary Actions**
   - "Run Grok Chain" (primary button with lightning icon)
   - "Generate Outreach" (secondary button)

### Tab 1: Overview

**Layout (2 columns on desktop):**

#### Left Column

**Lead Information Card:**
```
┌─────────────────────────────┐
│ Lead Information            │
│ ─────────────────────────── │
│ Name: Marcus Johnson        │
│ Email: m.johnson@...        │
│ Company: Scaleway           │
│ Title: Head of Sales        │
│ Source: Outbound            │
│ LinkedIn: [link]            │
│ Created: Jan 28, 2026       │
│                             │
│ [Edit Lead]                 │
└─────────────────────────────┘
```

**Notes Card:**
```
┌─────────────────────────────┐
│ Notes                       │
│ ─────────────────────────── │
│ <Textarea>                  │
│ Reached out via cold        │
│ outbound. Company is        │
│ expanding SDR team.         │
│ </Textarea>                 │
│                             │
│           [Save Notes]      │
└─────────────────────────────┘
```

#### Right Column

**Qualification Summary Card:**
```
┌──────────────────────────────────┐
│ Qualification Summary            │
│ ────────────────────────────────  │
│ Strong ICP fit. TechCorp is a    │
│ Series C startup with 200+       │
│ employees, actively investing... │
│                                  │
│ Fit Signals:                     │
│ • Company size 200+ (target...)  │
│ • Series C funded ($45M raised)  │
│ • Active AI/ML investment budget │
│                                  │
│ Risk Flags:                      │
│ • Competitive relationship...    │
│ • Potential budget freeze...     │
└──────────────────────────────────┘
```

**Meeting Coordination Card (NEW):**
```
┌──────────────────────────────────┐
│ Meeting Coordination (Mock)      │
│ ────────────────────────────────  │
│ Suggested next step:             │
│ Propose meeting times            │
│                                  │
│ [Generate Meeting Email]         │
│                                  │
│ (When clicked, shows:)           │
│ ─────────────────────────────    │
│ Subject: Quick chat about...     │
│                                  │
│ Body: Hi Marcus,                 │
│ Would you be available for a     │
│ 20-minute call this week?        │
│                                  │
│ Options:                         │
│ • Thursday, Feb 15 at 2pm PST    │
│ • Friday, Feb 16 at 10am PST     │
│                                  │
│ [Copy Email] [Mark as Sent]      │
└──────────────────────────────────┘
```

### Tab 2: AI Outputs

**This is the CORE demo tab — show all AI chain results with metadata.**

#### Layout Structure

```
┌─────────────────────────────────────────────────────────────┐
│ Run Metadata (NEW)                                          │
│ ───────────────────────────────────────────────────────────  │
│ Chain Status: ✅ Success | Model: grok-4-fast-reasoning    │
│ Total Latency: 3,420ms | Total Tokens: 1,840 | Cost: $0.05 │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ 1️⃣ Qualification Analysis                                   │
│ ───────────────────────────────────────────────────────────  │
│ Status: ✅ Success | Latency: 1,240ms | Tokens: 650        │
│ Model: grok-4-fast-reasoning | Cost: $0.018                │
│                                                             │
│ Summary:                                                    │
│ Strong ICP fit. TechCorp is a Series C startup with 200+... │
│                                                             │
│ Fit Signals:                                                │
│ • Company size 200+ (target: 100-3000)                      │
│ • Series C funded ($45M raised)                             │
│ • Active AI/ML investment budget                            │
│                                                             │
│ Missing Info:                                               │
│ • Current SDR stack details                                 │
│ • Decision timeline                                         │
│                                                             │
│ Risk Flags:                                                 │
│ • Competitive relationship with SalesForce AI (contract)    │
│ • Potential budget freeze mentioned in Q1 earnings          │
│                                                             │
│ Recommended Next Step:                                      │
│ Send personalized outreach highlighting AI integration...   │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ 2️⃣ Lead Score                                                │
│ ───────────────────────────────────────────────────────────  │
│ Status: ✅ Success | Latency: 980ms | Tokens: 420          │
│ Model: grok-4-fast-reasoning | Cost: $0.012                │
│                                                             │
│ Final Score: 72 / 100  (Confidence: 0.85)                  │
│                                                             │
│ Score Breakdown:                                            │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Company Fit             [███████░░░] 22/30              │ │
│ │ ICP match based on company size, industry, funding      │ │
│ │                                                         │ │
│ │ Role Authority          [██████░░░░] 18/25              │ │
│ │ Decision-making power and budget authority             │ │
│ │                                                         │ │
│ │ Engagement Level        [████░░░░░░] 12/20              │ │
│ │ LinkedIn engagement, content affinity, etc.            │ │
│ │                                                         │ │
│ │ Timing & Intent         [█████████░] 20/25              │ │
│ │ Active buying signals, budget cycle alignment          │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ Rationale:                                                  │
│ Strong company fit and timing signals. Role authority is... │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ 3️⃣ Personalized Outreach                                    │
│ ───────────────────────────────────────────────────────────  │
│ Status: ✅ Success | Latency: 1,200ms | Tokens: 770        │
│ Model: grok-4-fast-reasoning | Cost: $0.020                │
│                                                             │
│ Channel: [Email ▼]  (dropdown: Email, LinkedIn DM)         │
│                                                             │
│ Subject:                                                    │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Helping Scaleway scale SDR efficiency with AI          │ │
│ └─────────────────────────────────────────────────────────┘ │
│ [Copy]                                                      │
│                                                             │
│ Body:                                                       │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Hi Marcus,                                              │ │
│ │                                                         │ │
│ │ I noticed Scaleway recently raised $45M and is         │ │
│ │ scaling your sales team. Congrats on the growth!       │ │
│ │                                                         │ │
│ │ We help Series C companies like yours automate         │ │
│ │ lead qualification and personalized outreach using AI. │ │
│ │ Teams see 40% faster response times and 2x more        │ │
│ │ qualified meetings.                                    │ │
│ │                                                         │ │
│ │ Would you be open to a 15-minute chat this week to     │ │
│ │ explore if this fits your roadmap?                     │ │
│ │                                                         │ │
│ │ Best,                                                   │ │
│ │ [Your Name]                                             │ │
│ └─────────────────────────────────────────────────────────┘ │
│ [Copy] [Edit] [Mark as Sent]                               │
│                                                             │
│ Personalization Signals Used:                              │
│ • Recent Series C funding ($45M)                            │
│ • Company growth phase (200+ employees)                     │
│ • Sales expansion focus from LinkedIn posts                 │
│ • AI/ML budget priority (from company blog)                 │
│                                                             │
│ CTA Variants:                                               │
│ • "15-minute chat this week"                                │
│ • "quick demo next Tuesday"                                 │
│ • "send you a one-pager"                                    │
└─────────────────────────────────────────────────────────────┘
```

#### Key Enhancements

1. **Run Metadata Row (Top):**
   - Chain-level summary (total latency, tokens, cost)
   - Model used
   - Overall status badge

2. **Per-Step Metadata:**
   - Each card (qualification, score, outreach) shows:
     - Status badge (Success / Repaired / Degraded / Failed)
     - Individual latency
     - Token counts (in + out)
     - Estimated cost
     - Model variant used

3. **Status Indicators:**
   - ✅ **Success** — Normal completion
   - ⚠️ **Repaired** — Schema validation failed, repair succeeded
   - 🔄 **Degraded** — Fallback template used (circuit breaker open)
   - ❌ **Failed** — Hard failure with retry button

### Tab 3: Activity Timeline

**Vertical timeline showing all lead events in reverse chronological order.**

```
┌─────────────────────────────────────────────────────────────┐
│ Activity Timeline                                           │
│ ───────────────────────────────────────────────────────────  │
│                                                             │
│ ◉ Outreach Generated                      Feb 13, 2:15pm   │
│   Generated personalized email outreach                     │
│   Model: grok-4-fast-reasoning | Tokens: 770 | Cost: $0.02 │
│   [Expand Details ▼]                                        │
│   │                                                         │
│   └─ (Expanded shows full payload JSON)                    │
│                                                             │
│ ◉ Lead Scored: 72/100                     Feb 13, 2:14pm   │
│   Qualification score calculated                            │
│   Model: grok-4-fast-reasoning | Latency: 980ms            │
│   [Expand Details ▼]                                        │
│                                                             │
│ ◉ Lead Qualified                          Feb 13, 2:14pm   │
│   AI qualification completed                                │
│   Status: Success | Fit signals: 3 | Risk flags: 2         │
│   [Expand Details ▼]                                        │
│                                                             │
│ ◉ Stage Changed: New → Qualified          Feb 12, 4:30pm   │
│   Manual stage update by user                               │
│                                                             │
│ ◉ Lead Created                            Jan 28, 9:15am   │
│   Source: Outbound                                          │
└─────────────────────────────────────────────────────────────┘
```

**Event Types:**
- Lead Created
- Lead Updated
- Stage Changed (with before/after)
- Grok Qualification (with status)
- Grok Score (with result)
- Grok Outreach (with status)
- Evaluation Run
- Degraded Mode Event (circuit breaker open)

---

## Page 3: Evaluation (`/eval`)

**Reference:** `04-evaluation.png`, `05-evaluation-detail.png`

### Layout Structure

```
┌─────────────────────────────────────────────────────────────┐
│ Model Evaluation                                            │
│ Benchmark Grok variants for SDR tasks                       │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Select Models                                           │ │
│ │ ☑ grok-3                                                │ │
│ │ ☑ grok-4-fast-reasoning                                 │ │
│ │ ☑ grok-4-fast-non-reasoning                             │ │
│ │                                                         │ │
│ │ 3 models selected | 4 test cases | 12 total runs       │ │
│ │                                    [Run Evaluation]     │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Summary Metrics                                         │ │
│ │ ─────────────────────────────────────────────────────   │ │
│ │ Pass Rate: 92% | Avg Relevance: 81 | Avg Latency: 1042ms │ │
│ │ Avg Tokens: 793 | Top Failure: Missing risk flags      │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Results Table                                           │ │
│ │ ───────────────────────────────────────────────────────  │ │
│ │ Case | Category | Model | Schema | Relevance | Latency │ │
│ │ ────────────────────────────────────────────────────────  │ │
│ │ Enterprise SaaS | Qualification | grok-3 | ✓ | 82 | ...│ │
│ │   Tokens: 620 / $0.0043 | Failure Tags: -- | [View]    │ │
│ │                                                         │ │
│ │ Enterprise SaaS | Qualification | grok-4-fast-r | ✓... │ │
│ │                                                         │ │
│ │ SMB Cold Outbound | Scoring | grok-3 | ✓ | 75 | 980ms  │ │
│ │   Tokens: 720 / $0.0038 | Tags: Low confidence | [View]│ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Recommendations                                         │ │
│ │ ───────────────────────────────────────────────────────  │ │
│ │ Best for Scoring: grok-4-fast-reasoning delivers the   │ │
│ │ highest relevance scores (avg 90+) with strong schema  │ │
│ │ compliance. Recommended for production scoring.        │ │
│ │                                                         │ │
│ │ Best for Outreach: grok-4-fast-reasoning also excels   │ │
│ │ at outreach generation with superior personalization.  │ │
│ │ grok-3 is a close second with slightly higher latency. │ │
│ │                                                         │ │
│ │ Cost Optimization: grok-4-fast-non-reasoning offers    │ │
│ │ 40-50% lower latency and cost, but with reduced       │ │
│ │ quality. Consider for high-volume, low-stakes use.    │ │
│ │                                                         │ │
│ │ Prompt Improvements:                                    │ │
│ │ 1. Add explicit "If information is missing, state it   │ │
│ │    clearly" to reduce hallucination rate               │ │
│ │ 2. Include 2-3 concrete personalization examples in    │ │
│ │    outreach prompts to reduce generic tone             │ │
│ │ 3. Add schema validation instructions to qualification │ │
│ │    prompt to improve missing field handling            │ │
│ └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Component Specifications

#### 1. Model Selector

```tsx
<Card>
  <CardHeader>
    <CardTitle>Select Models</CardTitle>
  </CardHeader>
  <CardContent>
    <div className="space-y-2">
      <Checkbox id="grok-3" checked>grok-3</Checkbox>
      <Checkbox id="grok-4-fast-r" checked>grok-4-fast-reasoning</Checkbox>
      <Checkbox id="grok-4-fast-nr" checked>grok-4-fast-non-reasoning</Checkbox>
    </div>
    <p className="text-sm text-gray-600 mt-4">
      3 models selected | 4 test cases | 12 total runs
    </p>
  </CardContent>
  <CardFooter>
    <Button>Run Evaluation</Button>
  </CardFooter>
</Card>
```

#### 2. Results Table

**Columns:**
1. **Case Name** — Test case identifier
2. **Category** — Qualification / Scoring / Outreach / Edge Case
3. **Model** — Grok variant used
4. **Schema** — ✓ Pass / ✗ Fail (validation)
5. **Relevance** — 0-100 score (manual rubric)
6. **Latency** — Milliseconds
7. **Tokens / Cost** — Token count and USD estimate
8. **Failure Tags** — Array of failure categories (chips)
9. **Actions** — [View] button to see output

**Row Expandable Details:**
- Full input JSON
- Full output JSON
- Reviewer notes textarea
- Failure tag picker

#### 3. View Output Modal (NEW Enhancement)

**Trigger:** Click [View] on any result row

```
┌─────────────────────────────────────────────────────────────┐
│ Case: Enterprise SaaS Lead | Model: grok-4-fast-reasoning  │
│ ───────────────────────────────────────────────────────────  │
│                                                             │
│ [Input] [Output] [Rubric] [Notes]   (Tabs)                 │
│                                                             │
│ INPUT JSON:                                                 │
│ {                                                           │
│   "lead": {                                                 │
│     "name": "Sarah Chen",                                   │
│     "company": "TechCorp",                                  │
│     "title": "VP of Engineering",                           │
│     ...                                                     │
│   }                                                         │
│ }                                                           │
│                                                             │
│ OUTPUT JSON:                                                │
│ {                                                           │
│   "summary": "Strong ICP fit...",                           │
│   "fit_signals": [...],                                     │
│   ...                                                       │
│ }                                                           │
│                                                             │
│ RUBRIC CHECKLIST:                                           │
│ ☑ Summary present and coherent                             │
│ ☑ Fit signals array (3+ items)                             │
│ ☐ Risk flags addressed (MISSING)                           │
│ ☑ Recommended next step provided                           │
│                                                             │
│ REVIEWER NOTES:                                             │
│ <Textarea>                                                  │
│ Missing risk flag analysis. Otherwise strong output.       │
│ </Textarea>                                                 │
│                                                             │
│ Failure Tags:                                               │
│ [Missing risk flags ✓] [Low specificity] [Hallucination]   │
│                                                             │
│                                    [Save Notes] [Close]     │
└─────────────────────────────────────────────────────────────┘
```

#### 4. Prompt Iteration Tracker (NEW Enhancement)

**Add above Recommendations card:**

```
┌─────────────────────────────────────────────────────────────┐
│ Prompt Version History                                      │
│ ───────────────────────────────────────────────────────────  │
│ Current: v3 (Feb 13, 2026)                                  │
│ [View All Versions ▼]                                       │
│                                                             │
│ Changes in v3:                                              │
│ • Added explicit missing info handling                      │
│ • Increased max_tokens for outreach (500 → 600)            │
│ • Added personalization examples                            │
└─────────────────────────────────────────────────────────────┘
```

---

## Page 4: Settings (`/settings`)

**Reference:** `03-settings.png`, `06-settings-rubric.png`

### Layout Structure

```
┌─────────────────────────────────────────────────────────────┐
│ Settings                                                    │
│ Configure pipeline stages, scoring rubric, and AI params   │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Active Config: v3                      [Publish Config] │ │
│ │ Last updated: Feb 13, 2026 by you     [Save Draft]     │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Pipeline Stages                                         │ │
│ │ ───────────────────────────────────────────────────────  │ │
│ │ Define stages leads move through. Drag to reorder.     │ │
│ │                                                         │ │
│ │ ≡ New                                  [▲] [▼] [✕]      │ │
│ │ ≡ Qualified                            [▲] [▼] [✕]      │ │
│ │ ≡ Outreach                             [▲] [▼] [✕]      │ │
│ │ ≡ Meeting                              [▲] [▼] [✕]      │ │
│ │ ≡ Closed                               [▲] [▼] [✕]      │ │
│ │                                                         │ │
│ │ [+ Add Stage]                                           │ │
│ │                                        [Save Stages]    │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Scoring Rubric                                          │ │
│ │ ───────────────────────────────────────────────────────  │ │
│ │ Define scoring weights and factors as JSON.            │ │
│ │                                                         │ │
│ │ <Code Editor with JSON validation>                     │ │
│ │ {                                                       │ │
│ │   "company_fit": {                                      │ │
│ │     "weight": 0.3,                                      │ │
│ │     "description": "ICP match..."                       │ │
│ │   },                                                    │ │
│ │   "role_authority": {                                   │ │
│ │     "weight": 0.25,                                     │ │
│ │     "description": "Decision-making..."                 │ │
│ │   },                                                    │ │
│ │   ...                                                   │ │
│ │ }                                                       │ │
│ │                                                         │ │
│ │ [Validate] [Reset to Default]          [Save Rubric]   │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Prompt / Token Limits                                   │ │
│ │ ───────────────────────────────────────────────────────  │ │
│ │ Configure max tokens per AI step and repair settings.  │ │
│ │                                                         │ │
│ │ Qualify - Max Tokens:    [━━━━━━━━░░] 1024             │ │
│ │ Score - Max Tokens:      [━━━━░░░░░░] 512              │ │
│ │ Outreach - Max Tokens:   [━━━━━━━━━━] 2048             │ │
│ │                                                         │ │
│ │ ☑ Enable response repair retry                         │ │
│ │   Automatically retry with corrective prompt if schema │ │
│ │   validation fails.                                     │ │
│ │                                                         │ │
│ │                                        [Save Settings]  │ │
│ └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Component Specifications

#### 1. Config Version Header (NEW)

```tsx
<Card className="mb-6">
  <CardContent className="flex justify-between items-center py-4">
    <div>
      <h3 className="font-semibold">Active Config: v3</h3>
      <p className="text-sm text-gray-600">
        Last updated: Feb 13, 2026 by you
      </p>
    </div>
    <div className="flex gap-2">
      <Button variant="outline">Save Draft</Button>
      <Button>Publish Config</Button>
    </div>
  </CardContent>
</Card>
```

**Behavior:**
- "Save Draft" stores changes without activating
- "Publish Config" activates changes and creates new version
- Version history accessible via dropdown

#### 2. Pipeline Stages Editor

**Features:**
- Drag handle (≡) for reordering
- Up/Down arrows for keyboard navigation
- Delete button (✕) for each stage
- "Add Stage" button at bottom
- Validation: minimum 2 stages required

#### 3. Scoring Rubric JSON Editor

**Features:**
- Syntax highlighting (use `react-codemirror` or similar)
- Real-time JSON validation
- Error highlighting on invalid JSON
- "Reset to Default" button loads factory defaults
- "Validate" button checks schema before saving

**Validation Rules:**
- Must be valid JSON
- Top-level keys must have `weight` and `description`
- Weights must sum to 1.0
- All weights must be 0-1 range

#### 4. Token Limit Sliders

```tsx
<div className="space-y-4">
  <div>
    <label className="text-sm font-medium">Qualify - Max Tokens</label>
    <Slider 
      min={100} 
      max={2000} 
      step={50} 
      defaultValue={[1024]}
    />
    <p className="text-sm text-gray-600">Current: 1024</p>
  </div>
  
  <div>
    <label className="text-sm font-medium">Score - Max Tokens</label>
    <Slider 
      min={100} 
      max={2000} 
      step={50} 
      defaultValue={[512]}
    />
    <p className="text-sm text-gray-600">Current: 512</p>
  </div>
  
  <div>
    <label className="text-sm font-medium">Outreach - Max Tokens</label>
    <Slider 
      min={100} 
      max={3000} 
      step={50} 
      defaultValue={[2048]}
    />
    <p className="text-sm text-gray-600">Current: 2048</p>
  </div>
  
  <div className="pt-4">
    <Checkbox id="repair">
      Enable response repair retry
    </Checkbox>
    <p className="text-sm text-gray-600 ml-6">
      Automatically retry with corrective prompt if schema validation fails.
    </p>
  </div>
</div>
```

---

## Responsive Design Breakpoints

### Desktop (≥1024px)
- Full 2-column layouts where specified
- Expanded table columns
- Side-by-side cards

### Tablet (768px - 1023px)
- Single column layouts
- Tables scroll horizontally
- Stacked cards

### Mobile (≤767px)
- Full single-column
- Tables switch to card-based views
- Bottom sheet navigation
- Floating action button for primary actions

---

## Loading States

### Skeleton Loaders

**Leads Table:**
```tsx
<TableRow>
  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
  <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
  <TableCell><Skeleton className="h-4 w-8" /></TableCell>
  <TableCell><Skeleton className="h-4 w-4 rounded-full" /></TableCell>
  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
</TableRow>
```

**AI Output Card (During Chain Execution):**
```tsx
<Card>
  <CardHeader>
    <Skeleton className="h-6 w-48" />
  </CardHeader>
  <CardContent>
    <div className="space-y-2">
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-4 w-4/6" />
    </div>
  </CardContent>
</Card>
```

### Progress Indicators

**AI Chain Execution:**
```tsx
<div className="space-y-4">
  <div className="flex items-center gap-3">
    <Loader2 className="animate-spin" />
    <div>
      <p className="font-medium">Running qualification...</p>
      <Progress value={33} className="w-48" />
    </div>
  </div>
</div>
```

**States:**
1. Qualifying (0-33%)
2. Scoring (33-66%)
3. Generating outreach (66-100%)

---

## Error States

### Inline Errors

**Form Validation:**
```tsx
<FormField>
  <Label>Email</Label>
  <Input type="email" className="border-red-500" />
  <FormMessage className="text-red-500">
    Please enter a valid email address
  </FormMessage>
</FormField>
```

### API Errors

**Toast Notification:**
```tsx
toast.error("Failed to qualify lead", {
  description: "Grok API returned an error. Please try again.",
  action: {
    label: "Retry",
    onClick: () => retryQualification()
  }
})
```

### Circuit Breaker Open

**Degraded Mode Banner (see Leads Dashboard section)**

---

## Component Inventory (shadcn/ui)

**Already Installed:**
- Button
- Card
- Input
- Label
- Sonner (toast)

**Need to Add:**
```bash
npx shadcn@latest add dialog
npx shadcn@latest add table
npx shadcn@latest add badge
npx shadcn@latest add tabs
npx shadcn@latest add select
npx shadcn@latest add form
npx shadcn@latest add alert
npx shadcn@latest add skeleton
npx shadcn@latest add progress
npx shadcn@latest add tooltip
npx shadcn@latest add checkbox
npx shadcn@latest add slider
npx shadcn@latest add textarea
```

---

## Assessment-Perfect Enhancements Summary

### 1. Resilience Visibility ✅
- Degraded mode banner with circuit breaker status
- "Retry Now" and "View Error Details" actions
- AI status column in leads table (✅/⚠️/⛔)

### 2. Cost & Token Transparency ✅
- Per-step metadata (tokens, latency, cost)
- Chain-level summary on Lead Detail
- Token limit configuration in Settings

### 3. Operational Intelligence ✅
- "Last AI run" metadata in leads table
- Run status in tooltips (model + timestamp)
- Activity timeline captures all operations

### 4. Configuration Runtime Control ✅
- Config version tracking (v1, v2, v3...)
- "Publish Config" vs "Save Draft" workflow
- Clear "Active Config" indicator

### 5. Evaluation Depth ✅
- Qualitative failure notes in modal
- Reviewer note textarea per case
- Prompt iteration history tracker
- Comprehensive recommendations section

### 6. Meeting Coordination (No Scope Creep) ✅
- Mock meeting email generation
- Time slot suggestions (no real calendar)
- Simple "Generate Meeting Email" button

---

## Implementation Priority

### Phase 1 (Core Demo Flow)
1. Leads Dashboard with table
2. Lead Detail (Overview + AI Outputs tabs)
3. Add Lead dialog
4. AI chain execution with loading states

### Phase 2 (Production Signals)
5. Degraded mode banner + circuit breaker UI
6. AI status column with tooltips
7. Per-step metadata display
8. Activity timeline

### Phase 3 (Evaluation & Config)
9. Evaluation page with results table
10. View Output modal with rubric
11. Settings page (stages + rubric + tokens)
12. Config versioning UI

### Phase 4 (Polish)
13. Meeting coordination mock
14. Prompt iteration tracker
15. Responsive breakpoints
16. Final UX polish

---

**End of UI Guide**

*For implementation details, refer to `/ProjectDocs/contexts/projectContext.md`*  
*For technical patterns, refer to `.cursor/rules/nextjs-supabase-standards.mdc`*
