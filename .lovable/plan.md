# Resume Builder — Implementation Plan

A full-stack resume builder using React + TypeScript + Tailwind on the frontend and Lovable Cloud (Supabase under the hood) for auth, database, and role management. PDF export via html2canvas + jsPDF so the export matches the on-screen preview pixel-for-pixel.

## 1. Backend (Lovable Cloud)

Enable Lovable Cloud, then create the schema via migration:

- `profiles` — id (FK auth.users), full_name, email, phone, linkedin_url, github_url, portfolio_url, location, timestamps. Auto-created via `handle_new_user` trigger on signup.
- `user_roles` — separate table with `app_role` enum (`admin`, `user`). Security-definer `has_role()` function (avoids recursive RLS). All admin checks go through this — never trust client state.
- `resumes` — id, user_id, title, is_active, summary, timestamps.
- `resume_skills` — resume_id, category, skill_name, sort_order.
- `resume_experience` — company, role, location, start_date, end_date, is_current, bullets text[].
- `resume_projects` — name, tech_stack, dates, is_current, bullets text[].
- `resume_achievements` — title, date, link_url, bullets text[].
- `resume_education` — institution, degree, field, start_year, end_year, location.

RLS on every table: users can CRUD their own rows; admins can SELECT all rows via `has_role(auth.uid(), 'admin')`.

## 2. Auth

- Email/password signup + login (Supabase Auth, `emailRedirectTo: window.location.origin`).
- Session via `onAuthStateChange` listener set up before `getSession()`.
- `ProtectedRoute` wrapper redirects unauthenticated users to `/auth`.
- `AdminRoute` wrapper additionally checks `has_role`.
- Auto-confirm email enabled for smoother testing.

## 3. Routes

```text
/auth              Login + Signup tabs
/                  Dashboard (My Resume card, stats, profile strength)
/editor            Multi-section editor + live preview
/preview           Full-screen preview + Export PDF
/admin             Admin dashboard (stats)
/admin/users       Users table + View Resume action
/admin/resume/:id  Admin view of any user's resume
```

## 4. Editor

Left sidebar tabs: Personal Info, Summary, Skills, Experience, Projects, Achievements, Education. Right panel: live `<ResumePreview />` always in sync with form state.

- Form state held in a `useResume` hook backed by react-hook-form per section.
- Debounced (1s) autosave per section to its respective table; toast on save/error.
- Skills: dynamic categories with reorderable chips (dnd-kit).
- Experience / Projects / Achievements / Education: repeatable cards with add/remove + bullet arrays. "Present" toggle disables end-date input.
- Empty-state illustrations and skeleton loaders.
- Placeholder/ghost text seeded from the Poovarasan J sample (shown as `placeholder=`, not persisted).

## 5. Live Preview + PDF Export

Single `<ResumePreview />` component that renders the exact spec layout (header with contact line, ALL CAPS section titles with full-width rule, bold company / right-aligned dates, • bullets, grouped skills inline). Used for both on-screen preview and PDF capture.

PDF export:
- `html2canvas` snapshot of the preview root, sliced into A4 pages with `jsPDF` (auto page-break).
- Filename: `${FirstName}_${LastName}_Resume.pdf`.

## 6. Admin Panel

- Dashboard metrics: total users, total resumes, exports today (exports tracked via a lightweight `resume_exports` log table inserted on each export).
- Users table with last-active, joined-date, View Resume button.
- Resume view reuses `<ResumePreview />` with an Export PDF button.

## 7. ATS Score Panel

Sidebar checklist on the editor: summary present, ≥1 bullet contains a digit (metric), ≥2 skill categories, GitHub or portfolio set, all experience dates have month+year. Score X/5 with progress bar.

## 8. UI/UX

- Clean minimal Tailwind design, white bg, subtle borders, semantic tokens in `index.css`.
- Desktop: editor + preview side-by-side. Mobile: tab toggle between Edit / Preview.
- Toasts (sonner) for save success/errors.
- Loading skeletons + empty states throughout.

## Technical notes

- Roles enforced server-side only via `user_roles` + `has_role()` — never via client storage.
- All inputs validated with zod (lengths, URL format, email).
- Bullets stored as `text[]` in Postgres; edited as repeatable rows in the UI.
- Drag-and-drop with `@dnd-kit/core` + `@dnd-kit/sortable`.
- PDF: `html2canvas` + `jspdf` (chosen over `@react-pdf/renderer` so the preview and export share one DOM and stay visually identical).

Approve and I'll build it end-to-end.