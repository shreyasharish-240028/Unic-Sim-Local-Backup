# UnicSim Setup Guide

## Prerequisites

- macOS
- Node.js
- Python 3
---

## Recent Changes

- Removed the music-interlude screens and the entire Sandbox feature
- Trimmed the instructional video sequence to videos 1-4, added a `/videos-intro` page
- Fixed a login bug where `JWT_SECRET_KEY`/`DATABASE_URL` silently fell back to defaults, causing 401s on every session check
- Added Skip/Launch button state handling in the main experiment (each disables correctly after being clicked, resets each round)
- Added mid-experiment resume: a user logged out during the main experiment now resumes at their correct round and stage instead of restarting from the survey

---

# 1. PostgreSQL Setup

## Install Homebrew

https://brew.sh/

## Install PostgreSQL

```bash
brew install postgresql
```

## Verify Installation

```bash
pg_config --version
```

Expected output:

```text
PostgreSQL 18.4 (Homebrew)
```

## Start PostgreSQL

```bash
brew services start postgresql
```

## Connect to PostgreSQL

```bash
psql postgres
```

## Create a User

Replace `<username>` and `<password>` with your own credentials.

```sql
CREATE USER <username> WITH PASSWORD '<password>';
```

Verify the user was created:

```sql
\du
```

## Create the Database

```sql
CREATE DATABASE simulationdb OWNER <username>;
```

Verify the database was created:

```sql
\l
```

Exit PostgreSQL:

```sql
\q
```

## Test the Connection

```bash
psql -h localhost -U <username> -d simulationdb
```

---

# 2. Frontend Setup

Navigate to the folder containing `package.json`.

## Create `.env.local`

Create a file named `.env.local` with the URL:

```env
NEXT_PUBLIC_SERVER_URL=http://localhost:5002/api
```

> **Note:** Restart the Next.js server whenever `.env.local` is modified.

## Install Dependencies

```bash
npm install
```

---

# 3. Backend Setup

Navigate to the `backend` folder.

## Create `.env`

Create a `.env` file with the following contents:

```env
WORDPRESS_SITE=https://unicgate.org

JWT_SECRET_KEY=UDx3JP4JqtZpZDcQSbHVqrpRJwP]^sRG+]qk#%JD_6[S$

JWT_ALGORITHM=HS256

DATABASE_URL=postgresql://<username>:<password>@localhost:5432/simulationdb
```

Replace:

- `<username>` with your PostgreSQL username
- `<password>` with your PostgreSQL password

## Create a Virtual Environment

```bash
python3 -m venv .venv
```

## Activate the Virtual Environment

```bash
source .venv/bin/activate
```

## Install Dependencies

```bash
pip install -r requirements.txt
```

## Create the Database Tables

```bash
python3 create_tables.py
```

---

# 4. Running the Application

## Start the Backend

```bash
python3 app.py
```

Expected output:

```text
Running on http://localhost:5002
```

## Start the Frontend

```bash
npm run dev
```

The application will be available at:

```text
http://localhost:3000
```

---

# Troubleshooting

## PostgreSQL is not running

Check the service status:

```bash
brew services list
```

Start PostgreSQL:

```bash
brew services start postgresql
```

---

## Verify Database Connection

```bash
psql -h localhost -U <username> -d simulationdb
```

---

## Backend Cannot Connect to PostgreSQL

Verify that your backend `.env` contains the correct connection string:

```env
DATABASE_URL=postgresql://<username>:<password>@localhost:5432/simulationdb
```

---

## Frontend Requests `/undefined/...`

Make sure `.env.local` exists in the frontend root and contains:

```env
NEXT_PUBLIC_SERVER_URL=http://localhost:5002/api
```

After editing `.env.local`, restart the Next.js development server.

---

## Installing Additional Python Packages

If `pip install -r requirements.txt` fails because a package is missing, install it with:

```bash
pip install <package_name>
```

Then update `requirements.txt` so future developers do not need to install it manually.
