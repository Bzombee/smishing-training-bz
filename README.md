# 📱 Smishing Defense Training Tool

A mobile-style, browser-based learning tool for cybersecurity awareness training. Users learn to spot "smishing" (SMS phishing) scams through interactive text message scenarios with immediate feedback.

---

## 🎯 What This Tool Does (Overview & Capabilities)

The **Smishing Defense Training Tool** is an interactive web application designed to help students, employees, or research participants learn how to recognize fraudulent text messages (SMS phishing, or "smishing") before falling for them in the real world.

### Key Capabilities:
* **Realistic Smartphone Simulation:** Presents scenarios inside a familiar mobile messaging interface rather than a boring multiple-choice quiz.
* **Active Decision-Making (Accept, Block, Question):** 
  * **Accept:** The user believes the text is safe and legitimate.
  * **Block:** The user flags the text as a scam.
  * **Question:** Acts as a built-in "hint" button—it highlights red flags to look out for without giving away the final answer.
* **Instant Educational Feedback:** Immediately explains *why* a message was safe or dangerous after every choice, breaking down specific warning signs (cues) like suspicious links or artificial urgency.
* **Dual-Mode Practice:** Users can either play through all scenarios sequentially (`index.html`) or pick and choose specific messages from a central dashboard (`menu.html`) to review past mistakes.
* **Automated Research & Classroom Analytics:** Silently logs every decision and button click to a central PostgreSQL database, allowing instructors or researchers to measure accuracy rates and user behavior without requiring participants to create accounts or passwords.

---

## 🛠️ What You Will Need (Tools & Accounts)

Before you start, you will need a few free tools and accounts depending on whether you want to **edit/test the app on your computer** or **publish it online** for others to use.

### Required for Everyone:
* **[GitHub Account](https://github.com/):** Where this code lives. You will need an account to copy ("fork") this project and connect it to hosting services.
* **[Node.js (Version 24.22.1 or higher, below v25)](https://nodejs.org/):** The engine that runs the backend server on your computer. *(Download the version labeled **24.x**).*

### Required for Editing & Local Testing:
* **[VS Code (Visual Studio Code)](https://code.visualstudio.com/):** A free code editor used to view and change the text message scenarios, colors, or code.
* **[Git](https://git-scm.com/downloads):** A tool that lets you download this code from GitHub onto your computer.

### Required for Hosting Online & Viewing Student Data:
* **[Render Account](https://render.com/):** A free cloud hosting platform that puts your website online and hosts your database so student scores are saved. *Would recommend logging in with GitHub*.
* **[pgAdmin](https://www.pgadmin.org/download/):** A free visual dashboard tool that lets you look inside your database, view student scores, and export results to Excel/CSV.

---

## 📂 How This Project is Organized

If you open this project in **VS Code**, you will see these files. Here is what they do in plain English:

```text
smishing-training-bz/
├── index.html          # The main phone-screen training page
├── menu.html           # The home screen where users pick which message to try
├── styles.css          # Controls colors, fonts, and layout for the main screen
├── menu-styles.css     # Controls colors, fonts, and layout for the menu screen
├── script.js           # Handles button clicks (Accept/Block/Question) and scoring
├── menu-script.js      # Handles loading the menu and showing user progress
├── messages.json       # 📝 EDIT THIS FILE to add or change text message scenarios!
├── server.js           # The backend server that connects the website to the database
└── package.json        # A list of helper tools (packages) this app needs to run

```

---

## 🚀 Option A: Putting the App Online (Recommended First Step)

The easiest way to get this running without installing a database on your own computer is to host both the website and the database for free on **Render**.

### Step 1: Copy this repository to your GitHub

1. Log into GitHub.
2. Click the **Fork** button at the top right of this repository page to create your own editable copy.

### Step 2: Create a Free Database on Render

This app needs a PostgreSQL database to remember user scores.

1. Log into [Render](https://render.com/).
2. Click **New +** (top right) and select **PostgreSQL**.
3. Give it a name (e.g., `smishing-db`), select the **Free** tier, and click **Create Database**.
4. Wait a minute for it to finish setting up. Once it says "Available", scroll down to **Connections** and copy two things into a temporary notepad:
* **Internal Database URL:** You will give this to your website in Step 3.
* **External Database URL / Host / Password:** You will use this later in **pgAdmin** to view your data.



### Step 3: Put the Website Online

1. On Render, click **New +** and select **Web Service**.
2. Connect your GitHub account and select your forked `smishing-training-bz` repository.
3. Fill in the settings:
* **Build Command:** `npm install`
* **Start Command:** `npm start`
* **Instance Type:** Free


4. Scroll down to **Environment Variables** and click **Add Environment Variable**. Add these two:
* **Key:** `DATABASE_URL` | **Value:** *(Paste the **Internal Database URL** from Step 2)*
* **Key:** `EXPORT_KEY` | **Value:** *(Make up a secret password, like `MySecretPass2026` — you'll need this to download data later)*


5. Click **Create Web Service**.
6. Once the build finishes, Render will give you a live link at the top left (e.g., `https://smishing-training.onrender.com`). Add `/menu.html` to the end of that link to open your app!

> ⚠️ **Important Note on Render's Free Database:** Render deletes free databases **30 days** after creation. Make sure to export your data (see instructions below) before your 30 days are up!

---

## 💻 Option B: Running & Editing on Your Own Computer (Local Setup)

If you want to edit the text messages or change how the app looks using **VS Code**, follow these steps to run it privately on your machine.

### 1. Check Node.js

Open your terminal (in VS Code, press `Ctrl + `` or go to **Terminal > New Terminal**) and check your Node version:

```bash
node --version

```

Make sure it shows **v24.22.1 or higher** (but below v25).

### 2. Download the Code & Install Helper Packages

In your terminal, run these commands one by one:

```bash
git clone [https://github.com/YOUR-USERNAME/smishing-training-bz.git](https://github.com/YOUR-USERNAME/smishing-training-bz.git)
cd smishing-training-bz
npm install

```

*(What does `npm install` do? It reads `package.json` and automatically downloads the backend tools the server needs, like `express` and `pg`).*

### 3. Connect Your Database

Even when running locally, the server requires a PostgreSQL database to start. You can use the **External Database URL** from the Render database you created in Option A!

In your VS Code terminal, set your connection variables before starting the app:

**On Mac / Linux:**

```bash
export DATABASE_URL="paste_your_render_external_database_url_here"
export EXPORT_KEY="MySecretPass2026"

```

**On Windows (Command Prompt):**

```cmd
set DATABASE_URL=paste_your_render_external_database_url_here
set EXPORT_KEY=MySecretPass2026

```

*(Note: If you installed PostgreSQL directly on your own computer instead of using Render, also set `DATABASE_SSL=false`).*

### 4. Start the Local Server

Run:

```bash
npm start

```

If everything worked, you will see:

```text
Database schema ready
Server running on http://localhost:8000

```

Open your web browser and go to: **`http://localhost:8000/menu.html`**

*(Tip: If you are actively editing code, run `npm run dev` instead. This automatically restarts the server every time you save a file in VS Code!)*

---

## ✏️ How to Customize the Training Scenarios

You don't need to know how to code to add new text message scenarios!

1. Open **`messages.json`** in **VS Code**.
2. Scroll to the bottom of the list and add a comma `,` after the last closing curly brace `}`.
3. Copy and paste this template, then fill in your own scenario:

```json
{
  "id": 7,
  "sender": "PayPal Security",
  "content": "Your account needs verification. Click here: paypal-security-check.net/verify",
  "correctAction": "block",
  "cues": [
    "Suspicious URL (not paypal.com)",
    "Urgency language",
    "Requests credentials"
  ],
  "questionFeedback": "Check the web address closely and think about whether this matches how PayPal normally contacts you.",
  "correctFeedback": "Good catch! The domain 'paypal-security-check.net' isn't PayPal's real domain (paypal.com).",
  "incorrectFeedback": "This is smishing! The URL doesn't match PayPal's real domain, and it uses urgency to pressure you."
}

```

* **`id`:** Must be a unique number (e.g., 7, 8, 9...).
* **`correctAction`:** Must be either `"block"` (for scams) or `"accept"` (for safe, real messages).
* **Save the file** (`Ctrl + S` or `Cmd + S`), push your changes to GitHub, and Render will automatically update your live website!

---

## ⚙️ How the System Works (Architecture & Data Flow)

If you want to modify how the app behaves, it helps to understand how the **Frontend** (what the user sees) talks to the **Backend** (the server and database):

1. **Anonymous User Tracking (`localStorage`):** When someone opens the site for the first time, the browser automatically generates a random ID (e.g., `user_1707645600_abc123`) and saves it in their browser's local storage. No names, emails, or logins are required. *(Note: Because this is saved to the browser, switching to a different phone or computer creates a new ID).*
2. **Scored Attempts vs. Raw Clicks:** 
   * Clicking **Accept** or **Block** counts as a **scored attempt**. This updates the user's progress bar and is saved to the `attempts` database table.
   * Clicking **Question** (hints), **Continue**, or **Back** does not affect the user's score, but is still recorded in the `button_click_logs` table so researchers can see how often people ask for hints.
3. **Automatic Database Setup:** You do not need to manually build database tables. The first time `server.js` starts up, it automatically checks your PostgreSQL database and creates the three required tables (`users`, `attempts`, and `button_click_logs`) if they aren't there yet.

---

## 🔌 API Endpoints (Backend Reference)

The frontend web pages (`index.html` and `menu.html`) communicate with `server.js` behind the scenes using the following API endpoints. If you are building custom scripts or modifying `script.js`, this is how data moves back and forth:

### 1. Save a Scored Answer
* **Endpoint:** `POST /api/save-progress`
* **What it does:** Saves a user's **Accept** or **Block** decision to the `attempts` table and returns their updated overall score summary.
* **Example Data Sent to Server:**
```json
  {
    "userId": "user_123",
    "messageId": 1,
    "action": "block",
    "correct": true,
    "timestamp": "2024-02-11T10:00:00.000Z"
  }

```

### 2. Log Raw Button Interactions

* **Endpoint:** `POST /api/log-button-click`
* **What it does:** Records every button press (`accept`, `block`, `question`, `continue`, `back`) to the `button_click_logs` table for behavioral tracking, separate from graded scores.
* **Example Data Sent to Server:**
```json
{
  "userId": "user_123",
  "action": "question"
}

```

### 3. Check a Single User's Progress

* **Endpoint:** `GET /api/user-stats/:userId`
* **What it does:** Fetches the saved statistics for one specific user so `menu.html` can display which messages they have already completed and their accuracy percentage. *(Returns `User not found` if they haven't answered anything yet).*

### 4. Download All Participant Data

* **Endpoint:** `GET /api/export?key=YOUR_EXPORT_KEY`
* **What it does:** Downloads a complete, timestamped `.json` snapshot of every user, their individual attempts, and their summary totals.
* **Security:** You must include `?key=` matching the `EXPORT_KEY` environment variable you set on Render/your computer, or the server will block the download (`403 Forbidden`).
* **Good to Know About the Exported File:**
* `questionsAsked` will currently show `0` in the summary block because hint clicks are stored separately in `button_click_logs` rather than scored `attempts`.
* `messagesCompleted` lists every attempt in order—if a user retries Message #1 three times, `1` will appear three times in that list.

---

## 📊 Viewing & Downloading Student Results

Every time someone uses the app, they are assigned an anonymous ID saved in their browser (e.g., `User_user_12345`). You can view their answers in two ways:

### Method 1: Quick Browser Download (JSON)

Visit this link in your browser (replace the domain and `YOUR_EXPORT_KEY` with your own):

```text
[https://your-app-name.onrender.com/api/export?key=YOUR_EXPORT_KEY](https://your-app-name.onrender.com/api/export?key=YOUR_EXPORT_KEY)

```

This will immediately download a `.json` file containing every user's attempts, timestamps, and accuracy summary.

### Method 2: Visual Spreadsheet View using pgAdmin (Export to CSV/Excel)

If you want to view tables or export data to Excel:

1. Open **pgAdmin** on your computer.
2. Right-click **Servers** (top left) > **Register** > **Server**.
3. Under the **General** tab, give it a name (e.g., `Smishing Study`).
4. Under the **Connection** tab, paste the **External** details from your Render Database dashboard:
* **Host name/address**
* **Port** (usually `5432`)
* **Maintenance database**
* **Username** & **Password**


5. Click **Save**.
6. In the left sidebar, expand: **Your Server > Databases > your_database > Schemas > public > Tables**.
7. You will see three tables:
* `users` (List of participants)
* `attempts` (Every Accept/Block answer and whether it was right or wrong)
* `button_click_logs` (Every button clicked, including hints and navigation)


8. **To export to Excel/CSV:** Right-click any table (like `attempts`) > **Import/Export Data** > toggle to **Export** > choose **CSV** format > turn **Header** ON > click **OK**.

---

## 🔒 Security & Troubleshooting Tips

* **Server won't start?** Double-check that your `DATABASE_URL` environment variable is set properly. The server will refuse to run without a database connection.
* **Keep your `EXPORT_KEY` secret:** Anyone who guesses this key can download your participant data. Never share your public URL with `?key=...` attached to students!
* **Research Use Note:** This tool was built as a research prototype based on the *What.Hack* cybersecurity learning framework. Because user IDs are stored in browser `localStorage`, if a student switches from their phone to their laptop, the app will count them as two separate users.
