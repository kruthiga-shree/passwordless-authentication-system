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
    console.error("❌ Database connection failed:", err.message);
    console.error("💡 Make sure MySQL is running and credentials are correct.");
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
      biometric_profile JSON,
      enrollment_count INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `;

  db.query(createTableQuery, (err) => {
    if (err) {
      console.error("❌ Error creating table:", err.message);
    } else {
      console.log("✅ Users table ready");
    }
  });
}

/**
 * Health check endpoint
 */
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Biometric Auth Server Running" });
});

/**
 * Signup endpoint - Initial biometric enrollment
 */
app.post("/api/signup", (req, res) => {
  const { email, biometricProfile } = req.body;

  if (!email) {
    return res.status(400).json({ success: false, message: "Email is required" });
  }

  if (!biometricProfile) {
    return res.status(400).json({ success: false, message: "Biometric profile is required" });
  }

  // Validate biometric profile has enough data
  if (!biometricProfile.keyboard || biometricProfile.keyboard.sampleSize < 3) {
    return res.status(400).json({
      success: false,
      message: "Not enough typing data captured. Please type the full phrase."
    });
  }

  // Check if user already exists
  db.query("SELECT * FROM users WHERE email = ?", [email], (err, results) => {
    if (err) {
      console.error("❌ DB query error:", err.message);
      return res.status(500).json({ success: false, message: "Database error: " + err.message });
    }

    if (results.length > 0) {
      return res.status(400).json({
        success: false,
        message: "User already exists. Please login instead.",
        alreadyExists: true
      });
    }

    // Create new user with biometric profile
    const profilesArray = [biometricProfile];
    const profilesJSON = JSON.stringify(profilesArray);

    db.query(
      "INSERT INTO users (email, biometric_profile, enrollment_count) VALUES (?, ?, ?)",
      [email, profilesJSON, 1],
      (insertErr) => {
        if (insertErr) {
          console.error("❌ Signup insert error:", insertErr.message);
          return res.status(500).json({
            success: false,
            message: "Failed to create user: " + insertErr.message
          });
        }

        console.log(`✅ New user registered: ${email}`);

        // Generate JWT token
        const token = jwt.sign({ email }, JWT_SECRET, { expiresIn: "7d" });

        res.json({
          success: true,
          message: "Registration successful! Your biometric profile has been enrolled.",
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
    return res.status(400).json({ success: false, message: "Email is required" });
  }

  if (!biometricProfile) {
    return res.status(400).json({ success: false, message: "Biometric profile is required" });
  }

  db.query("SELECT * FROM users WHERE email = ?", [email], (err, results) => {
    if (err) {
      console.error("❌ DB query error:", err.message);
      return res.status(500).json({ success: false, message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(401).json({
        success: false,
        message: "User not found. Please register first."
      });
    }

    const user = results[0];
    let enrolledProfiles = [];

    try {
      enrolledProfiles = JSON.parse(user.biometric_profile || "[]");
    } catch (parseErr) {
      console.error("❌ Error parsing biometric profiles:", parseErr.message);
      return res.status(500).json({ success: false, message: "Corrupted biometric profile. Please re-register." });
    }

    if (enrolledProfiles.length === 0) {
      return res.status(401).json({
        success: false,
        message: "No biometric profile found. Please register first."
      });
    }

    // Dynamic threshold: more lenient for users with fewer profiles
    let threshold = 60;
    if (enrolledProfiles.length <= 2) threshold = 45;
    else if (enrolledProfiles.length <= 5) threshold = 55;

    // Compare with all enrolled profiles, take best score
    let bestScore = 0;
    let bestDetails = null;

    enrolledProfiles.forEach((enrolledProfile, index) => {
      try {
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

        const details = {
          profileIndex: index,
          keyboardScore: typeof keyboardComparison === "object" ? keyboardComparison.score : keyboardComparison,
          mouseScore: typeof mouseComparison === "object" ? mouseComparison.score : mouseComparison,
          authScore
        };

        if (authScore > bestScore) {
          bestScore = authScore;
          bestDetails = details;
        }
      } catch (compErr) {
        console.error(`❌ Error comparing profile ${index}:`, compErr.message);
      }
    });

    console.log(`🔐 Login attempt for ${email}: score=${bestScore}%, threshold=${threshold}%`);

    const isAuthenticated = bestScore >= threshold;

    if (isAuthenticated) {
      // Add new profile for continuous learning
      enrolledProfiles.push(biometricProfile);

      // Keep last 10 profiles
      if (enrolledProfiles.length > 10) {
        enrolledProfiles.shift();
      }

      db.query(
        "UPDATE users SET biometric_profile = ?, enrollment_count = enrollment_count + 1 WHERE email = ?",
        [JSON.stringify(enrolledProfiles), email],
        (updateErr) => {
          if (updateErr) {
            console.error("❌ Error updating profiles:", updateErr.message);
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
        threshold,
        details: bestDetails
      });
    } else {
      res.status(401).json({
        success: false,
        message: `Biometric match failed. Score: ${bestScore}% (minimum required: ${threshold}%). Try typing the phrase more naturally.`,
        authScore: bestScore,
        threshold,
        details: bestDetails
      });
    }
  });
});

/**
 * Enroll additional biometric profiles for the same user
 */
app.post("/api/enroll", (req, res) => {
  const { email, token, biometricProfile } = req.body;

  if (!token || !email) {
    return res.status(400).json({ success: false, message: "Token and email are required" });
  }

  try {
    jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ success: false, message: "Invalid or expired token. Please login again." });
  }

  if (!biometricProfile) {
    return res.status(400).json({ success: false, message: "Biometric profile is required" });
  }

  db.query("SELECT * FROM users WHERE email = ?", [email], (err, results) => {
    if (err) {
      return res.status(500).json({ success: false, message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const user = results[0];
    let enrolledProfiles = [];

    try {
      enrolledProfiles = JSON.parse(user.biometric_profile || "[]");
    } catch (e) {
      enrolledProfiles = [];
    }

    enrolledProfiles.push(biometricProfile);

    // Keep last 10 profiles
    if (enrolledProfiles.length > 10) {
      enrolledProfiles.shift();
    }

    db.query(
      "UPDATE users SET biometric_profile = ?, enrollment_count = enrollment_count + 1 WHERE email = ?",
      [JSON.stringify(enrolledProfiles), email],
      (updateErr) => {
        if (updateErr) {
          return res.status(500).json({ success: false, message: "Failed to enroll profile" });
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
 * Get user profile info
 */
app.get("/api/user/:email", (req, res) => {
  const { email } = req.params;

  db.query(
    "SELECT email, enrollment_count, updated_at FROM users WHERE email = ?",
    [email],
    (err, results) => {
      if (err) {
        return res.status(500).json({ success: false, message: "Database error" });
      }

      if (results.length === 0) {
        return res.status(404).json({ success: false, message: "User not found" });
      }

      res.json({
        email: results[0].email,
        enrollmentCount: results[0].enrollment_count,
        updatedAt: results[0].updated_at
      });
    }
  );
});

/** * Real-time match preview endpoint
 * Compares current typing pattern with enrolled profiles during login
 */
app.post("/api/preview-match", (req, res) => {
  const { email, currentProfile } = req.body;

  if (!email || !currentProfile) {
    return res.status(400).json({ success: false, matchScore: 0 });
  }

  db.query("SELECT * FROM users WHERE email = ?", [email], (err, results) => {
    if (err || results.length === 0) {
      return res.status(400).json({ success: false, matchScore: 0 });
    }

    const user = results[0];
    let enrolledProfiles = [];

    try {
      enrolledProfiles = JSON.parse(user.biometric_profile || "[]");
    } catch (e) {
      return res.json({ success: true, matchScore: 0 });
    }

    if (enrolledProfiles.length === 0) {
      return res.json({ success: true, matchScore: 0 });
    }

    // Find best match from all enrolled profiles
    let bestScore = 0;

    enrolledProfiles.forEach((enrolledProfile) => {
      try {
        // Compare with partial keyboard data only (since typing is in progress)
        const keyboardComparison = BiometricAnalyzer.compareKeyboardProfiles(
          enrolledProfile.keyboard,
          currentProfile.keyboard
        );

        const score = typeof keyboardComparison === "object" 
          ? keyboardComparison.score 
          : keyboardComparison;

        if (score > bestScore) {
          bestScore = score;
        }
      } catch (e) {
        // Skip on error
      }
    });

    res.json({ 
      success: true, 
      matchScore: Math.max(0, Math.min(100, bestScore))
    });
  });
});

/** * Delete user (for testing/reset purposes)
 */
app.delete("/api/user/:email", (req, res) => {
  const { email } = req.params;

  db.query("DELETE FROM users WHERE email = ?", [email], (err, result) => {
    if (err) {
      return res.status(500).json({ success: false, message: "Database error" });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    res.json({ success: true, message: "User deleted. You can register again." });
  });
});

app.listen(5000, () => {
  console.log("🚀 Backend running on http://localhost:5000");
  console.log("✨ Biometric Authentication System Active");
});