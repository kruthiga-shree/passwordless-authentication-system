import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import BiometricCapture from "../utils/BiometricCapture";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [userInfo, setUserInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const biometricRef = React.useRef(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userEmail = localStorage.getItem("email");

    if (!token || !userEmail) {
      navigate("/");
      return;
    }

    setEmail(userEmail);
    fetchUserInfo(userEmail);
    biometricRef.current = new BiometricCapture();
  }, [navigate]);

  const fetchUserInfo = async (userEmail) => {
    try {
      const res = await fetch(`http://localhost:5000/api/user/${userEmail}`);
      const data = await res.json();

      if (res.ok) {
        setUserInfo(data);
      }
    } catch (err) {
      console.error("Error fetching user info:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleEnrollMore = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setEnrolling(true);

    try {
      const biometricProfile = biometricRef.current.stop();

      if (!biometricProfile.keyboard.sampleSize || biometricProfile.keyboard.sampleSize < 3) {
        setError("⚠️ Please type more to capture biometric data");
        setEnrolling(false);
        biometricRef.current.start();
        return;
      }

      const token = localStorage.getItem("token");

      const res = await fetch("http://localhost:5000/api/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, biometricProfile }),
      });

      const data = await res.json();

      if (data.success) {
        setSuccess(`✅ ${data.message}`);
        fetchUserInfo(email);
        biometricRef.current = new BiometricCapture();
        biometricRef.current.start();
      } else {
        setError(data.message || "Enrollment failed");
        biometricRef.current.start();
      }
    } catch (err) {
      console.error("Error:", err);
      setError("Server error");
      biometricRef.current.start();
    } finally {
      setEnrolling(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("email");
    navigate("/");
  };

  const handleFocus = () => {
    if (!biometricRef.current.isCapturing) {
      biometricRef.current.start();
    }
  };

  const handleKeyDown = (e) => {
    if (biometricRef.current.isCapturing) {
      biometricRef.current.captureKeyDown(e);
    }
  };

  const handleKeyUp = (e) => {
    if (biometricRef.current.isCapturing) {
      biometricRef.current.captureKeyUp(e);
    }
  };

  const handleMouseMove = (e) => {
    if (biometricRef.current.isCapturing) {
      biometricRef.current.captureMouseMove(e);
    }
  };

  const handleMouseDown = (e) => {
    if (biometricRef.current.isCapturing) {
      biometricRef.current.captureMouseDown(e);
    }
  };

  const handleMouseUp = (e) => {
    if (biometricRef.current.isCapturing) {
      biometricRef.current.captureMouseUp(e);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div
      className="dashboard-container"
      onMouseMove={handleMouseMove}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
    >
      <div className="dashboard-header">
        <h1>🔐 Biometric Dashboard</h1>
        <button onClick={handleLogout} className="btn-logout">
          Logout
        </button>
      </div>

      <div className="dashboard-content">
        {/* User Info Card */}
        <div className="card">
          <h2>👤 Your Account</h2>
          <div className="info-grid">
            <div className="info-item">
              <label>Email:</label>
              <p>{email}</p>
            </div>
            <div className="info-item">
              <label>Biometric Enrollments:</label>
              <p className="enrollment-count">{userInfo?.enrollmentCount || 0}</p>
            </div>
            <div className="info-item">
              <label>Last Updated:</label>
              <p>{new Date(userInfo?.updatedAt).toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* Additional Enrollment Card */}
        <div className="card">
          <h2>➕ Enroll Additional Profile</h2>
          <p className="card-description">
            Improve authentication accuracy by enrolling multiple biometric profiles.
            This helps adapt to natural variations in typing speed and mouse patterns.
          </p>

          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">{success}</div>}

          <form onSubmit={handleEnrollMore}>
            <div className="form-group">
              <label>Type something to register your biometric pattern:</label>
              <input
                type="text"
                placeholder="Type naturally here..."
                onKeyDown={handleKeyDown}
                onKeyUp={handleKeyUp}
                onFocus={handleFocus}
                disabled={enrolling}
                className="enroll-input"
              />
              <small className="helper-text">
                Your typing rhythm, speed, and mouse movements will be analyzed.
              </small>
            </div>

            <button type="submit" disabled={enrolling} className="btn-submit">
              {enrolling ? "🔄 Enrolling..." : "Enroll Profile"}
            </button>
          </form>
        </div>

        {/* Biometric Features Card */}
        <div className="card">
          <h2>🎯 Captured Biometrics</h2>
          <div className="features-grid">
            <div className="feature-item">
              <span className="feature-icon">⌨️</span>
              <h3>Typing Speed</h3>
              <p>Words per minute and character rate analysis</p>
            </div>
            <div className="feature-item">
              <span className="feature-icon">⏱️</span>
              <h3>Type Pauses</h3>
              <p>Time between keystrokes and pause patterns</p>
            </div>
            <div className="feature-item">
              <span className="feature-icon">🖱️</span>
              <h3>Mouse Pattern</h3>
              <p>Movement velocity and acceleration tracking</p>
            </div>
            <div className="feature-item">
              <span className="feature-icon">🎨</span>
              <h3>Press Duration</h3>
              <p>Key hold time and pressure patterns</p>
            </div>
            <div className="feature-item">
              <span className="feature-icon">🖲️</span>
              <h3>Click Behavior</h3>
              <p>Click frequency and timing patterns</p>
            </div>
            <div className="feature-item">
              <span className="feature-icon">📊</span>
              <h3>Movement Range</h3>
              <p>Screen area coverage and movement bounds</p>
            </div>
          </div>
        </div>

        {/* Security Info Card */}
        <div className="card info-card">
          <h2>🛡️ Security Information</h2>
          <ul>
            <li>✓ No passwords stored - biometrics only</li>
            <li>✓ Authentication threshold: 65% similarity match</li>
            <li>✓ Continuous learning from successful logins</li>
            <li>✓ Last 10 profiles kept for comparison</li>
            <li>✓ Multi-factor behavioral recognition</li>
            <li>✓ JWT tokens for session management</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
