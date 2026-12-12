# LeadFlow CRM

LeadFlow CRM is a web-based Customer Relationship Management system for managing leads, users, roles, lead activities, email campaigns, email templates, and email history.

---

# Tech Stack

## Frontend

- React.js
- Vite
- Tailwind CSS

## Backend

- Node.js 24 LTS
- Express.js
- Prisma ORM
- JWT Authentication

## Database

- MySQL
- XAMPP for local MySQL server
- phpMyAdmin for database import and management

## Version Control

- Git
- GitHub

---

# Required Software

Before running the project, install the following:

- Node.js
- Git
- XAMPP
- VS Code (or any preferred code editor)

---

# Local Services Used

- XAMPP MySQL is used as the local database server.
- Prisma migrations create the local database schema.
- Backend runs on Node.js + Express.
- Frontend runs on Vite.
- No cron jobs are currently required.
- No PM2 is used during local development.
- SMTP provider can be configured through the Email Configuration module.

---

# Project Folder Structure

```text
leadflow/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── utils/
│   │   └── index.js
│   ├── .env
│   ├── package.json
│   └── package-lock.json
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── package-lock.json
│
└── README.md
```

---

# How to Run the Project Locally

## 1. Clone the Repository

```bash
git clone https://github.com/cubetech-devs/crm.git
cd crm
```

Or using the personal repository:

```bash
git clone https://github.com/Emils18/leadflow.git
cd leadflow
```

---

## 2. Start a Local MySQL or MariaDB Server

If you use XAMPP, start MySQL in the XAMPP Control Panel. You can also use a standalone MySQL or MariaDB server.

If the workspace already has portable MariaDB, check whether it is running from Command Prompt:

```cmd
cd /d C:\leadflow
.local-db\mariadb-11.4.14-winx64\bin\mariadb-admin.exe --no-defaults -h 127.0.0.1 -u root ping
```

If the check says `mysqld is alive`, reuse that instance. If there is no running instance and the data directory is initialized, start MariaDB:

```cmd
cd /d C:\leadflow
.local-db\mariadb-11.4.14-winx64\bin\mariadbd.exe --no-defaults --datadir=C:\leadflow\.local-db\data --bind-address=127.0.0.1 --port=3306 --console
```

If you want to manage the database with XAMPP's phpMyAdmin, start Apache and open:

```text
http://localhost/phpmyadmin
```

---

## 3. Create the Local Database

Create a database named:

```text
leadflow_crm
```

For a fresh setup, create an empty database. Apply the checked-in Prisma migrations in the backend setup below.

---

# Backend Setup

```cmd
cd /d C:\leadflow\backend
npm.cmd install
```

Create `backend/.env` if it is missing. Set `DATABASE_URL` to your local MySQL credentials and keep `PORT=5000` for the Vite proxy.

```env
PORT=5000
DATABASE_URL="mysql://root:@localhost:3306/leadflow_crm"
JWT_SECRET="temporary_signing_secret_for_jwt_leadflow"
```

Generate Prisma Client and apply the checked-in migrations to your local database:

```cmd
npx.cmd prisma generate
npx.cmd prisma migrate deploy
```

On a new, empty local database, run the seed once to create the development login. The seed deletes existing records from several CRM tables.

```cmd
npx.cmd prisma db seed
```

Run the backend:

```cmd
npm.cmd run dev
```

Backend URL:

```text
http://localhost:5000
```

---

# Frontend Setup

Open a second Command Prompt window:

```cmd
cd /d C:\leadflow\frontend
npm.cmd install
npm.cmd run dev
```

Frontend URL:

```text
http://localhost:5173
```

Open:

```text
http://localhost:5173
```

---

# Login Account

Use the seeded administrator account.

Example:

```text
Email: emelio@cubetech.com
Password: admin123
```

---

# Main Features

- JWT Authentication
- Remember Me
- Forgot Password
- Reset Password
- Dashboard
- Lead Management
- Add Lead
- Edit Lead
- Lead Details
- Lead Timeline
- Lead Notes
- CSV Import
- Duplicate Detection
- Email Campaigns
- Email Templates
- Email History
- Users & Roles
- Notifications
- Manage Profile
- Email Configuration
- Responsive Desktop / Tablet / Mobile

---

# Administrator Access

Administrators can access:

- Dashboard
- Leads
- Import Leads
- Email Campaigns
- Email Templates
- Email History
- Users & Roles
- Email Configuration
- Settings
- Notifications
- Manage Profile

---

# Staff Access

Staff users can access:

- Dashboard
- Leads
- Email Campaigns
- Email Templates
- Email History
- Notifications
- Manage Profile

Staff users cannot access:

- Users & Roles
- Email Configuration
- SMTP Settings
- System Settings

---

# Environment Variables

Example:

```env
PORT=5000
DATABASE_URL="mysql://root:@localhost:3306/leadflow_crm"
JWT_SECRET="temporary_signing_secret_for_jwt_leadflow"
```

Example SMTP configuration:

```env
CUBETECH_SMTP_HOST=smtp-relay.brevo.com
CUBETECH_SMTP_PORT=2525
CUBETECH_SMTP_SECURE=tls
CUBETECH_SMTP_USER=your_username
CUBETECH_SMTP_PASS=your_password
CUBETECH_SMTP_FROM=your_email@example.com
CUBETECH_SMTP_FROM_NAME="Cube Tech Innovations"
```

> **Important:** Never commit real SMTP credentials or `.env` files to GitHub.

---

# Common Commands

From the project root, run these in separate Command Prompt windows after setup:

```cmd
npm.cmd --prefix backend run dev
npm.cmd --prefix frontend run dev
```

---

# Production Notes

For production deployment:

- Use a hosted MySQL database instead of XAMPP.
- Configure environment variables securely.
- Build the frontend:

```bash
cd frontend
npm run build
```

- Deploy the backend to a Node.js server.
- PM2 may be used in production.
- Configure SMTP credentials through the Email Configuration page.

---

# External Services

Currently used:

- XAMPP MySQL
- phpMyAdmin
- Prisma ORM
- Node.js
- Vite
- Brevo SMTP

Not currently used:

- Cron Jobs
- Cloud Storage
- Payment Gateway

---

# Deployment Checklist

Before deployment:

1. Configure backend `.env`.
2. Import or migrate the database.
3. Generate the Prisma Client.
4. Update frontend API URLs.
5. Configure SMTP credentials.
6. Verify email sending through the Email Configuration page.

---

# Notes

- XAMPP is intended only for local development.
- Production should use a managed MySQL server.
- Email sending is supported through SMTP configuration.
- The Email Configuration page includes:
  - SMTP Host
  - SMTP Port
  - Encryption (SSL/TLS)
  - SMTP Username
  - SMTP Password
  - Sender Email
  - Sender Name
  - Test Connection / Send Test Email
