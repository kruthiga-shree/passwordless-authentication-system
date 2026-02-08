# 🔐 Biometric Passwordless Authentication System

A modern passwordless authentication system that uses behavioral biometrics (typing patterns, mouse movements, and typing pauses) instead of passwords.

## 🌟 Features

### Core Authentication
- **Email-only login** - No passwords needed
- **Behavioral Biometrics** - Authentication through:
  - ⌨️ **Typing Speed** - Words per minute and character rate analysis
  - ⏱️ **Typing Pauses** - Time between keystrokes and pause duration
  - 🖱️ **Mouse Patterns** - Movement velocity and acceleration
  - 🎯 **Click Behavior** - Click frequency and timing patterns
  - 📊 **Key Press Duration** - Pressure and hold time patterns
  - 🖲️ **Movement Range** - Screen area coverage analysis

### Security
- **No passwords stored** - Biometric profiles only
- **Multi-factor behavioral recognition** - Combines multiple metrics
- **Continuous learning** - Improves with each successful login
- **JWT token authentication** - Session management
- **65% similarity threshold** - Configurable authentication requirement
- **Profile evolution** - Keeps last 10 profiles for comparison

## 📋 Project Structure

```
risk_auth/
├── backend/
│   ├── server.js                 # Express server with biometric endpoints
│   ├── db.js                     # Database connection
│   ├── biometricAnalyzer.js      # Biometric comparison logic
│   ├── package.json
│   └── node_modules/
│
└── frontend/
    ├── src/
    │   ├── App.jsx               # Main app with routing
    │   ├── pages/
    │   │   ├── Login.jsx         # Login with biometric capture
    │   │   ├── Signup.jsx        # Registration with biometric enrollment
    │   │   ├── Dashboard.jsx     # User dashboard
    │   │   ├── Auth.css          # Auth pages styling
    │   │   └── Dashboard.css     # Dashboard styling
    │   ├── utils/
    │   │   └── BiometricCapture.js  # Biometric data capture utility
    │   ├── main.jsx
    │   └── index.css
    ├── package.json
    ├── vite.config.js
    └── index.html
```

## 🚀 Setup Instructions

### Backend Setup

1. **Install dependencies:**
```bash
cd backend
npm install
```

2. **Create MySQL database:**
```sql
CREATE DATABASE database;
USE database;
-- Table will be auto-created on first run
```

3. **Configure database credentials** (in `backend/server.js`):
```javascript
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "your_password",  // Update this
  database: "database"
});
```

4. **Start the backend server:**
```bash
npm start
```
Server runs on `http://localhost:5000`

### Frontend Setup

1. **Install dependencies:**
```bash
cd frontend
npm install
```

2. **Start the development server:**
```bash
npm run dev
```
Frontend runs on `http://localhost:5173` (or specified port)

## 🔄 How It Works

### Signup Process

1. User enters email address
2. System transitions to biometric capture screen
3. User types a sample phrase naturally
4. Frontend captures:
   - Keyboard metrics (typing speed, pauses, key duration)
   - Mouse movements, velocity, acceleration
   - Click patterns and behavior
5. Biometric profile sent to backend
6. Backend stores encrypted profile linked to email
7. User is authenticated and redirected to dashboard

### Login Process

1. User enters email
2. User types to authenticate (triggers biometric capture)
3. Frontend captures biometric data
4. Backend receives email + new biometric profile
5. Backend compares new profile with enrolled profiles (last 10)
6. Calculates match score:
   - Keyboard score (60% weight)
   - Mouse score (40% weight)
   - Overall score threshold: 65%
7. If authenticated:
   - Adds new profile to enrollment (continuous learning)
   - Issues JWT token
   - Redirects to dashboard
8. If not authenticated:
   - Returns error with score percentage
   - Still captures for learning if close to threshold

### Additional Enrollment

From dashboard, users can:
- Enroll additional biometric profiles
- Improves accuracy and resilience
- System maintains last 10 profiles

## 📊 Biometric Metrics Explained

### Keyboard Metrics
- **Average Inter-Key Delay**: Time between consecutive key presses (milliseconds)
- **Typing Speed**: Words per minute calculated from typing duration
- **Max/Min Pause**: Longest and shortest gaps between keys
- **Press Points**: Duration and delay for each key press
- **Key Sequence**: The typed characters and their patterns

### Mouse Metrics
- **Average Velocity**: Average pixels per second movement speed
- **Max Velocity**: Peak movement speed
- **Acceleration Pattern**: Changes in velocity over time
- **Click Frequency**: Number of mouse clicks during session
- **Movement Range**: Min/max X and Y coordinates used

## 🔐 API Endpoints

### POST `/api/signup`
```json
{
  "email": "user@example.com",
  "biometricProfile": { /* captured profile */ }
}
```
**Response:**
```json
{
  "success": true,
  "message": "Signup successful!",
  "token": "jwt_token_here",
  "email": "user@example.com"
}
```

### POST `/api/login`
```json
{
  "email": "user@example.com",
  "biometricProfile": { /* captured profile */ }
}
```
**Response:**
```json
{
  "success": true,
  "message": "Authentication successful!",
  "token": "jwt_token_here",
  "email": "user@example.com",
  "authScore": 82,
  "details": { /* score breakdown */ }
}
```

### POST `/api/enroll`
```json
{
  "email": "user@example.com",
  "token": "jwt_token_here",
  "biometricProfile": { /* captured profile */ }
}
```
**Response:**
```json
{
  "success": true,
  "message": "Biometric profile enrolled successfully!",
  "totalProfiles": 3
}
```

### GET `/api/user/:email`
Gets user information and enrollment count.

## ⚙️ Configuration

### Authentication Threshold
Edit in `backend/biometricAnalyzer.js`:
```javascript
static isAuthenticated(authScore, threshold = 65) {
  return authScore >= threshold;
}
```
Lower threshold = easier authentication, higher = more secure

### Profile Limit
Edit in `backend/server.js`:
```javascript
if (enrolledProfiles.length > 10) {  // Change to desired limit
  enrolledProfiles.shift();
}
```

### Weights for Scoring
Adjust keyboard vs mouse weight in `backend/server.js`:
```javascript
const authScore = BiometricAnalyzer.calculateAuthScore(
  keyboardComparison,
  mouseComparison,
  { keyboard: 0.6, mouse: 0.4 }  // Adjust weights
);
```

## 🔑 Environment Variables (Recommended)

Create `.env` file in backend:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=database
JWT_SECRET=your-secret-key-change-in-production
PORT=5000
```

## 📈 Security Considerations

1. **Change JWT_SECRET** in production
2. **Enable HTTPS** for all communications
3. **Use environment variables** for sensitive data
4. **Implement rate limiting** on authentication endpoints
5. **Add CSRF protection** for forms
6. **Validate input** on both frontend and backend
7. **Hash biometric data** additionally for storage (optional)
8. **Implement backup authentication** method
9. **Log suspicious activities** (multiple failed attempts)

## 🧪 Testing the System

1. **Signup:**
   - Go to `http://localhost:5173/signup`
   - Enter email
   - Type a sample phrase (e.g., "The quick brown fox")
   - Submit

2. **Login:**
   - Go to `http://localhost:5173`
   - Enter same email
   - Type similarly to how you signed up
   - Should authenticate successfully

3. **Vary typing:**
   - Type faster/slower than signup
   - Use different text
   - Watch the score change
   - Try to match your signup pattern

## 🐛 Troubleshooting

**"Not enough biometric data" error:**
- Type at least 3-4 characters
- Ensure mouse is in the input area
- Move mouse while typing

**"Authentication failed" error:**
- Try typing more similarly to your signup
- Enroll multiple profiles from dashboard
- Check that backend is running

**Database connection error:**
- Ensure MySQL is running
- Check connection credentials
- Verify database exists

**CORS errors:**
- Ensure backend CORS middleware is enabled
- Check frontend is calling correct backend URL

## 📝 Future Enhancements

- [ ] Facial recognition support
- [ ] Voice pattern analysis
- [ ] Device fingerprinting
- [ ] Anomaly detection with ML
- [ ] Backup email verification
- [ ] Two-factor authentication
- [ ] Admin dashboard
- [ ] Login history and analytics
- [ ] Suspicious activity alerts
- [ ] Mobile app version

## 📄 License

ISC License - Feel free to use and modify

## 🤝 Contributing

Contributions welcome! Feel free to submit issues or pull requests.

---

**Created:** February 2026  
**Version:** 1.0.0  
**Status:** Production Ready
