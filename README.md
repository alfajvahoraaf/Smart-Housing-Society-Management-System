# Smart Housing Society Management System

A full-stack, responsive web application for residential housing societies, built with **React 19 (Vite)**, **Core PHP 8+ (REST API)**, and **MySQL / MariaDB (PDO)**.

---

## Key Features by Role

### 1. Administrator
- **Executive Dashboard**: Live metrics (occupied vs. vacant flats, active residents, monthly collections, open complaints, visitors inside) with interactive Recharts visualizations.
- **Resident & Family Directory**: Add, update, search, filter, and deactivate residents (auto-deactivating linked user accounts) with flat linking and family member records.
- **Flats & Buildings Management**: Manage building blocks, wings, floors, flat types (`1BHK`/`2BHK`/`3BHK`/`4BHK`/`Penthouse`), area (sq. ft.), and parking slot allocations.
- **Staff Directory**: Manage maintenance workers, security guards, and facility staff with role, department, and salary tracking.
- **Maintenance Billing & Automated Penalties**:
  - Batch generate monthly bills using **Uniform**, **By Flat Type**, or **By Area (sq. ft. × rate)** calculation modes.
  - One-click **"Apply Late Penalties"** button plus a CLI cron script (`backend/cron/apply-late-penalties.php`) to mark past-due bills `overdue` and apply late fees from settings.
  - Export bills to CSV.
- **Payments, Receipts & Expense Ledger**:
  - Record partial/full payments with printable receipt numbers.
  - Track society expenses (electricity, water, lift AMC, security, salaries, vendor bills) and view **Income vs. Expense / Net Balance**.
- **Complaints & Helpdesk**: Ticket lifecycle (`pending` → `in_progress` → `resolved` / `rejected`), staff assignment, and activity timeline updates.
- **Notices, Events & Polls**: Publish prioritized circulars, schedule community events, and run **digital polls with 1-vote-per-flat enforcement**.
- **Amenities & Bookings**: Manage shared facilities (clubhouse, banquet hall, sports courts) and approve/reject resident bookings with slot-overlap validation.
- **Community & Gate Hub**: Manage gate **parcels**, **domestic help**, **vehicles & parking stickers**, **document vault** (PDF/image uploads), **verified service vendor directory**, and **classifieds**.
- **Reports & Settings**: Annual revenue, expense, and complaint analytics with CSV export and print view; configurable society settings.

---

### 2. Resident
- **Portal Dashboard & Emergency SOS**: View dues, open complaints, notices, upcoming events, and trigger an **Emergency SOS alert** (Medical, Fire, Security, Lift) to Security & Admins.
- **Maintenance Bills & Online Gateway Checkout**: View invoices, pay online via **Razorpay / Signed Sandbox Gateway** with HMAC-SHA256 verification, and print receipts.
- **Complaints & Helpdesk**: Submit maintenance requests with priority tags and track real-time staff updates.
- **Visitor Pre-Approval & Gate Services**: Pre-approve expected guests/deliveries, track parcels at the gate, and register domestic help.
- **Amenities, Polls & Community Hub**: Book amenities, vote in society polls (1 vote per flat), register vehicles, view/upload flat documents, browse verified local vendors, and post buy/sell/rent classifieds.
- **Profile & Family Self-Service**: Manage family members, view flat allocation, and update login password.

---

### 3. Security Guard
- **Gate Console Dashboard**: Live counter of visitors inside and entries today, **Active SOS Emergency Alerts** banner, and **1-Click Check-In for Pre-Approved Visitors**.
- **Visitor Check-In & Check-Out**: Register walk-in visitors (auto-notifying the destination flat resident) and check out departing visitors.
- **Gate Hub**: Log and mark **parcels** collected, toggle **domestic help** entry/exit, look up registered **vehicles & parking stickers**, and view the **flats directory** & **visitor history**.

---

## Tech Stack

- **Frontend**: React 19, Vite 8, React Router DOM 7, Axios, Recharts, Lucide React, Custom CSS
- **Backend**: Core PHP 8+ REST API, PHP Sessions (`HttpOnly`, `SameSite=Lax`), PDO prepared statements, HMAC-SHA256 payment signature verification
- **Database**: MySQL / MariaDB (InnoDB, `utf8mb4`, 29 relational tables)

---

## Demo Login Credentials

All demo accounts use password: **`Admin@123`** (1-click demo buttons are also on the login screen):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@sunriseheights.in` | `Admin@123` |
| **Resident** | `rajesh.kumar@email.com` | `Admin@123` |
| **Security Guard** | `ravi.guard@sunriseheights.in` | `Admin@123` |

---

## Setup & Installation

### Prerequisites
- **PHP 8.0+** and **MySQL / MariaDB** (e.g., [XAMPP](https://www.apachefriends.org/))
- **Node.js 18+** & **npm**

### 1. Clone the Repository
```bash
git clone <your-github-repo-url>
cd Society_Project
```

### 2. Database Setup
Start **MySQL** in XAMPP, then import the schema and seed data:
```bash
C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql
C:\xampp\mysql\bin\mysql.exe -u root < database\seed.sql
```
*(Or paste `database/schema.sql` followed by `database/seed.sql` into phpMyAdmin → SQL.)*

### 3. Backend Setup
Verify database credentials in `backend/config/database.php` (defaults to `localhost:3306`, DB `society_management`, user `root`, empty password) and start the PHP server:
```bash
cd backend
php -S localhost:8000
```

### 4. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open **http://localhost:5173** in your browser.

---

## Optional Configuration

### Automated Late Penalty Cron Job
Schedule the CLI script daily (via Windows Task Scheduler or Linux `cron`) to automatically mark overdue bills and apply late penalties:
```bash
php backend/cron/apply-late-penalties.php
```

### Live Razorpay Checkout & Webhooks
By default, online payments run in signed `sandbox` mode. To enable live Razorpay checkout, set these environment variables for the PHP backend:
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET` (for `POST /api/payments/webhook.php`)

---

## Project Structure

```text
Society_Project/
├── backend/
│   ├── api/
│   │   ├── amenities/       # list, create amenity, book slot, approve/reject
│   │   ├── auth/            # login, logout, me, change-password
│   │   ├── classifieds/     # buy/sell/rent/lost&found listings
│   │   ├── complaints/      # list, create, get, update-status
│   │   ├── dashboard/       # role-specific stats
│   │   ├── documents/       # document vault upload/list/delete
│   │   ├── domestic-help/   # maid/cook/driver registry & entry/exit
│   │   ├── events/          # list, create, delete
│   │   ├── expenses/        # society expense & vendor ledger
│   │   ├── flats/           # list, create, buildings
│   │   ├── maintenance/     # bills, generate-bills, get-bill, apply-penalties
│   │   ├── notices/         # list, create, delete
│   │   ├── notifications/   # list, mark-read
│   │   ├── parcels/         # gate parcel logging & collection
│   │   ├── payments/        # list, record, create-order, verify-payment, webhook
│   │   ├── polls/           # create, list, vote (1-per-flat), toggle
│   │   ├── reports/         # annual billing, expense & complaint analytics
│   │   ├── residents/       # CRUD + family members
│   │   ├── settings/        # get, update
│   │   ├── sos/             # emergency SOS trigger & status updates
│   │   ├── staff/           # list, create, delete
│   │   ├── vehicles/        # vehicle & parking pass registry
│   │   ├── vendors/         # verified local service directory
│   │   └── visitors/        # list, check-in, check-in-expected, check-out, register-expected
│   ├── config/              # database.php (PDO singleton)
│   ├── cron/                # apply-late-penalties.php (CLI cron)
│   ├── helpers/             # response, notifications, penalties, payment_gateway
│   ├── middleware/          # auth.php (RBAC sessions), cors.php
│   └── uploads/
├── database/
│   ├── schema.sql           # 29-table relational MySQL schema
│   └── seed.sql             # Sample Indian housing society data
└── frontend/
    ├── src/
    │   ├── components/      # UI.jsx, ToastContainer.jsx, RecordPaymentModal.jsx
    │   ├── context/         # AuthContext.jsx
    │   ├── hooks/           # useToast.js
    │   ├── layouts/         # MainLayout.jsx
    │   ├── pages/
    │   │   ├── admin/       # Dashboard, Residents, Flats, Staff, Maintenance, Payments,
    │   │   │                # Expenses, Complaints, Notices, Events, Visitors, Amenities,
    │   │   │                # Polls, Reports, Settings
    │   │   ├── resident/    # Dashboard, Profile, Bills, Complaints, Notices, Events,
    │   │   │                # Visitors, Amenities, Polls
    │   │   ├── security/    # Dashboard, VisitorCheckIn, VisitorHistory, FlatsDirectory
    │   │   └── shared/      # LoginPage.jsx, CommunityHubPage.jsx
    │   ├── routes/          # AppRoutes.jsx
    │   ├── services/        # api.js (Axios client)
    │   └── utils/           # helpers.js (INR formatting, CSV export)
    ├── .env.example
    ├── package.json
    └── vite.config.js
```
