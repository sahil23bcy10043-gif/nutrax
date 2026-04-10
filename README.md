# NutraX - Intelligent Nutrition System

An AI-powered smart nutrition assistant that learns, adapts, and evolves with you.

---

## Features

- **AI-Driven Meal Recommendations** - Personalized breakfast, lunch, dinner, and snack suggestions based on your profile, goals, and behavior patterns
- **Smart Craving Interceptor** - Detects unhealthy cravings and instantly suggests healthier alternatives matching the same taste profile
- **Behavioral Learning** - The system learns from every interaction - accepted meals, skipped items, and feedback
- **Explainable AI** - Every recommendation includes a "Why this was suggested" explanation
- **Dashboard & Analytics** - Daily meal plans, calorie tracking, weekly insights, habit streaks, and health scoring
- **Interactive Onboarding** - 6-step wizard that adapts questions based on your answers

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router) |
| Backend | Express.js |
| Database | SQLite (sql.js) |
| Auth | JWT + bcrypt |
| Styling | Vanilla CSS |
| Icons | Custom SVG |

---

## Setup Instructions

### Prerequisites
- Node.js v18+ installed

### 1. Install Backend Dependencies

```bash
cd backend
npm install
```

### 2. Install Frontend Dependencies

```bash
cd frontend
npm install
```

### 3. Start the Backend Server

```bash
cd backend
npm start
```

The API will run on `http://localhost:5000`

### 4. Start the Frontend Dev Server

```bash
cd frontend
npm run dev
```

The app will run on `http://localhost:3000`

---

## Sample Test Data

After starting the servers:

1. Navigate to `http://localhost:3000`
2. Click "Get Started" and create an account
3. Complete the onboarding wizard:
   - Dietary type: Vegetarian
   - Cuisines: Indian, South Indian
   - Goals: Weight Loss
   - Budget: Low
   - Junk frequency: 3x/week
4. You'll receive personalized meal recommendations immediately

### Test the Craving Interceptor

Try entering these cravings:
- "pizza" -> Whole Wheat Veggie Pizza
- "chips" -> Roasted Makhana
- "burger" -> Grilled Paneer Tikka Wrap
- "ice cream" -> Frozen Banana Nice Cream
- "samosa" -> Baked Veggie Momos

---

## Project Structure

```
nutrax/
├── backend/
│   ├── src/
│   │   ├── server.js              # Express app entry point
│   │   ├── config/database.js     # SQLite setup
│   │   ├── middleware/            # Auth & error handling
│   │   ├── routes/               # API route definitions
│   │   ├── controllers/          # Request handlers
│   │   ├── services/
│   │   │   ├── recommendationEngine.js  # Core AI logic
│   │   │   ├── cravingInterceptor.js    # Smart swap engine
│   │   │   └── learningEngine.js        # Behavioral learning
│   │   └── data/
│   │       ├── foods.json         # 90+ food items
│   │       └── swaps.json         # 40+ swap mappings
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.js            # Landing page
│   │   │   ├── login/page.js
│   │   │   ├── signup/page.js
│   │   │   ├── onboarding/page.js
│   │   │   └── dashboard/
│   │   │       ├── page.js        # Main dashboard
│   │   │       ├── meals/page.js
│   │   │       ├── cravings/page.js
│   │   │       ├── analytics/page.js
│   │   │       └── profile/page.js
│   │   ├── components/icons/      # SVG icon library
│   │   └── lib/
│   │       ├── api.js             # API client
│   │       └── auth.js            # Auth context
│   └── package.json
│
└── README.md
```

---

## Architecture

### Intelligence System

The system simulates AI behavior through:

1. **Memory** - SQLite persists all user data, preferences, meal history, and feedback
2. **Learning** - Confidence scores update with every interaction (accept, skip, like, dislike)
3. **Logic** - Conditional rules enforce calorie targets, dietary restrictions, budget limits, and allergy exclusions
4. **Intelligence** - Weighted scoring algorithm considers 15+ factors to rank food recommendations
