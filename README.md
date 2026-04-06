# Smart Learning Guidance System for Consistent Study Habits

A comprehensive full-stack solution designed to help students maintain consistent study patterns through data tracking and AI-driven motivational guidance.

## Core Philosophical Pillar
The system focuses on **Consistency over Intensity**. It rewards the "Streak" behavior and provides automated rule-based guidance to prevent burnout and ensure academic goals are met on time.

## Documentation Assets
- [System Architecture & Logic Flow](file:///d:/CCP%20PROJECT/ARCHITECTURE.md)
- [API Examples](file:///d:/CCP%20PROJECT/README.md#api-endpoints--examples)

1. **User Auth**: JWT-protected registration and login.
2. **Profile Management**: Academic details and study preferences.
3. **Study Goals**: CRUD for tracking subject-specific targets.
4. **Session Tracking**: Log study time and calculate streaks.
5. **Logic Layer**: AI-driven guidance for consistency, over-study, and goal adjustments.
6. **Analytics**: Weekly consistency, subject-wise distribution, and habit scores.

## Installation

1. Clone the repository or extract the files.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables in `.env`:
   ```env
   PORT=5000
   MONGO_URI=your_mongodb_uri
   JWT_SECRET=your_jwt_secret
   NODE_ENV=development
   ```
4. Start the server:
   ```bash
   npm run dev
   ```

## API Endpoints & Examples

### Auth
- `POST /api/auth/register`
  - Body: `{ "name": "John", "email": "john@example.com", "password": "password123" }`
  - Response: `{ "success": true, "message": "...", "data": { "token": "..." } }`
- `POST /api/auth/login`
  - Body: `{ "email": "john@example.com", "password": "password123" }`

### Profile (Protected)
- `GET /api/profile`
- `PUT /api/profile`
  - Body: `{ "academicDetails": { "course": "CS", "semester": "4" }, "preferences": { "dailyStudyHours": 5 } }`

### Study Goals (Protected)
- `POST /api/goals`
  - Body: `{ "subject": "Math", "topic": "Calculus", "targetHours": 10, "deadline": "2026-05-01" }`
  - *Note: Prevents duplicate active goals for the same subject.*

### Study Sessions (Protected)
- `POST /api/sessions/start` - Start active tracking
  - Body: `{ "subject": "Math" }`
- `POST /api/sessions/end/:id` - Complete active session
- `POST /api/sessions/log` - Manual entry
  - Body: `{ "subject": "History", "duration": 45 }`

### Progress & Analytics (Protected)
- `GET /api/analytics`
  - Response Schema:
    ```json
    {
      "success": true,
      "data": {
        "totalHours": "12.50",
        "subjectStats": { "Math": 600, "CS": 150 },
        "consistency": { "weeklyPercentage": "85.71", "streak": 5, "habitScore": 82 },
        "guidance": [ { "type": "success", "message": "..." } ]
      }
    }
    ```

## Quick Start (Windows)

### 1. Start the Backend
Open a terminal and navigate to the `backend` folder:
```powershell
cd backend
npm install
npm run dev
```

### 2. Start the Frontend
Open a **new** terminal and navigate to the `frontend` folder:
```powershell
cd frontend
npm install
npm run dev
```

> [!NOTE]
> The backend server runs at `http://localhost:5000`.
> The frontend environment is already configured in `frontend/.env`.

---

## Detailed Installation

### Backend Setup
1. Navigate to the backend:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server:
   ```bash
   npm run dev
   ```

### Frontend Setup
1. Navigate to the frontend:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run development server:
   ```bash
   npm run dev
   ```

## Key Frontend Features
- **Interactive Dashboard**: Modern welcome screen with AI-guidance cards.
- **Focus Mode**: Real-time timer for study sessions that syncs with backend.
- **Goal Progress**: Visual progress bars for academic targets.
- **Charts & Graphs**: Subject distribution and consistency visualization using Chart.js.

## Project Structure
```
├── backend/            # Express.js Server
│   ├── config/         # DB configuration
│   ├── controllers/    # API Logic
│   ├── models/         # Mongoose schemas
│   ├── routes/         # Endpoints
│   └── server.js       # Entry point
├── frontend/           # React application
│   ├── src/
│   │   ├── components/ # Reusable UI components
│   │   ├── pages/      # Route pages
│   │   ├── services/   # API (Axios) integration
│   │   └── routes/     # App routing logic
├── ARCHITECTURE.md     # Detailed technical flow
└── README.md           # Setup instructions
```
