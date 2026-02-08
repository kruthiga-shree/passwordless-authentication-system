const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const BiometricAnalyzer = require("./biometricAnalyzer");

const app = express();

const JWT_SECRET = "your-secret-key-change-in-production";

app.use(cors());
app.use(express.json({ limit: "50mb" }));

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "shree@28",
  database: "database"
});

db.connect((err) => {
  if (err) {
    console.error("❌ Database connection failed:", err);
  } else {
    console.log("✅ Connected to MySQL database");
    initializeDatabase();
  }
});

/**
 * Initialize database with required biometric table
 */
function initializeDatabase() {
  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      biometric_profiles JSON,
      enrollment_count INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `;

  db.query(createTableQuery, (err) => {
    if (err) {
      console.error("❌ Error creating table:", err);
    } else {
      console.log("✅ Users table ready");
    }
  });
}

/**
 * Signup endpoint - Initial biometric enrollment
 */
app.post("/api/signup", (req, res) => {
  const { email, biometricProfile } = req.body;

  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  if (!biometricProfile) {
    return res.status(400).json({ message: "Biometric profile is required" });
  }

  // Check if user exists
  db.query("SELECT * FROM users WHERE email = ?", [email], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: err.message });
    }

    if (results.length > 0) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Create new user with biometric profile
    const profilesArray = [biometricProfile];
    const profilesJSON = JSON.stringify(profilesArray);

    db.query(
      "INSERT INTO users (email, biometric_profiles, enrollment_count) VALUES (?, ?, ?)",
      [email, profilesJSON, 1],
      (err) => {
        if (err) {
          console.error("❌ Signup error:", err);
          return res.status(500).json({ message: "Failed to create user" });
        }

        // Generate JWT token
        const token = jwt.sign({ email }, JWT_SECRET, { expiresIn: "7d" });

        res.json({
          success: true,
          message: "Signup successful! Biometric profile enrolled.",
          token,
          email
        });
      }
    );
  });
});

/**
 * Login endpoint - Biometric verification
 */
app.post("/api/login", (req, res) => {
  const { email, biometricProfile } = req.body;

  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  if (!biometricProfile) {
    return res.status(400).json({ message: "Biometric profile is required" });
  }

  db.query("SELECT * FROM users WHERE email = ?", [email], (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(401).json({ 
        success: false,
        message: "User not found. Please signup first." 
      });
    }

    const user = results[0];
    const enrolledProfiles = JSON.parse(user.biometric_profiles || "[]");

    if (enrolledProfiles.length === 0) {
      return res.status(401).json({ 
        success: false,
        message: "No biometric profile found. Please signup first." 
      });
    }

    // Compare with all enrolled profiles
    let bestScore = 0;
    let scores = [];

    enrolledProfiles.forEach((enrolledProfile, index) => {
      const keyboardComparison = BiometricAnalyzer.compareKeyboardProfiles(
        enrolledProfile.keyboard,
        biometricProfile.keyboard
      );

      const mouseComparison = BiometricAnalyzer.compareMouseProfiles(
        enrolledProfile.mouse,
        biometricProfile.mouse
      );

      const authScore = BiometricAnalyzer.calculateAuthScore(
        keyboardComparison,
        mouseComparison
      );

      scores.push({
        profileIndex: index,
        keyboardScore: keyboardComparison.score,
        mouseScore: mouseComparison.score,
        authScore
      });

      bestScore = Math.max(bestScore, authScore);
    });

    const isAuthenticated = BiometricAnalyzer.isAuthenticated(bestScore, 65);

    if (isAuthenticated) {
      // Add new profile to enrollment for continuous learning
      enrolledProfiles.push(biometricProfile);

      // Keep last 10 profiles for continuous improvement
      if (enrolledProfiles.length > 10) {
        enrolledProfiles.shift();
      }

      db.query(
        "UPDATE users SET biometric_profiles = ?, enrollment_count = enrollment_count + 1 WHERE email = ?",
        [JSON.stringify(enrolledProfiles), email],
        (err) => {
          if (err) {
            console.error("❌ Error updating profiles:", err);
          }
        }
      );

      const token = jwt.sign({ email }, JWT_SECRET, { expiresIn: "7d" });

      res.json({
        success: true,
        message: "Authentication successful!",
        token,
        email,
        authScore: bestScore,
        details: scores[scores.indexOf(scores.find(s => s.authScore === bestScore))]
      });
    } else {
      res.status(401).json({
        success: false,
        message: `Authentication failed. Score: ${bestScore}% (need 65%)`,
        authScore: bestScore,
        details: scores[scores.indexOf(scores.find(s => s.authScore === bestScore))]
      });
    }
  });
});

/**
 * Enroll additional biometric profiles for the same user
 * Helps improve authentication accuracy
 */
app.post("/api/enroll", (req, res) => {
  const { email, token, biometricProfile } = req.body;

  if (!token || !email) {
    return res.status(400).json({ message: "Token and email are required" });
  }

  try {
    jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  if (!biometricProfile) {
    return res.status(400).json({ message: "Biometric profile is required" });
  }

  db.query("SELECT * FROM users WHERE email = ?", [email], (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const user = results[0];
    const enrolledProfiles = JSON.parse(user.biometric_profiles || "[]");

    enrolledProfiles.push(biometricProfile);

    // Keep last 10 profiles
    if (enrolledProfiles.length > 10) {
      enrolledProfiles.shift();
    }

    db.query(
      "UPDATE users SET biometric_profiles = ? WHERE email = ?",
      [JSON.stringify(enrolledProfiles), email],
      (err) => {
        if (err) {
          return res.status(500).json({ message: "Failed to enroll profile" });
        }

        res.json({
          success: true,
          message: "Biometric profile enrolled successfully!",
          totalProfiles: enrolledProfiles.length
        });
      }
    );
  });
});

/**
 * Get user profile (for testing/debugging)
 */
app.get("/api/user/:email", (req, res) => {
  const { email } = req.params;

  db.query("SELECT email, enrollment_count, updated_at FROM users WHERE email = ?", [email], (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      email: results[0].email,
      enrollmentCount: results[0].enrollment_count,
      updatedAt: results[0].updated_at
    });
  });
});

// Keep old auth endpoint for backward compatibility
app.post("/auth", (req, res) => {
  console.log("⚠️  DEPRECATED: Using old /auth endpoint. Please use /api/signup or /api/login");

  const { email } = req.body;

          }
        );
      
    
  


app.listen(5000, () => {
  console.log("🚀 Backend running on port 5000");
  console.log("✨ Biometric Authentication System Active");
});