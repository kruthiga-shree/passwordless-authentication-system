import React, { useState, useRef, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import BiometricCapture from "../utils/BiometricCapture";
import "./Auth.css";

function Login() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [authScore, setAuthScore] = useState(null);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const biometricRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    // Initialize biometric capture
    biometricRef.current = new BiometricCapture();
  }, []);

  const handleEmailChange = (e) => {
    setEmail(e.target.value);
  };

  const handleFocus = () => {
    setError("");
    biometricRef.current.start();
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!email) {
      setError("Email is required");
      setLoading(false);
      return;
    }

    try {
      // Stop capturing and get biometric profile
      const biometricProfile = biometricRef.current.stop();

      if (!biometricProfile.keyboard.sampleSize || biometricProfile.keyboard.sampleSize < 3) {
        setError("⚠️ Please type more in the email field to capture biometric data");
        setLoading(false);
        biometricRef.current.start();
        return;
      }

      console.log("🔐 Biometric Profile Captured:", biometricProfile);

      const res = await fetch("http://localhost:5000/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, biometricProfile }),
      });

      const data = await res.json();

      if (data.success) {
        setAuthScore(data.authScore);
        localStorage.setItem("token", data.token);
        localStorage.setItem("email", data.email);
        
        setTimeout(() => {
          navigate("/dashboard");
        }, 1500);
      } else {
        setError(data.message || "Authentication failed");
        biometricRef.current.start();
      }
    } catch (err) {
      console.error("❌ Login error:", err);
      setError("Server error. Please check your connection.");
      biometricRef.current.start();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="auth-container"
      onMouseMove={handleMouseMove}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
    >
      <div className="auth-card">
        <h2>🔐 Biometric Login</h2>
        <p className="subtitle">Email + Behavioral Recognition</p>

        {authScore !== null && (
          <div className="success-message">
            ✅ Authentication successful! Score: {authScore}%
          </div>
        )}

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              ref={inputRef}
              id="email"
              type="email"
              value={email}
              onChange={handleEmailChange}
              onKeyDown={handleKeyDown}
              onKeyUp={handleKeyUp}
              onFocus={handleFocus}
              placeholder="Enter your email"
              disabled={loading}
              required
            />
            <small className="helper-text">
              Your typing pattern, speed, and mouse movement are being analyzed...
            </small>
          </div>

          <button type="submit" disabled={loading} className="btn-submit">
            {loading ? "🔄 Authenticating..." : "Login"}
          </button>
        </form>

        <div className="auth-info">
          <p>
            New user? <Link to="/signup">Signup here</Link>
          </p>
        </div>

        <div className="biometric-indicators">
          <h4>Biometrics Being Captured:</h4>
          <ul>
            <li>⌨️ Typing Speed & Rhythm</li>
            <li>⏱️ Key Press Duration</li>
            <li>🖱️ Mouse Movement Pattern</li>
            <li>🎯 Click Patterns</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default Login;