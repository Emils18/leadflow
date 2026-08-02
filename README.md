# LeadFlow CRM

LeadFlow CRM is a web-based Customer Relationship Management system for managing leads, users, roles, lead activities, email campaigns, email templates, and email history.

---

# Tech Stack

## Frontend

- React.js
- Vite
- Tailwind CSS

## Backend

- Node.js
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
- phpMyAdmin is used to import the database.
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
├── leadflow_crm.sql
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

## 2. Start XAMPP

Open the XAMPP Control Panel and start:

- Apache
- MySQL

Apache is required for phpMyAdmin.

Open phpMyAdmin:

```text
http://localhost/phpmyadmin
```

---

## 3. Create and Import Database

Create a database named:

```text
leadflow_crm
```

Import:

```text
leadflow_crm.sql
```

The database should contain tables such as:

```text
users
roles
leads
lead_statuses
lead_sources
lead_activities
lead_notes
email_campaigns
email_templates
email_logs
campaign_recipients
smtp_settings
```

---

# Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file:

```env
PORT=5000
DATABASE_URL="mysql://root:@localhost:3306/leadflow_crm"
JWT_SECRET="temporary_signing_secret_for_jwt_leadflow"
```

Generate Prisma Client:

```bash
npx prisma generate
```

If using migrations:

```bash
npx prisma migrate dev
npx prisma db seed
```

Run the backend:

```bash
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

---

# Frontend Setup

```bash
cd frontend
npm install
npm run dev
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

If the account does not exist:

```bash
cd backend
npx prisma db seed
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

## Backend

```bash
cd backend
npm install
npm run dev
```

## Frontend

```bash
cd frontend
npm install
npm run dev
```

## Prisma

```bash
cd backend
npx prisma generate
npx prisma migrate dev
npx prisma db seed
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
