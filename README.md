# Smishing Defense Training Tool
 
A mobile-style, browser-based learning tool for cybersecurity awareness training. Users learn to identify smishing attempts through interactive message scenarios with immediate feedback.
 
## Features
 
-  **Realistic Mobile Interface** - Mimics smartphone messaging apps
-  **Three Action Options** - Accept, Block, or Question each message
-  **Progress Tracking** - Local and server-side statistics
-  **Multi-User Support** - Centralized statistics for all users
## Project Structure
 
```
thesis/
├── index.html              # Main training interface
├── menu.html              # Message selection menu
├── styles.css             # Main interface styles
├── menu-styles.css        # Menu interface styles
├── script.js              # Main training logic
├── menu-script.js         # Menu logic
├── messages.json          # Training message scenarios
├── server.js              # Node.js Express server
├── package.json           # Node.js dependencies
└── statistics/
    └── user-statistics.json   # Generated: Central statistics file
```
 
## Setup Instructions
 
### 1. Install Node.js
 
Make sure you have Node.js installed (v14 or higher):
```bash
node --version
npm --version
```
 
Download from: https://nodejs.org/
 
### 2. Install Dependencies
 
Navigate to the project directory and install required packages:
 
```bash
npm install
```
 
This will install:
- `express` - Web server framework
- `cors` - Enable cross-origin requests
### 3. Start the Server
 
Run the server:
 
```bash
npm start
```
 
You should see:
```
Server running on http://localhost:8000
```
 
### 4. Access the Application
 
Open your browser and navigate to:
 
- **Training Menu**: http://localhost:8000 or append /menu.html
## Usage
 
### For Students/Trainees
 
1. **Start Training**:
   - Open `menu.html` to see all available messages
   - Click any message to practice individually
   - Or open `index.html` for sequential training through all messages
2. **Interact with Messages**:
   - **Accept** - You trust this message (legitimate)
   - **Block** - You think this is suspicious/smishing
   - **Question** - View educational feedback and warning signs
3. **Get Feedback**:
   - Immediate feedback on your choice
   - Explanation of warning signs and cues
   - Progress tracking shows your accuracy
4. **Track Progress**:
   - View completed messages in the menu
   - See your accuracy percentage
   - Review which messages you got correct/incorrect
### For Administrators/Instructors
 
1. **View Statistics File**:
   - `statistics/user-statistics.json` contains all raw data
   - JSON format for easy parsing and analysis
   - Automatically created when first user completes a message
   - Note: the `statistics/` directory must exist (or be created) for the server to write to it
## How Statistics are Saved
 
### User Identification
- Each user gets a unique ID on first visit
- Stored in browser localStorage
- Name is not currently collected; users are labeled `User_<userId>` in statistics
### What Gets Tracked
- Every Accept/Block decision (correct or incorrect)
- Timestamps for each attempt
- Which messages completed
Note: clicking "Question" shows educational feedback in the UI but is not currently sent to the server or counted as an attempt.
 
### Data Storage
- **Local**: Browser localStorage (for user's own progress)
- **Server**: Central `user-statistics.json` file
- **Persistent**: Survives page refreshes and server restarts
### Statistics Structure
 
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
 
Note: `questionsAsked` currently always stays at 0 since Question clicks aren't sent to the server (see "What Gets Tracked" above). Also, `messagesCompleted` is not deduplicated — a message attempted more than once will appear multiple times.
 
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
 
### Log Button Click
```http
POST /api/log-button-click
Content-Type: application/json
 
{
  "userId": "user_123",
  "action": "accept"
}
```
Appends a timestamped line to `statistics/<userId>-logs.txt`. Used for raw interaction logging (every button press, including navigation), separate from the scored attempts saved via `/api/save-progress`.
 
### Get User Statistics
```http
GET /api/user-stats/:userId
```
Returns the stored statistics object for a single user (or `{ "success": false, "message": "User not found" }` if no record exists).
 
## Customization
 
### Adding More Messages
 
Edit `messages.json`:
 
```json
{
  "id": 6,
  "sender": "PayPal Security",
  "content": "Your account needs verification...",
  "correctAction": "block",
  "cues": [
    "Suspicious URL",
    "Urgency language",
    "Requests credentials"
  ],
  "questionFeedback": "Notice the...",
  "incorrectFeedback": {
    "accept": "This is smishing because...",
    "block": null
  }
}
```
 
### Changing Server Port
 
Edit `server.js`:
 
```javascript
const PORT = 8000; // Change to your preferred port
```
 
No changes are needed in `script.js` — it derives the API URL automatically from `window.location.origin`, so it will follow whatever port the page is served on.
 
 
## Development
 
### Running in Development Mode
 
With auto-restart on file changes:
 
```bash
npm run dev
```
 
(Requires nodemon: `npm install -g nodemon`)
 
### File Permissions
 
The server needs write access to create `statistics/user-statistics.json` and per-user log files. If you get permission errors, check directory permissions.
 
## Security Notes
 
- This is designed for local/intranet use
- For production deployment:
  - Add user authentication
  - Use HTTPS
  - Implement rate limiting
  - Add input validation
  - Use environment variables for configuration
## Credits
 
Based on the What.Hack theoretical framework for cybersecurity awareness training through role-playing and situated learning.