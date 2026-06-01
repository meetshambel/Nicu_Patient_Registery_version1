# 🏥 NICU Patient Registry — Complete Setup Guide

A full-stack web application for registering and managing neonatal NICU patient data.

**Stack:** React + Tailwind CSS (frontend) | Node.js + Express (backend) | PostgreSQL + Prisma (database)

---

## 📋 Prerequisites

Install these before starting:

| Tool | Version | Download |
|------|---------|----------|
| Node.js | 18+ LTS | https://nodejs.org |
| PostgreSQL | 14+ | https://www.postgresql.org/download/ |
| Git | any | https://git-scm.com |

Verify installations:
```bash
node --version    # should show v18+
npm --version     # should show v9+
psql --version    # should show PostgreSQL 14+
```

---

## 🗄️ Step 1: Set Up PostgreSQL Database

### Windows
1. Download and install PostgreSQL from https://www.postgresql.org/download/windows/
2. During installation, set a password for the `postgres` user (remember it!)
3. Open **pgAdmin** or the **SQL Shell (psql)** from the Start Menu
4. Create the database:
   ```sql
   CREATE DATABASE nicu_db;
   ```

### macOS
```bash
# Install via Homebrew
brew install postgresql@14
brew services start postgresql@14

# Create database
psql postgres -c "CREATE DATABASE nicu_db;"
```

### Linux (Ubuntu/Debian)
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql

# Create database
sudo -u postgres psql -c "CREATE DATABASE nicu_db;"
sudo -u postgres psql -c "CREATE USER nicuuser WITH PASSWORD 'nicu_password';"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE nicu_db TO nicuuser;"
```

---

## 📁 Step 2: Download / Clone the Project

If you have the files as a ZIP, extract them to a folder, e.g. `C:\Projects\nicu-app` or `~/projects/nicu-app`.

If using git:
```bash
git clone <repository-url> nicu-app
cd nicu-app
```

The folder structure should look like:
```
nicu-app/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── server.js
│   ├── package.json
│   └── .env
└── frontend/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── components/
    │   │   ├── PatientForm.js
    │   │   └── PatientList.js
    │   ├── App.js
    │   ├── api.js
    │   ├── index.js
    │   └── index.css
    ├── package.json
    └── tailwind.config.js
```

---

## ⚙️ Step 3: Configure the Backend

1. Open `backend/.env` in a text editor
2. Update the `DATABASE_URL` with your PostgreSQL credentials:

```env
# Format: postgresql://USERNAME:PASSWORD@HOST:PORT/DATABASE
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD_HERE@localhost:5432/nicu_db?schema=public"
PORT=5000
```

**Common examples:**
- Default PostgreSQL install: `postgresql://postgres:password@localhost:5432/nicu_db`
- Linux with custom user: `postgresql://nicuuser:nicu_password@localhost:5432/nicu_db`

---

## 📦 Step 4: Install Backend Dependencies

Open a terminal/command prompt in the `backend/` folder:

```bash
cd nicu-app/backend
npm install
```

This installs: Express, Prisma, ExcelJS, PapaParse, dotenv, cors, etc.

---

## 🗃️ Step 5: Run Database Migration

This creates the database table schema:

```bash
# Still inside backend/
npx prisma migrate dev --name init
```

Expected output:
```
✔ Generated Prisma Client
✔ Your database is now in sync with your schema.
```

**If you see a connection error**, double-check your `.env` DATABASE_URL credentials.

---

## 🌱 Step 6: Seed Sample Data (Optional)

Load 10 example patient records:

```bash
node prisma/seed.js
```

Expected output:
```
Seeding database with 10 example records...
✅ Seed complete!
```

---

## 🚀 Step 7: Start the Backend Server

```bash
# In backend/ folder
npm start
```

You should see:
```
✅ NICU Backend running on http://localhost:5000
```

Test it's working:
```bash
# In a new terminal
curl http://localhost:5000/api/health
# Should return: {"status":"ok","time":"..."}
```

---

## 💻 Step 8: Install Frontend Dependencies

**Open a NEW terminal** (keep the backend running):

```bash
cd nicu-app/frontend
npm install
```

This installs: React, Axios, react-hook-form, react-toastify, Tailwind CSS, etc.

---

## 🎨 Step 9: Start the Frontend

```bash
# In frontend/ folder
npm start
```

Your browser will automatically open at **http://localhost:3000** 🎉

---

## ✅ Everything Running Correctly

You should have **two terminals running**:
- Terminal 1 (backend): `http://localhost:5000`
- Terminal 2 (frontend): `http://localhost:3000`

Visit **http://localhost:3000** in your browser to use the application.

---

## 🔧 Troubleshooting

### "Cannot connect to database"
- Check PostgreSQL is running: `sudo systemctl status postgresql` (Linux) or check Services (Windows)
- Verify credentials in `.env`
- Make sure `nicu_db` database exists: `psql -U postgres -l`

### "Port 5000 already in use"
```bash
# Linux/Mac
lsof -i :5000
kill -9 <PID>

# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

### "Module not found" errors
```bash
# Run npm install again in the relevant folder
cd backend && npm install
cd ../frontend && npm install
```

### Frontend can't reach backend
- Make sure backend is running on port 5000
- The `"proxy": "http://localhost:5000"` in frontend/package.json handles routing

### Prisma migration errors
```bash
# Reset and re-migrate (WARNING: deletes all data)
npx prisma migrate reset
npx prisma migrate dev --name init
```

---

## 📊 Using the Application

### Adding a New Patient
1. Click **"➕ New Patient"** in the navigation bar
2. Fill in all required fields (marked with red *)
3. The form is organized into 9 collapsible sections
4. Watch for **yellow warning banners** for clinical alerts
5. The **progress bar** shows completion percentage
6. Click **"💾 Save to Database"** when all required fields are filled

### Viewing Records
- The main page shows all records in a paginated table
- Use the search bar to filter by hospital, diagnosis, or category
- Adjust rows per page: 10, 25, or 50

### Editing a Record
1. Click **"✏️ Edit"** next to any record
2. Modify fields as needed
3. Click **"✏️ Update Record"**

### Deleting a Record
1. Click **"🗑️"** next to the record
2. Confirm in the popup dialog

### Exporting Data
- **📄 Export CSV** — Downloads all records as a CSV file
- **📊 Export Excel** — Downloads all records as an .xlsx Excel file with styled headers
- Both exports include all clinical columns

---

## 🔒 Security Notes

- This application is designed for **local/intranet use only**
- For production deployment, add: authentication (JWT), HTTPS, rate limiting, input sanitization
- PostgreSQL credentials are stored in `.env` — never commit this file to git

---

## 🛠️ Development Mode (Hot Reload)

For development with auto-restart:
```bash
# Backend (install nodemon first)
cd backend
npm install -D nodemon
npm run dev

# Frontend (already has hot reload)
cd frontend
npm start
```

---

## 📚 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/records?page=1&limit=10&search=` | List records (paginated) |
| POST | `/api/records` | Create new record |
| GET | `/api/records/:id` | Get single record |
| PUT | `/api/records/:id` | Update record |
| DELETE | `/api/records/:id` | Delete record |
| GET | `/api/records/export` | Get all records as JSON |
| GET | `/api/records/export/csv` | Download CSV |
| GET | `/api/records/export/excel` | Download Excel |
