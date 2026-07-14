# Smart City Management Portal

A production-ready, full-stack **Smart City Management Portal** featuring a responsive React.js frontend with Tailwind CSS, and a Node.js/Express backend integrated with PostgreSQL, Prisma ORM, Socket.io, Gemini AI, and Leaflet GIS Maps.

---

## 🏛️ Project Architecture & Design

```mermaid
graph TD
    Citizen[Citizen App] -->|Report / Track| Front[React Frontend]
    Staff[Officer / Responder / Admin] -->|Manage / Progress| Front
    Front -->|Axios REST / WebSockets| Back[Node.js / Express Server]
    Back -->|Prisma Client| DB[(PostgreSQL)]
    Back -->|Image Storage| Cloudinary[(Cloudinary / Local Disk)]
    Back -->|AI Prediction / Classification| Gemini[Gemini 1.5 Flash]
    Back -->|Real-Time Alerts| WS[Socket.io Server]
```

### 👤 User Roles & Core Features
1. **Public Citizen Portal**:
   - Register or login (supporting email/password or simulated mobile OTP).
   - Submit complaints with details, images, optional videos, landmark, and GPS coordinates picked from an interactive Leaflet map.
   - Track complaints in real-time with an interactive chronological status timeline, QR code scanner, and download PDF receipts.
   - Confirm resolution, leave 1-5 star ratings, or reopen complaints if unsatisfied.
2. **Government Officer Portal**:
   - Manage the incoming queue automatically prioritized by severity score (0-100) and safety urgency.
   - Review Gemini AI suggestions (confidence, fraud risk, suggested department, duplicate detection analysis, and reasoning).
   - Override severity/priority, accept/assign department, or reject spam entries.
   - GIS Heatmap with color-coded markers for incident severity and ward zone boundaries.
   - Analytical charts displaying ward breakdowns, category distributions, daily submission trends, and departmental efficiency.
3. **Department Responder Portal**:
   - Dashboard displaying work orders assigned exclusively to their department (e.g. Roads, Water, Waste, etc.).
   - Actions to accept jobs, transition progress (On Progress, Waiting Materials, Cannot Close), and upload "After" images as completed proof along with work reports.
4. **Super Admin Portal**:
   - Provision staff users (Officers and Responders linked to specific wards/departments).
   - Audit logs table logging all registration, login, submission, and status changes.
   - System settings panel.

---

## 🚀 Setup & Installation Instructions

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- [PostgreSQL](https://www.postgresql.org/) (Local server, Docker, or remote [Neon PostgreSQL](https://neon.tech/))

---

### Step 1: Database Environment Configuration
1. Open the `/backend/.env` file.
2. Replace `DATABASE_URL` with your PostgreSQL connection URL:
   ```env
   DATABASE_URL="postgresql://username:password@hostname:5432/dbname?sslmode=require"
   ```
3. *(Optional)* Add your `GEMINI_API_KEY` to enable real Gemini AI predictions. If omitted, the server automatically falls back to an advanced local rule-based heuristic classification engine.
4. *(Optional)* Add Cloudinary, Twilio, or Nodemailer credentials for live image hosting, SMS, and email alerts. If blank, files save locally to `/backend/public/uploads` and alerts print to console simulation logs.

---

### Step 2: Initialize and Seed Backend
Open your terminal in the `/backend` directory and execute:
```bash
# Install packages
npm install

# Push database schema structure
npx prisma db push

# Seed default mock data (Wards, Departments, Users, and Sample complaints)
npm run db:seed

# Launch backend in development mode
npm run dev
```
The server will boot on `http://localhost:5000`.

---

### Step 3: Run the Frontend
Open another terminal in the `/frontend` directory and execute:
```bash
# Install packages
npm install

# Start Vite React Dev Server
npm run dev
```
The client app will open on `http://localhost:5173`.

---

## 🔑 Demo Login Credentials
All accounts are seeded automatically using `npm run db:seed`. Use the following details to test the flows:

| Role | Username / Email | Password | Details |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@smartcity.gov` | `Admin@123` | Provisioning, Wards, Activity Audit Logs |
| **Municipal Officer** | `officer.kumar@smartcity.gov` | `Officer@123` | Queue review, AI analysis, assignments |
| **Roads Dept Responder** | `roads.responder@smartcity.gov` | `Responder@123` | Roads department task progression |
| **Water Dept Responder** | `water.responder@smartcity.gov` | `Responder@123` | Water department task progression |
| **Citizen (Public)** | `citizen.ganesh@gmail.com` | `Citizen@123` | Submit and track complaints, confirm resolution |

---

## 📡 REST API Documentation

### Authentication `/api/auth`
- `POST /register`: Registers a new Citizen.
- `POST /login`: Log in for all roles (returns JWT token + user details).
- `GET /profile`: Retrieves the active profile context.

### Complaints `/api/complaints`
- `POST /`: Submit new grievance (requires multipart/form-data for images/video).
- `GET /`: Retrieve all complaints (filtered by role and search terms).
- `GET /:id`: Fetch detailed record (including status history, AI predictions, and ratings).
- `PATCH /:id/status`: Update status flow and attach completion images.
- `POST /:id/assign`: Assign department and adjust severity/priority ratings.
- `POST /:id/rate`: Citizen rating and case resolution.
- `GET /:id/receipt`: Stream PDF official complaint submission receipt.

### Analytics `/api/analytics`
- `GET /summary`: Aggregates active KPIs, ward statistics, categories, trends, and department efficiency rankings.
- `GET /heatmap`: Retrieves geocoordinates for the GIS heatmap pins.

### Admin `/api/admin`
- `GET /wards`: Fetch active wards dropdown.
- `GET /departments`: Fetch active departments dropdown.
- `POST /users`: Provision staff account (Officer/Responder).
- `GET /users`: List staff directory.
- `GET /logs`: Fetch database system-wide activity logs.
