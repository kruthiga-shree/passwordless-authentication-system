# 📖 Detailed Setup Guide

## Prerequisites

- **Node.js** (v14 or higher) - [Download](https://nodejs.org/)
- **npm** (comes with Node.js)
- **MySQL Server** - [Download](https://dev.mysql.com/downloads/mysql/)
- **Git** (optional) - [Download](https://git-scm.com/)

## Step-by-Step Installation

### 1. Start MySQL Server

**Windows:**
```bash
# If installed as service, it should start automatically
# Or manually:
"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe"
```

**Mac:**
```bash
# Using Homebrew
brew services start mysql
```

**Linux:**
```bash
sudo systemctl start mysql
```

### 2. Create Database

**Method 1: MySQL Command Line**
```bash
mysql -u root -p
```

```sql
CREATE DATABASE database;
USE database;
SHOW TABLES;
```

**Method 2: MySQL Workbench**
- Open MySQL Workbench
- Create new connection
- Create new database named `database`
- The tables will be auto-created when backend starts

### 3. Backend Setup

```bash
# Navigate to backend folder
cd path/to/risk_auth/backend

# Install dependencies
npm install

# Verify installation
npm list
```

**Update Database Credentials** (if different from defaults):

Edit `backend/server.js`:
```javascript
const db = mysql.createConnection({
  host: "localhost",
  user: "root",           // Your MySQL user
  password: "shree@28",   // Your MySQL password
  database: "database"
});
```

**Test Backend:**
```bash
npm start
```

You should see:
```
✅ Connected to MySQL database
✅ Users table ready
🚀 Backend running on port 5000
✨ Biometric Authentication System Active
```

### 4. Frontend Setup

**In a new terminal:**
```bash
# Navigate to frontend folder
cd path/to/risk_auth/frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

You should see:
```
  VITE v7.2.4  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  press h + enter to show help
```

## 💻 Running the Application

**Two terminals needed:**

**Terminal 1 - Backend:**
```bash
cd risk_auth/backend
npm start
```

**Terminal 2 - Frontend:**
```bash
cd risk_auth/frontend
npm run dev
```

**Access the app:**
- Open browser
- Go to `http://localhost:5173` (or shown port)
- Start with Signup or Login

## 🧪 Testing Workflow

### Complete User Journey

1. **Open Frontend:**
   - Navigate to `http://localhost:5173`

2. **Signup:**
   ```
   - Click "Signup here" link
   - Enter email: test@example.com
   - Click "Continue"
   - Type: "I love biometric authentication"
   - Click "Register"
   - See confirmation, redirected to dashboard
   ```

3. **Logout and Login:**
   ```
   - Click "Logout" on dashboard
   - You're on Login page
   - Enter same email: test@example.com
   - Type similarly: "I love biometric authentication"
   - Click "Login"
   - Should authenticate (aim for 80%+ match)
   - Redirected to dashboard
   ```

4. **Test Different Typing:
   ```
   - Logout and retry login
   - Type faster/slower or different text
   - Watch score change
   - Below 65% will fail
   ```

5. **Enroll More Profiles:**
   ```
   - On Dashboard, scroll to "Enroll Additional Profile"
   - Type sample text
   - Click "Enroll Profile"
   - Total enrollments should increase
   - This improves future auth accuracy
   ```

### Browser Console Testing

In browser console (F12 → Console):
```javascript
// Check localStorage
localStorage.getItem('token')
localStorage.getItem('email')

// Clear data (for testing)
localStorage.clear()
```

## 🔍 Debugging

### Check Backend is Running
```bash
curl http://localhost:5000/api/user/test@example.com
```

Should return:
```json
{"message": "User not found"}
```

### Check Database
```bash
mysql -u root -p
USE database;
SELECT * FROM users;
```

### Browser DevTools Network Tab
1. Open DevTools (F12)
2. Go to Network tab
3. Perform login/signup
4. Check requests:
   - POST to `http://localhost:5000/api/signup` or `/api/login`
   - Should see response with token

### Console Logs
Check for errors:
1. Backend console (Node.js terminal)
2. Browser console (F12 → Console)
3. Browser Network tab (F12 → Network)

## 🆘 Common Issues & Solutions

### Issue: "Cannot find module 'jsonwebtoken'"

**Solution:**
```bash
cd backend
npm install jsonwebtoken bcryptjs
npm start
```

### Issue: "MySQL connection failed"

**Check:**
1. Is MySQL running?
   ```bash
   mysql -u root -p
   ```

2. Correct credentials in `server.js`?
   ```javascript
   user: "root",           // Check this
   password: "shree@28",   // Check this
   ```

3. Database exists?
   ```sql
   SHOW DATABASES;
   ```

### Issue: CORS errors in browser

**Ensure backend running with CORS enabled:**
- Check `server.js` has `app.use(cors())`
- Restart backend if changed
- Check Network tab for actual error

### Issue: "Port 5000 already in use"

**Solution:**
```bash
# Kill process using port 5000
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Mac/Linux
lsof -i :5000
kill -9 <PID>

# Or change port in server.js:
app.listen(5001, () => {...})
```

### Issue: "Biometric data not captured"

**Check:**
1. Type at least 3-4 characters
2. Move mouse while typing
3. Check frontend console for errors
4. Ensure input field is focused

## 📱 Development Tools

### Recommended VS Code Extensions
- **ES7+ React/Redux/React-Native snippets**
- **Thunder Client** (API testing)
- **MySQL** (database viewer)
- **Prettier** (code formatting)

### Database GUI Tools
- **MySQL Workbench** (official)
- **DBeaver** (free, cross-platform)
- **phpMyAdmin** (web-based)
- **Sequel Pro** (Mac only)

### API Testing
- **Thunder Client** (VS Code)
- **Postman** (web/desktop)
- **Insomnia** (desktop)
- **cURL** (command line)

## 📊 Production Checklist

Before deploying to production:

- [ ] Change JWT_SECRET in `server.js`
- [ ] Use environment variables for config
- [ ] Enable HTTPS/SSL
- [ ] Set up database backups
- [ ] Enable logging and monitoring
- [ ] Add rate limiting
- [ ] Implement input validation
- [ ] Add error tracking (e.g., Sentry)
- [ ] Test with real users
- [ ] Set up deployment pipeline
- [ ] Configure proper error pages
- [ ] Test on mobile devices

## 🚀 Production Deployment

### Backend (Node.js)
1. Use **PM2** or **Forever** for process management
2. Use **Nginx** or **Apache** as reverse proxy
3. Enable **SSL/TLS** certificates
4. Use **MySQL** production instance
5. Set up **automated backups**

### Frontend (React)
1. Build: `npm run build`
2. Deploy to:
   - **Vercel** (easiest)
   - **Netlify**
   - **AWS S3 + CloudFront**
   - **GitHub Pages**
   - **Your own server**

### Example PM2 Setup
```bash
npm install -g pm2
pm2 start server.js --name "biometric-auth"
pm2 save
pm2 startup
```

## 📚 Additional Resources

- [Express.js Documentation](https://expressjs.com/)
- [React Documentation](https://react.dev/)
- [MySQL Documentation](https://dev.mysql.com/doc/)
- [JWT.io](https://jwt.io/)
- [Web Security Best Practices](https://owasp.org/)

## 🎯 Next Steps

After successful setup:
1. Explore the code
2. Customize styling
3. Add database persistence
4. Implement additional features
5. Deploy to production
6. Gather user feedback
7. Iterate and improve

---

**Need Help?**
- Check error messages carefully
- Review browser console logs
- Check backend terminal output
- Verify all connections and credentials
- Try restarting terminals and services
