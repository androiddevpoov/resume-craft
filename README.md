# Resume Builder

A full-stack resume builder with live preview, PDF export, and an admin panel. Built on React + TypeScript + Tailwind CSS with TanStack Start (SSR) and Lovable Cloud (Supabase) for auth and database.

---

## Features

- Email/password authentication with persistent sessions
- Protected routes (user) and admin-only routes (role-based)
- Multi-section resume editor (Personal, Summary, Skills, Experience, Projects, Achievements, Education)
- Debounced autosave (1s) per section
- Live preview that matches the exported PDF pixel-for-pixel
- PDF export via `html2canvas` + `jsPDF` with A4 pagination
- ATS score panel (summary, metrics in bullets, skill grouping, links, date formatting)
- Admin dashboard: total users, total resumes, exports, per-user resume viewer
- Profile strength indicator on the dashboard

---

## Tech Stack

| Layer        | Tech                                                      |
| ------------ | --------------------------------------------------------- |
| Frontend     | React 19, TypeScript, Tailwind CSS v4, shadcn/ui          |
| Routing/SSR  | TanStack Start + TanStack Router (file-based routing)     |
| Build        | Vite 7, Cloudflare Workers runtime                        |
| Backend      | Lovable Cloud (Supabase: Postgres, Auth, RLS)             |
| PDF export   | `html2canvas` + `jspdf`                                   |
| Drag & drop  | `@dnd-kit/core`, `@dnd-kit/sortable`                      |
| Validation   | Zod + react-hook-form                                     |
| Package mgr  | Bun                                                       |

---

## Prerequisites

- **Bun** ≥ 1.1 (install: <https://bun.sh>)
- A **Lovable Cloud** project (Supabase is auto-provisioned — no manual setup)
- Modern browser for the preview

---

## Setup

```bash
# 1. Install dependencies
bun install

# 2. Start the dev server
bun run dev
```

The app runs at the URL printed by Vite (typically `http://localhost:8080`).

---

## Environment Variables

The `.env` file is auto-managed by Lovable Cloud — **do not edit it manually**. The following variables are injected:

| Variable                          | Where used      | Purpose                                      |
| --------------------------------- | --------------- | -------------------------------------------- |
| `VITE_SUPABASE_URL`               | Browser         | Supabase project URL                         |
| `VITE_SUPABASE_PUBLISHABLE_KEY`   | Browser         | Public anon key (RLS applies)                |
| `VITE_SUPABASE_PROJECT_ID`        | Browser         | Project reference                            |
| `SUPABASE_URL`                    | Server          | Supabase URL for server functions            |
| `SUPABASE_PUBLISHABLE_KEY`        | Server          | Public key for server-side use               |
| `SUPABASE_SERVICE_ROLE_KEY`       | Server (secret) | Admin client (bypasses RLS) — never exposed  |

---

## Database

Schema is defined in `supabase/migrations/`. Tables:

- `profiles` — basic user info (auto-created on signup)
- `user_roles` — role assignment (`admin` / `user`) checked via `has_role()`
- `resumes` — top-level resume record
- `resume_skills`, `resume_experience`, `resume_projects`, `resume_achievements`, `resume_education` — child sections

**Security:** Row Level Security is enabled on every table. Users can CRUD only their own data; admins can read everything via the security-definer `has_role()` function. A `handle_new_user()` trigger auto-creates a profile, `user` role, and starter resume on signup.

---

## Project Structure

```
src/
├── routes/                  # File-based routes (TanStack Router)
│   ├── __root.tsx           # Root layout (AuthProvider, Toaster)
│   ├── index.tsx            # Dashboard
│   ├── auth.tsx             # Sign in / Sign up
│   ├── editor.tsx           # Multi-section editor + preview
│   ├── preview.tsx          # Full-page preview + PDF export
│   └── admin/               # Admin dashboard, users, resume viewer
├── components/
│   ├── ResumePreview.tsx    # Shared preview/PDF renderer
│   └── ui/                  # shadcn/ui primitives
├── lib/
│   ├── auth.tsx             # AuthProvider, useRequireAuth, useRequireAdmin
│   ├── resume.ts            # Data fetching, ATS checks, profile strength
│   ├── pdf.ts               # html2canvas + jsPDF export
│   ├── sample.ts            # Placeholder ghost text
│   └── browser-supabase.ts  # Lazy client loader (SSR-safe)
├── integrations/supabase/   # AUTO-GENERATED — do not edit
└── styles.css               # Tailwind v4 + design tokens
supabase/migrations/         # SQL migrations
```

---

## Common Commands

```bash
bun install         # Install dependencies
bun run dev         # Start dev server (Vite + SSR)
bun add <pkg>       # Add a dependency
```

> Builds and typechecks run automatically — you don't need to invoke `tsc` or `vite build` manually.

---

## Creating the First Admin

New signups get the `user` role by default. To grant admin access, run this SQL via the Lovable Cloud backend:

```sql
INSERT INTO public.user_roles (user_id, role)
VALUES ('<auth-user-id>', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;
```

The admin panel becomes available at `/admin` after the next sign-in.

---

## PDF Export

Export is triggered from `/preview` (or `/admin/resume/:id` for admins). The `ResumePreview` DOM node is snapshotted with `html2canvas`, sliced into A4 pages, and written via `jsPDF`. Filename pattern: `FirstName_LastName_Resume.pdf`.

---

## Notes

- **Never edit** `src/integrations/supabase/client.ts`, `client.server.ts`, `auth-middleware.ts`, `auth-attacher.ts`, `types.ts`, or `.env` — they are regenerated by Lovable Cloud.
- Supabase access from the browser goes through `getSupabaseClient()` in `src/lib/browser-supabase.ts` (lazy import to stay SSR-safe on Cloudflare Workers).
- For server-side logic, use TanStack `createServerFn` rather than Supabase Edge Functions.

---

## License

MIT
