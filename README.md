# ✈️ SkyVoyage — Flight Management Web App

<div align="center">

A responsive, production-grade **Flight Management Web Application** where passengers can search flights, select seats interactively with real-time updates, book flights, and manage their bookings with rescheduling & cancellation capabilities.

![Next.js](https://img.shields.io/badge/Next.js_16-black?style=for-the-badge&logo=nextdotjs&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-443E38?style=for-the-badge&logo=react&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

</div>

---

## 📸 Screenshots

| Home / Search | Flight Results | Seat Selection |
|:---:|:---:|:---:|
| Search flights by origin, destination, date & passengers | Browse available flights with price & duration | Interactive aircraft seat map with class zones |

| Passenger Details | Booking Confirmed | My Bookings |
|:---:|:---:|:---:|
| Collect passenger name, passport & nationality | PNR code generation & booking summary | Manage, reschedule or cancel bookings |

---

## ✅ Features Completed

### Task 01 — Flight Search & Booking Flow
- 🔍 **Search page** with origin, destination, date, and passenger count filters
- 📋 **Results page** listing matching flights with price, duration, and class options
- 📝 **Booking form** collecting passenger details (name, passport number, nationality, DOB)
- 🎫 **Confirmation page** showing the generated **PNR code**, flight details, and seat assignment
- 🔒 Supabase **server-side client** in middleware — only the anon key is exposed
- ⚡ Seat availability validated via **RPC seat-lock function** (with direct insert fallback)
- 📅 Smart date fallback — shows flights on alternate dates when no exact match exists

### Task 02 — Interactive Seat Selection
- 🛩️ Visual aircraft **cabin grid** (rows × columns) with realistic layout
- 🎨 **Color-coded seats**: available (green) / selected (blue) / occupied (red)
- ✨ **First, Business, Economy class zones** with clear visual separation and different seat sizes
- 📡 **Supabase Realtime** subscription — seats booked by other users update **live without page refresh**
- 💬 **Tooltips** on hover showing class type and extra fee for each seat
- 📱 Scrollable and **touch-friendly** on mobile devices

### Task 03 — Rescheduling & Cancellation
- 📖 **My Bookings** page listing all bookings with status badges (`confirmed` / `rescheduled` / `cancelled`)
- 🔄 **Reschedule**: pick alternative flight on same route → records in `reschedules` table, updates `flight_id`, charges fee if more expensive
- ❌ **Cancel**: atomically updates booking status to cancelled and frees the seat via **Supabase RPC**
- ⏰ **2-hour rule enforced at DB level**: cancellations within 2 hours of departure are blocked by both the RPC and a database trigger
- ⚠️ **Confirmation dialog** shown before any destructive action

### Task 04 — Zustand Store with Persist
- 📦 **`useFlightStore`**: active search query, selected flight, selected seat, booking step, passenger form data
- 💾 **`persist` middleware** saves search query and in-progress booking so users can **resume after closing the tab**
- 🔐 **`partialize`** excludes sensitive fields (passport numbers) from localStorage — **never persisted locally**
- 👤 **`useUserStore`**: Supabase auth session and cached bookings — persists only the session token
- ⚡ **Optimistic seat selection**: seat marked as selected in store before the Supabase write confirms
- 🧹 **Store reset** action triggered on booking cancellation or logout

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend & API** | Next.js 16 (App Router) |
| **Database & Auth** | Supabase (PostgreSQL + Auth + Realtime) |
| **State Management** | Zustand with `persist` middleware |
| **Styling** | Tailwind CSS v4 |
| **Language** | TypeScript (strict, no `any`) |
| **Date Handling** | date-fns |

---

## 🗄️ Database Schema

### Tables

| Table | Key Columns |
|-------|-------------|
| `flights` | `id`, `flight_no`, `origin`, `destination`, `departs_at`, `arrives_at`, `aircraft_type`, `status`, `base_price` |
| `seats` | `id`, `flight_id`, `seat_number`, `class` (economy/business/first), `is_available`, `extra_fee` |
| `bookings` | `id`, `user_id`, `flight_id`, `seat_id`, `status`, `booked_at`, `total_price`, `pnr_code` |
| `passengers` | `id`, `booking_id`, `full_name`, `passport_no`, `nationality`, `dob` |
| `reschedules` | `id`, `booking_id`, `old_flight_id`, `new_flight_id`, `requested_at`, `fee_charged` |

### Security (Row Level Security)

- **RLS enabled** on all 5 tables
- `flights` & `seats` → readable by everyone (public data)
- `bookings`, `passengers`, `reschedules` → scoped to `auth.uid() = user_id`
- Authenticated users can update seats (for booking/cancellation)

### RPC Functions (Atomic Operations)

| Function | Purpose |
|----------|---------|
| `reserve_seat()` | Atomically locks seat with `SELECT FOR UPDATE`, marks as unavailable, creates booking + passenger. **Prevents double-booking race conditions.** |
| `cancel_booking()` | Atomically cancels booking and frees seat. **Enforces 2-hour departure rule.** |
| `reschedule_booking()` | Atomically frees old seat, books new seat, updates booking, records reschedule with fee. |

### DB Trigger

- `trg_check_cancellation_time` — Additional safety net that rejects cancellation status changes within 2 hours of departure at the database level.

### Realtime

- `seats` table is added to `supabase_realtime` publication for live seat map updates across browser sessions.

---

## 🏗️ Zustand Store Architecture

### `useFlightStore` (persisted to localStorage)

```typescript
{
  searchQuery: { origin, destination, date, passengers }
  selectedFlight: Flight | null
  selectedSeat: Seat | null
  currentStep: 'search' | 'results' | 'seats' | 'passenger-details' | 'confirmation'
  passengerForms: PassengerFormData[]  // ⚠️ passport_no EXCLUDED via partialize
  confirmedBookingId: string | null
  confirmedPnr: string | null
}
```

**Partialize config**: `passport_no` is always set to an empty string before persisting to localStorage, ensuring **sensitive data is never stored in the browser**.

### `useUserStore` (persisted to localStorage)

```typescript
{
  user: { id, email } | null   // Only id and email persisted
  cachedBookings: Booking[]     // NOT persisted (fetched fresh)
  isLoading: boolean            // NOT persisted
}
```

**Reset behavior**: Both stores are reset on logout (via `AuthProvider` listening to `onAuthStateChange`) and on booking cancellation.

---

## 🚀 Local Setup

### Prerequisites

- **Node.js** 18+
- **npm**
- A **Supabase** project — [create one free](https://supabase.com)

### Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/YOUR_USERNAME/flight-manager.git
   cd flight-manager
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Fill in your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

4. **Set up the database**

   Run the following SQL files **in order** in your Supabase SQL Editor (Dashboard → SQL Editor → New Query):

   | Order | File | What it does |
   |-------|------|-------------|
   | 1 | `supabase/migrations/001_create_tables.sql` | Creates all 5 tables with indexes |
   | 2 | `supabase/migrations/002_rls_policies.sql` | Enables RLS on all tables |
   | 3 | `supabase/fix_rls.sql` | Creates all RLS policies (SELECT, INSERT, UPDATE) |
   | 4 | `supabase/migrations/003_rpc_functions.sql` | Creates RPC functions, trigger & enables Realtime |
   | 5 | `supabase/seed_one_click.sql` | Seeds 8 flights, 816 seats across 4 routes |

5. **Create a test user**

   In Supabase Dashboard → Authentication → Users → **Add User**:
   - Email: `test@flightmanager.com`
   - Password: `Test@12345`

6. **Run the development server**
   ```bash
   npm run dev
   ```
   Open **[http://localhost:3000](http://localhost:3000)** 🎉

### Test Credentials

| Field | Value |
|-------|-------|
| Email | `test@flightmanager.com` |
| Password | `Test@12345` |

---

## 📁 Project Structure

```
flight-manager/
├── src/
│   ├── app/
│   │   ├── auth/
│   │   │   ├── callback/route.ts        # OAuth callback handler
│   │   │   ├── login/page.tsx           # Sign in page
│   │   │   └── signup/page.tsx          # Sign up page
│   │   ├── booking/
│   │   │   ├── confirmation/page.tsx    # Booking confirmed + PNR
│   │   │   ├── details/page.tsx         # Passenger details form
│   │   │   └── seats/page.tsx           # Interactive seat selection
│   │   ├── bookings/page.tsx            # My Bookings (cancel/reschedule)
│   │   ├── flights/page.tsx             # Search results
│   │   ├── api/seed/route.ts            # Database seed endpoint
│   │   ├── globals.css                  # Design system & animations
│   │   ├── layout.tsx                   # Root layout + auth provider
│   │   └── page.tsx                     # Home / Flight search
│   ├── components/
│   │   ├── AuthProvider.tsx             # Syncs Supabase auth → Zustand
│   │   ├── ConfirmDialog.tsx            # Reusable confirmation modal
│   │   ├── Navbar.tsx                   # Responsive navigation bar
│   │   ├── RescheduleModal.tsx          # Flight reschedule flow
│   │   └── SeatMap.tsx                  # Visual aircraft seat map
│   ├── lib/supabase/
│   │   ├── client.ts                    # Browser Supabase client
│   │   ├── middleware.ts                # Session management helper
│   │   └── server.ts                    # Server Supabase client
│   ├── store/
│   │   ├── useFlightStore.ts            # Flight/booking state (persisted)
│   │   └── useUserStore.ts              # User/auth state (persisted)
│   ├── types/
│   │   └── database.ts                  # TypeScript types + airport data
│   └── middleware.ts                    # Next.js route protection
├── supabase/
│   ├── migrations/
│   │   ├── 001_create_tables.sql        # Schema creation
│   │   ├── 002_rls_policies.sql         # Enable RLS
│   │   └── 003_rpc_functions.sql        # RPC + triggers + Realtime
│   ├── fix_rls.sql                      # Complete RLS policies
│   ├── seed.sql                         # Raw seed data
│   └── seed_one_click.sql               # One-click seed script
├── .env.example                         # Environment variable template
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🎨 Design Decisions

- **Dark glassmorphism UI** with gradient accents for a premium airline booking experience
- **Tailwind CSS v4** with custom theme tokens (`--color-primary-*`, `--color-surface-*`) for consistent design
- **No `any` types** — full TypeScript strict mode throughout
- **Server-side middleware** for session management and route protection
- **Atomic DB operations** via RPC functions to prevent race conditions in seat booking
- **Supabase Realtime** for collaborative seat selection — multiple users see live seat updates
- **Responsive design** — optimized for mobile, tablet, and desktop
- **Zustand persist with partialize** — bookmark-style state recovery without leaking sensitive data

---

## 📝 Trade-offs & What I'd Do Differently

| Area | Current State | Improvement |
|------|--------------|-------------|
| **Multi-passenger** | 1 passenger per booking | Dynamic form fields for multiple passengers |
| **Payments** | No payment integration | Stripe/Razorpay for production payment flow |
| **Notifications** | None | Email confirmations via Supabase Edge Functions |
| **Admin Panel** | None | Flight management dashboard for operators |
| **Testing** | Manual testing | Playwright E2E tests for the full booking flow |
| **PWA** | Not implemented (Task 5 — bonus) | `next-pwa` with offline caching for My Bookings |

---

## 📄 Submission Checklist

- [x] Public GitHub repository with descriptive commit history
- [x] `.env.example` with all Supabase environment variables listed
- [x] Supabase migration SQL files in `/supabase/migrations`
- [x] Seed script with flights, seats, and test user account
- [x] README with local setup steps, Supabase project config, and Zustand store explanation
- [ ] Deployed preview link (Vercel) — *optional*
- [ ] Lighthouse PWA screenshot — *Task 5 bonus, not implemented*

---

## 📜 License

MIT

---

<div align="center">
  <p>Built with ❤️ using Next.js, Supabase & Zustand</p>
</div>
