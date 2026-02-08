import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import BiometricCapture from "../utils/BiometricCapture";
import "./Auth.css";

function Signup() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: email, 2: biometric
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();
  const biometricRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    biometricRef.current = new BiometricCapture();
  }, []);

  const handleEmailChange = (e) => {
    setEmail(e.target.value);
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email) {
      setError("Email is required");
      return;
    }

    // Move to biometric capture step
    setStep(2);
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        biometricRef.current.start();
      }
    }, 500);
  };

  const handleFocus = () => {
    setError("");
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

  const handleBiometricSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Stop capturing and get biometric profile
      const biometricProfile = biometricRef.current.stop();

      if (!biometricProfile.keyboard.sampleSize || biometricProfile.keyboard.sampleSize < 3) {
        setError("⚠️ Please type more to capture biometric data properly");
        setLoading(false);
        biometricRef.current.start();
        return;
      }

      console.log("📊 Biometric Profile Captured:", biometricProfile);

      const res = await fetch("http://localhost:5000/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, biometricProfile }),
      });

      const data = await res.json();

      if (data.success) {
        setSuccess("✅ Signup successful! Your biometric profile has been enrolled.");
        localStorage.setItem("token", data.token);
        localStorage.setItem("email", data.email);

        setTimeout(() => {
          navigate("/dashboard");
        }, 2000);
      } else {
        setError(data.message || "Failed to signup");
        setStep(1); // Go back to email step
        biometricRef.current = new BiometricCapture();
      }
    } catch (err) {
      console.error("❌ Signup error:", err);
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
        <h2>🚀 Create Account</h2>
        <p className="subtitle">Register with biometric security</p>

        {success && <div className="success-message">{success}</div>}
        {error && <div className="error-message">{error}</div>}

        {step === 1 ? (
          // Step 1: Email Input
          <form onSubmit={handleEmailSubmit}>
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={handleEmailChange}
                placeholder="Enter your email"
                required
              />
            </div>
            <button type="submit" className="btn-submit">
              Continue
            </button>
          </form>
        ) : (
          // Step 2: Biometric Capture
          <form onSubmit={handleBiometricSubmit}>
            <div className="form-group">
              <label>Confirm Email & Register Biometric</label>
              <input
                ref={inputRef}
                type="text"
                value={email}
                readOnly
                className="email-display"
                disabled
              />
              <div className="biometric-input-container">
                <input
                  type="text"
                  placeholder="Type a sample phrase to register your typing pattern..."
                  onKeyDown={handleKeyDown}
                  onKeyUp={handleKeyUp}
                  onFocus={handleFocus}
                  onMouseMove={handleMouseMove}
                  disabled={loading}
                  className="biometric-input"
                />
              </div>
              <small className="helper-text">
                Please type naturally. Your unique typing rhythm will be your password.
              </small>
            </div>

            <div className="button-group">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="btn-secondary"
                disabled={loading}
              >
                ← Back
              </button>
              <button type="submit" disabled={loading} className="btn-submit">
                {loading ? "🔄 Registering..." : "Register"}
              </button>
            </div>
          </form>
        )}

        <div className="auth-info">
          <p>
            Already registered? <Link to="/">Login here</Link>
          </p>
        </div>

        {step === 2 && (
          <div className="biometric-indicators">
            <h4>Capturing:</h4>
            <ul>
              <li>⌨️ Typing Speed & Rhythm</li>
              <li>⏱️ Key Press Duration</li>
              <li>🖱️ Mouse Movement Pattern</li>
              <li>🎯 Click Behavior</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default Signup;