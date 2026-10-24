# Smishing Defense Training Tool

A mobile-style, browser-based learning tool for cybersecurity awareness training. Users learn to identify smishing attempts through interactive message scenarios with immediate feedback.

## Features

- **Realistic Mobile Interface** - Mimics smartphone messaging apps
- **Three Action Options** - Accept, Block, or Question each message
- **Progress Tracking** - Local and server-side statistics
- **Multi-User Support** - Centralized statistics for all users, backed by a persistent PostgreSQL database

## Project Structure

```
thesis/
├── index.html              # Main training interface
├── menu.html                # Message selection menu
├── styles.css                # Main interface styles
├── menu-styles.css           # Menu interface styles
├── script.js                  # Main training logic
├── menu-script.js             # Menu logic
├── messages.json              # Training message scenarios
├── server.js                  # Node.js Express server (PostgreSQL-backed)
└── package.json                # Node.js dependencies
```

## Setup Instructions

### 1. Install Node.js

This project requires Node.js **24.22.1 or higher** (below version 25). Check what you have installed:
```bash
node --version
npm --version
```

Download from: https://nodejs.org/

The required version is also declared in `package.json` (`engines`) and `.node-version`, which is how Render knows which version to use when deploying.

Download from: https://nodejs.org/

### 2. Install Dependencies

Navigate to the project directory and install required packages:

```bash
npm install
```

This will install:
- `express` - Web server framework
- `cors` - Enable cross-origin requests
- `pg` - PostgreSQL client
- `nodemon` - Auto-restart during development

### 3. Set Up a PostgreSQL Database

This project stores all statistics in PostgreSQL rather than local files, so a database is required before the server will start.

- **For local development**, install PostgreSQL locally, or use a free hosted instance (e.g. Render's free PostgreSQL tier).
- **For deployment**, see the [Deployment](#deployment) section below for creating a free database on Render.

Set the following environment variables before starting the server:

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | Your PostgreSQL connection string |
| `DATABASE_SSL` | No | Set to `false` to disable SSL (e.g. connecting to a local Postgres instance without SSL configured). Defaults to requiring SSL, which is what hosted providers like Render need. |
| `EXPORT_KEY` | Recommended | A private string that protects the `/api/export` endpoint (see [API Endpoints](#api-endpoints)). Defaults to `changeme` if not set — **do not leave this as the default for any real deployment**, since it would let anyone download all participant data. |

The server will refuse to start with a clear error message if `DATABASE_URL` isn't set.

### 4. Start the Server

Run the server:

```bash
npm start
```

You should see:
```
Database schema ready
Server running on http://localhost:8000
```

The required tables (`users`, `attempts`, `button_click_logs`) are created automatically on first startup if they don't already exist — no manual migration step is needed.

### 5. Access the Application

Open your browser and navigate to:

- **Training Menu**: http://localhost:8000/menu.html

## Usage

### For Students/Trainees

1. **Start Training**:
   - Open `menu.html` to see all available messages
   - Click any message to practice individually
   - Or open `index.html` for sequential training through all messages
2. **Interact with Messages**:
   - **Accept** - You trust this message (legitimate)
   - **Block** - You think this is suspicious/smishing
   - **Question** - View a hint pointing you toward what to look at, without revealing the answer
3. **Get Feedback**:
   - Immediate feedback on your choice, with an explanation specific to that message
   - Progress tracking shows your accuracy
4. **Track Progress**:
   - View completed messages in the menu
   - See your accuracy percentage
   - Review which messages you got correct/incorrect

### For Administrators/Instructors

- Use the `/api/export` endpoint (see [API Endpoints](#api-endpoints)) to download a full snapshot of all participant data as JSON.
- For direct SQL access (browsing, filtering, or exporting to CSV), connect a tool like pgAdmin or `psql` directly to your database — see the [Viewing and Exporting Data](#viewing-and-exporting-data) section below.

## How Statistics are Saved

### User Identification
- Each user gets a unique ID on first visit, generated client-side (`user_<timestamp>_<random string>`)
- Stored in the browser's `localStorage`, so it persists across sessions **on that browser only** — a participant using a different browser or device will be treated as a new, separate user
- Name is not currently collected; users are labeled `User_<userId>` in statistics

### What Gets Tracked
- Every Accept/Block decision (correct or incorrect), stored in the `attempts` table
- Every button press (Accept/Block/Question/Continue/Back), stored in the `button_click_logs` table for raw interaction logging
- Timestamps for each attempt and click

Note: clicking "Question" shows an in-app hint but is not currently sent to the server as a scored attempt — it won't appear in `attempts`, and won't affect a message's completion status.

### Data Storage
- **Local**: Browser `localStorage` (for the user's own in-progress state)
- **Server**: PostgreSQL database (`users`, `attempts`, and `button_click_logs` tables)
- **Persistent**: Survives server restarts and idle spin-downs, since data lives in the database rather than the web server's local filesystem
- **Not permanent long-term**: if you're using Render's free PostgreSQL tier, the database itself expires 30 days after creation — see [Deployment](#deployment) for details on exporting before then

## API Endpoints

### Save Progress
```http
POST /api/save-progress
Content-Type: application/json

{
  "userId": "user_123",
  "messageId": 1,
  "action": "block",
  "correct": true,
  "timestamp": "2024-02-11T10:00:00.000Z"
}
```
Records a scored Accept/Block attempt. Returns a summary of that user's stats so far.

### Log Button Click
```http
POST /api/log-button-click
Content-Type: application/json

{
  "userId": "user_123",
  "action": "accept"
}
```
Records a single raw button-click event to the `button_click_logs` table. Used for interaction logging (every button press, including navigation), separate from the scored attempts saved via `/api/save-progress`.

### Get User Statistics
```http
GET /api/user-stats/:userId
```
Returns the stored statistics object for a single user (or `{ "success": false, "message": "User not found" }` if no record exists).

### Export All Data
```http
GET /api/export?key=YOUR_EXPORT_KEY
```
Downloads a complete snapshot of every user's data as a timestamped JSON file, shaped like:

```json
{
  "users": [
    {
      "userId": "user_1234567890_abc123",
      "userName": "User_user_1234567890_abc123",
      "firstAttempt": "2024-02-11T10:00:00.000Z",
      "lastActivity": "2024-02-11T10:15:00.000Z",
      "attempts": [
        {
          "messageId": 1,
          "action": "block",
          "correct": true,
          "timestamp": "2024-02-11T10:00:00.000Z"
        }
      ],
      "summary": {
        "totalAttempts": 5,
        "correctAnswers": 4,
        "incorrectAnswers": 1,
        "questionsAsked": 0,
        "messagesCompleted": [1, 2, 3, 4, 5]
      }
    }
  ]
}
```

Requires the `key` query parameter to match your `EXPORT_KEY` environment variable, or the request is rejected with a 403.

Notes on the data:
- `questionsAsked` currently always stays at 0 since Question clicks aren't sent to the server as scored attempts (see "What Gets Tracked" above).
- `messagesCompleted` is not deduplicated — a message attempted more than once will appear multiple times in the array.

## Viewing and Exporting Data

Besides `/api/export`, you can connect directly to the PostgreSQL database with any standard Postgres client:

- **pgAdmin** (GUI): register a new server using your database's **external** connection details (hostname, port, database, username, password — available from your hosting provider's dashboard). Browse tables under Databases > your database > Schemas > public > Tables, or run custom SQL via the Query Tool.
- **`psql`** (command line): `psql -h <host> -p 5432 -U <username> -d <database>`

Useful queries:
```sql
SELECT * FROM users;
SELECT * FROM attempts ORDER BY ts DESC LIMIT 50;
SELECT user_id, COUNT(*) FROM attempts GROUP BY user_id;
```

To export a table to CSV in pgAdmin: right-click the table > Import/Export Data > Export, format CSV, check "Header".

To back up the entire database (schema + data) for safekeeping or migrating to a new instance before it expires: right-click the database itself > Backup, format Plain or Custom.

## Customization

### Adding More Messages

Edit `messages.json`. Each message needs a `correctFeedback`, `questionFeedback`, and `incorrectFeedback` string, plus a `cues` array shown after the answer:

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
  "correctFeedback": "Good catch! The domain 'paypal-security-check.net' isn't PayPal's real domain (paypal.com), and legitimate account issues are handled by logging in directly through the app or official site.",
  "incorrectFeedback": "This is smishing! The URL doesn't match PayPal's real domain, and the message uses urgency to pressure you into clicking without checking carefully."
}
```

Since `correctAction` only ever has two possible values (`accept` or `block`), there's only ever one possible wrong action per message — so `incorrectFeedback` is a single string rather than one per action.

### Changing Server Port

Edit `server.js`:

```javascript
const PORT = 8000; // Change to your preferred port
```

No changes are needed in `script.js` — it derives the API URL automatically from `window.location.origin`, so it will follow whatever port the page is served on.

## Deployment

This project is designed to run on any host that supports a persistent Node.js process plus a PostgreSQL database. [Render](https://render.com) has a free tier that supports both.

1. **Push your project to GitHub** — Render deploys from a connected Git repository.
2. **Create a free PostgreSQL database** on Render (New > PostgreSQL). Once it's provisioned, copy its **Internal Database URL** (for your web service to use) and note its **External** connection details separately (for connecting your own tools like pgAdmin, since Internal URLs only resolve inside Render's network).
3. **Create a Web Service** on Render (New > Web Service), connect your repo, and set:
   - Build command: `npm install`
   - Start command: `npm start`
4. **Set environment variables** on the web service: `DATABASE_URL` (the Internal Database URL from step 2) and `EXPORT_KEY` (a private string you choose).
5. **Deploy**, then verify by visiting `https://your-app-name.onrender.com/menu.html`.

### Important: free-tier database expiration

Render's free PostgreSQL databases are deleted 30 days after creation. Export your data well before that deadline — don't wait until the last day, in case something goes wrong with the export. See [Viewing and Exporting Data](#viewing-and-exporting-data) above for export options.

### Development

With auto-restart on file changes:

```bash
npm run dev
```

## Security Notes

- Keep your `EXPORT_KEY` private — anyone with it can download all participant data via `/api/export`.
- This is a research prototype, not a hardened production system. For any deployment beyond a small, trusted study:
  - Add proper user authentication
  - Restrict database network access rather than allowing connections from anywhere
  - Implement rate limiting
  - Add stricter input validation
  - Rotate `EXPORT_KEY` and database credentials periodically

## Credits

Based on the What.Hack theoretical framework for cybersecurity awareness training through role-playing and situated learning.