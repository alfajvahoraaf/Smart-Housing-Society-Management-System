# 🚀 Step-by-Step Guide to Run This Project on Any Computer

This guide will help your friend set up and run the **Smart Society Management System** on their computer in under 5 minutes.

---

## 📋 1. Prerequisites Needed

Make sure the following are installed:
1. **XAMPP** (Provides PHP & MySQL): [Download XAMPP](https://www.apachefriends.org/)
2. **Node.js** (v18 or higher): [Download Node.js](https://nodejs.org/)
3. **VS Code** (or your favorite code editor)

---

## 🗄️ 2. Database Setup (MySQL)

1. Open **XAMPP Control Panel**.
2. Click **Start** on **MySQL** (and **Apache** if you use phpMyAdmin).
3. Open your browser and go to: **`http://localhost/phpmyadmin`**
4. Click on **SQL** in the top menu bar.
5. Open the file **`database/schema.sql`** from the project, copy all its contents, paste them into phpMyAdmin's SQL box, and click **Go** (This creates the `society_management` database and all tables).
6. Next, open the file **`database/seed.sql`**, copy all its contents, paste them into the SQL box, and click **Go** (This inserts sample residents, flats, bills, notices, and demo users).

> **Alternative (Faster via Command Prompt / Terminal):**
> If you have MySQL in `C:\xampp\mysql\bin`:
> ```bash
> C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql
> C:\xampp\mysql\bin\mysql.exe -u root < database\seed.sql
> ```

---

## ⚙️ 3. Start the Backend (PHP Server)

1. Open a new Terminal / PowerShell window.
2. Navigate to the `backend` folder:
   ```bash
   cd Society_Project/backend
   ```
3. Start the PHP server on port `8000`:
   ```bash
   php -S localhost:8000
   ```
   *(If `php` command is not recognized, use the full path: `C:\xampp\php\php.exe -S localhost:8000`)*
4. Keep this terminal window open! You should see:
   `PHP 8.x Development Server (http://localhost:8000) started`

---

## 💻 4. Start the Frontend (React + Vite)

1. Open a **second** Terminal window.
2. Navigate to the `frontend` folder:
   ```bash
   cd Society_Project/frontend
   ```
3. Install the dependencies (only needed the first time):
   ```bash
   npm install
   ```
4. Verify the `.env` file in the `frontend` folder has this line:
   ```env
   VITE_API_URL=http://localhost:8000/api
   ```
5. Start the frontend development server:
   ```bash
   npm run dev
   ```
6. Open your browser at the URL shown in the terminal (usually **`http://localhost:5173`** or **`http://localhost:5174`**).

---

## 🔑 5. Login Credentials (Demo Accounts)

You will see the Login screen. You can either click any of the **Demo Account buttons** at the bottom to auto-fill the login form, or type:

| Role | Email | Password | What You Can Access |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@sunriseheights.in` | `Admin@123` | Full control: Residents, Flats, Staff, Billing, Complaints, Notices, Reports |
| **Resident** | `rajesh.kumar@email.com` | `Admin@123` | Pay maintenance bills, file complaints, read notices, view events, pre-approve visitors |
| **Security Guard** | `ravi.guard@sunriseheights.in` | `Admin@123` | Gate console, log visitor check-in, check-out, flats directory |

*(Note: The system also accepts `password` as the password)*

---

## 🛠️ Common Troubleshooting

- **Error: "Login failed. Please try again"**
  - Make sure MySQL is started in XAMPP.
  - Make sure the backend terminal (`php -S localhost:8000`) is running.
- **Port already in use**:
  - If port `5173` is taken, Vite will automatically give you `http://localhost:5174`. The backend CORS is configured to allow any localhost port automatically.
- **Database Connection Failed**:
  - Check `backend/config/database.php`. By default, it connects to `localhost` with user `root` and empty password `""` (standard XAMPP default).
