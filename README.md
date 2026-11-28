# Benchmark-T 💻

Benchmark-T is a high-performance e-commerce platform for computer components, gaming gear, networking hardware, and smart devices.

---

## 🚀 How to Run Locally

### Prerequisites
- **Node.js** (v18+ recommended)
- (Optional) **Neon Serverless Postgres Database** for database mode. If no DATABASE_URL is configured, the application automatically runs in **Offline In-Memory Fallback Mode** (making it extremely easy to test without database setup!).

### Steps to Run

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Configure Environment Variables:**
   Create or edit the `.env.local` file in the root directory:
   ```env
   # Gemini AI API Key (for the expert tech chatbot Benchmark-ia)
   GEMINI_API_KEY="YOUR_GEMINI_API_KEY"

   # Neon Database URL (Optional - if omitted, runs in offline in-memory mode)
   DATABASE_URL="postgresql://username:password@your-neon-host/dbname?sslmode=require"
   ```

3. **Start the Application:**
   ```bash
   npm run dev
   ```
   Open your browser and navigate to [http://localhost:3000](http://localhost:3000)

---

## 🔑 Ready-to-Test Accounts

You can log in using any of the following accounts:

### 1. Customer Accounts (Storefront)
Use these to view orders, track shipment status, manage wishlists, and buy tech products.
- **Saber** (Default Customer)
  - **Email:** `saber.dev@gmail.com`
  - **Password:** `saber123`
- **Alex Johnson**
  - **Email:** `alex.j@techie.com`
  - **Password:** `alex123`
- **Sarah Smith**
  - **Email:** `sarah.smith@yahoo.com`
  - **Password:** `sarah123`

### 2. Administrator Account (Management Console)
Use this to manage catalog products, adjust site content/settings (banners, shipping rates), view visitor stats, process orders, and view security logs.
- **Admin User**
  - **Email:** `admin@benchmark-t.com` (or simply `admin`)
  - **Password:** `admin123` (or `admin`)

### 3. Register a New Account (e.g., Bilel)
Click the Profile icon in the Navbar, switch to the **Sign Up** tab, and enter your details (e.g. `Bilel`, `bilel@gmail.com`, `bilel123`). The system will register the account, instantly log you in, and display your personalized dashboard and avatar.
