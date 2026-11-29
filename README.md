# ShopVerse Frontend (`EcommerceUI`)

Modern, production-grade e-commerce frontend for the ShopVerse microservices platform.

Built with **React 19**, **TypeScript (Strict Mode)**, **Vite 6**, **Tailwind CSS**, **Radix UI Primitives (shadcn/ui style)**, **Lucide Icons**, and **Motion**.

---

## 1. Architecture & Canonical Roadmap (F1–F8)

ShopVerse Frontend connects exclusively through the Spring Cloud Gateway (`http://localhost:8080`), adhering to RS256 asymmetric authentication, HttpOnly cookie rotation, and strict microservice isolation.

| Package | Name | Scope | Status |
|:---:|:---|:---|:---:|
| **F1** | **Foundation & Landing Page** | Toolchain, Design System, Themes, Base Customer Shell, Landing Page | **COMPLETED** |
| **F2** | **Authentication & Session** | RS256 In-memory Access Token, HttpOnly Cookie Refresh, Route Guards, UserMenu, Split Auth Layout | **COMPLETED** |
| **F3** | **Product Catalog & Search** | Catalog Grid, Scoped Search, Category Filters, Product Detail Page, Neutral SVG Theme Visuals | **COMPLETED** |
| **F4** | **Cart & Stock Resilience (F4.1–F4.6)** | Cart API DTOs, Query Lifecycle, Slide-over Drawer, Full Cart Page, Unavailable Item Resilience, Storefront Integration & Quality Gate (33 tests) | **COMPLETED** |
| **F5** | **Checkout, Price Consent & Saga Order (F5.1–F5.7)** | Multi-step Checkout, Zod Address Validation, Idempotent Saga Order Creation, B7.1 Price-Change Consent, 5-min Countdown Timer, Confirmation Page | **COMPLETED** |
| **F6** | **Payment & Receipts (F6.1–F6.6)** | Mock Payment Gateway Interceptor, Razorpay Test Modal, Signature Verification, Transaction Receipts | **COMPLETED** |
| **F7** | **Address Book, Orders & Tracking (F7)** | Saved Address Book (`/account/addresses`), Checkout Address Selection & Snapshots, Paginated Order History, Order Details, Pre-Dispatch Cancellation, 6-Stage Shipment Stepper | **COMPLETED** |
| **F8** | **Admin Operations Portal (F8)** | Restricted Admin Dashboard, User & Product Catalog Management, Orders, Payments, Shipments, Health, Audit, AI Operations & Knowledge Base pages (`src/pages/admin/`) | **COMPLETED** |
| **AI** | **AI Shopping Assistant** | Storefront `AIChatWidget`, `AIChatPanel`, `AIChatSidebar`, `AIChatProductCard`, and `AISuggestedPrompts` (`src/features/ai-chat/`) | **COMPLETED** |

> **Implementation & Testing Note:** Unit and component test coverage (62 test files in `src/test/` using Vitest + React Testing Library) is implemented across storefront, auth, checkout, payment, shipment, AI chat, and admin modules. While `@playwright/test` is listed in `devDependencies`, Playwright E2E test scripts and specs are not yet configured in this repository.

---

## 2. Technology Stack & Installed Versions

| Category | Technology | Installed Version | Purpose |
|---|---|:---:|---|
| **Core Framework** | React | `19.0.0` | Modern UI library with Concurrent Features |
| **Language** | TypeScript | `5.7.2` | Strict mode typing (`noImplicitAny: true`, `strictNullChecks: true`) |
| **Build Toolchain** | Vite | `6.0.3` | ESM dev server and optimized Rollup production builds |
| **Styling & Tokens** | Tailwind CSS | `3.4.16` | Utility-first styling with semantic CSS variables |
| **Component Primitives** | Radix UI / shadcn | `@radix-ui/react-*` | Accessible headless primitives (Dialog, DropdownMenu, Tooltip) |
| **Icons** | Lucide React | `0.468.0` | Consistent vector iconography |
| **Animations** | Motion (Framer Motion) | `11.15.0` | Micro-interactions, hover lifts, reduced-motion compliance |
| **Routing** | React Router | `7.0.2` | Single-page client routing with nested layouts |
| **HTTP Client** | Axios | `1.7.9` | Centralized client targeting Gateway port 8080 |
| **Server State** | TanStack Query | `5.62.7` | Asynchronous cache, background fetching & invalidation |
| **Forms & Validation** | React Hook Form + Zod | `7.54.1` / `3.24.1` | High-performance uncontrolled form validation |
| **Toasts** | Sonner | `1.7.1` | Non-blocking, accessible toast notifications |
| **Unit & Component Testing**| Vitest + RTL | `2.1.8` / `16.1.0` | Fast unit & DOM component testing |

---

## 3. Design System & Theme Tokens

### Brand Palette
- **Primary Indigo:** `#6366F1`
- **Violet:** `#8B5CF6`
- **Cyan:** `#06B6D4`
- **Pink Accent:** `#EC4899`
- **Success:** `#10B981`
- **Warning:** `#F59E0B`
- **Error:** `#EF4444`

### Semantic Themes
- **Light Theme:**
  - Background: `#F8FAFC`
  - Surface (Card/Popover): `#FFFFFF`
  - Primary Text: `#111827`
  - Secondary Text: `#64748B`
  - Border: `#E2E8F0`
- **Dark Theme:**
  - Background: `#0B1020`
  - Surface: `#151C2E`
  - Elevated Surface: `#1C263A`
  - Primary Text: `#F8FAFC`
  - Secondary Text: `#A6B1C5`
  - Border: `#293449`

Themes are managed via `ThemeProvider` (`light`, `dark`, or `system`), persisted in `localStorage`, and applied to `document.documentElement` without theme flashing. Components use semantic utility classes (`bg-background`, `text-foreground`, `bg-card`, `border-border`, `bg-primary`) rather than hardcoded colors.

---

## 4. Getting Started

### Prerequisites
- Node.js `v20.x` or higher
- npm `v10.x` or higher

### Install Dependencies
```bash
npm install
```

### Start Development Server
```bash
npm run dev
```
The application will be accessible at: `http://localhost:5173`.

### Run Unit & Component Tests
```bash
npm run test:run
```

### Run Strict TypeScript Type Check
```bash
npm run typecheck
```

### Compile Production Build
```bash
npm run build
```

---

## 5. Gateway & Backend Integration Invariants

- **Single Gateway Entry Point:** All frontend API calls target `http://localhost:8080`.
- **Zero Microservice Direct Calls:** Microservice ports `8081`–`8086` are never directly addressed.
- **Backend Authority:** Pricing, inventory reservations, order status transitions, and payments are authoritative on the backend.
- **Zero Invented Contracts:** All API payloads and responses match the frozen [`docs/FRONTEND_API_CONTRACT.md`](docs/FRONTEND_API_CONTRACT.md).
