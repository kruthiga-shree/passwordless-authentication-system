import React, { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import BiometricCapture from "../utils/BiometricCapture";
import "./Auth.css";

// MUST match the phrase used during signup
const BIOMETRIC_PHRASE = "the quick brown fox jumps over the lazy dog";

function Login() {
  const [email, setEmail] = useState("");
  const [typedPhrase, setTypedPhrase] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: email, 2: biometric
  const [authScore, setAuthScore] = useState(null);
  const [liveMatchScore, setLiveMatchScore] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isCapturing, setIsCapturing] = useState(false);
  const [keyCount, setKeyCount] = useState(0);

  const navigate = useNavigate();
  const biometricRef = useRef(null);
  const biometricInputRef = useRef(null);

  useEffect(() => {
    biometricRef.current = new BiometricCapture();
  }, []);

  // Auto-focus and start capture when entering step 2
  useEffect(() => {
    if (step === 2) {
      setTypedPhrase("");
      setKeyCount(0);
      setIsCapturing(false);
      setLiveMatchScore(null);
      biometricRef.current = new BiometricCapture();
      setTimeout(() => {
        if (biometricInputRef.current) {
          biometricInputRef.current.focus();
        }
      }, 300);
    }
  }, [step]);

  const handleEmailSubmit = (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    setStep(2);
  };

  const handleFocus = () => {
    setError("");
    if (biometricRef.current && !biometricRef.current.isCapturing) {
      biometricRef.current.start();
      setIsCapturing(true);
    }
  };

  const handleKeyDown = (e) => {
    if (biometricRef.current && biometricRef.current.isCapturing) {
      biometricRef.current.captureKeyDown(e);
    }
  };

  const handleKeyUp = (e) => {
    if (biometricRef.current && biometricRef.current.isCapturing) {
      biometricRef.current.captureKeyUp(e);
      setKeyCount(biometricRef.current.keyTimings.length);
      
      // Fetch live match score if at least 5 keystrokes captured
      if (biometricRef.current.keyTimings.length >= 5) {
        fetchLiveMatchScore();
      }
    }
  };

  const fetchLiveMatchScore = async () => {
    try {
      const currentProfile = biometricRef.current.getProfile();
      const res = await fetch("http://localhost:5000/api/preview-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, currentProfile }),
      });

      const data = await res.json();
      if (data.success) {
        setLiveMatchScore(data.matchScore);
      }
    } catch (err) {
      // Silently fail - don't show error for preview
      console.debug("Preview match error:", err);
    }
  };

  const handleMouseMove = useCallback((e) => {
    if (biometricRef.current && biometricRef.current.isCapturing) {
      biometricRef.current.captureMouseMove(e);
    }
  }, []);

  const handleMouseDown = useCallback((e) => {
    if (biometricRef.current && biometricRef.current.isCapturing) {
      biometricRef.current.captureMouseDown(e);
    }
  }, []);

  const handleMouseUp = useCallback((e) => {
    if (biometricRef.current && biometricRef.current.isCapturing) {
      biometricRef.current.captureMouseUp(e);
    }
  }, []);

  const handlePhraseChange = (e) => {
    const val = e.target.value.toLowerCase();
    setTypedPhrase(val);
  };

  const showSampleRequirementError = () => {
    setError("Please type more of the passphrase before submitting.");
    if (biometricInputRef.current) biometricInputRef.current.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!biometricRef.current.isCapturing && keyCount === 0) {
      setError("Please click on the typing field and type the passphrase first.");
      if (biometricInputRef.current) biometricInputRef.current.focus();
      return;
    }

    if (keyCount < 10) {
      showSampleRequirementError();
      return;
    }

    setLoading(true);

    try {
      const biometricProfile = biometricRef.current.stop();
      setIsCapturing(false);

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
        setSuccess(`✅ Authentication Successful! Biometric Match: ${data.authScore}%`);
        setTimeout(() => navigate("/dashboard"), 2000);
      } else {
        const errorMsg = data.message || "Authentication failed. Please try again.";
        setError(errorMsg);
        console.error("❌ Login error:", errorMsg);
        setLoading(false);
        // Keep error visible - user must click Retry to try again
      }
    } catch (err) {
      console.error("❌ Login error:", err);
      setError("Cannot connect to server. Make sure the backend is running on port 5000.");
      setLoading(false);
    }
  };

  const handleRetry = () => {
    biometricRef.current = new BiometricCapture();
    setTypedPhrase("");
    setKeyCount(0);
    setIsCapturing(false);
    setError("");
    setSuccess("");
    setLiveMatchScore(null);
    setTimeout(() => {
      if (biometricInputRef.current) biometricInputRef.current.focus();
    }, 100);
  };

  const progress = Math.min(100, Math.round((typedPhrase.length / BIOMETRIC_PHRASE.length) * 100));
  const isGoodSample = keyCount >= 10;

  const handleLoginClick = (e) => {
    if (loading) {
      e.preventDefault();
      return;
    }

    if (!isGoodSample) {
      e.preventDefault();
      showSampleRequirementError();
      return;
    }

    handleSubmit(e);
  };

  return (
    <div
      className="auth-container"
      onMouseMove={handleMouseMove}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
    >
      <div className="auth-card">
        {/* Header */}
        <div className="auth-header">
          <div className="auth-logo">
            <span className="logo-icon">🔐</span>
          </div>
          <h1 className="auth-title">Biometric Login</h1>
          <p className="auth-subtitle">
            {step === 1
              ? "No password needed — your typing style identifies you"
              : "Type the passphrase to verify your identity"}
          </p>
        </div>

        {/* Step Indicator */}
        <div className="step-indicator">
          <div className={`step-dot ${step >= 1 ? "active" : ""} ${step > 1 ? "done" : ""}`}>
            {step > 1 ? "✓" : "1"}
          </div>
          <div className={`step-line ${step > 1 ? "active" : ""}`}></div>
          <div className={`step-dot ${step >= 2 ? "active" : ""}`}>2</div>
        </div>
        <div className="step-labels">
          <span className={step === 1 ? "active" : ""}>Email</span>
          <span className={step === 2 ? "active" : ""}>Verify</span>
        </div>

        {/* Success */}
        {success && (
          <div className="alert alert-success">
            <span className="alert-icon">✅</span> {success}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="alert alert-error">
            <span className="alert-icon">⚠️</span> {error}
          </div>
        )}

        {/* Auth Score Display */}
        {authScore !== null && (
          <div className="alert alert-success">
            <span className="alert-icon">✅</span>
            Identity verified! Score: <strong>{authScore}%</strong> — Redirecting…
          </div>
        )}

        {/* STEP 1: Email */}
        {step === 1 && (
          <form onSubmit={handleEmailSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="login-email">Email Address</label>
              <div className="input-wrapper">
                <span className="input-icon">✉️</span>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  autoFocus
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn-primary">
              Continue →
            </button>
            <div className="auth-link">
              New user? <Link to="/signup">Register here</Link>
            </div>
          </form>
        )}

        {/* STEP 2: Biometric Verification */}
        {step === 2 && (
          <form onSubmit={handleSubmit} className="auth-form">
            {/* Passphrase Display */}
            <div className="phrase-box">
              <div className="phrase-label">
                <span>📋</span> Type exactly this phrase below:
              </div>
              <div className="phrase-text">{BIOMETRIC_PHRASE}</div>
            </div>

            {/* Typing Input */}
            <div className="form-group">
              <label htmlFor="login-biometric">
                Your Typing <span className="capture-badge">{isCapturing ? "● CAPTURING" : "○ READY"}</span>
              </label>
              <div className="input-wrapper biometric-wrapper">
                <span className="input-icon">⌨️</span>
                <input
                  ref={biometricInputRef}
                  id="login-biometric"
                  type="text"
                  value={typedPhrase}
                  onChange={handlePhraseChange}
                  onFocus={handleFocus}
                  onKeyDown={handleKeyDown}
                  onKeyUp={handleKeyUp}
                  placeholder="Click here and type the phrase..."
                  disabled={loading}
                  autoComplete="off"
                  spellCheck="false"
                />
              </div>

              {/* Progress Bar */}
              <div className="progress-container">
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
                <div className="progress-info">
                  <span className={`key-count ${isGoodSample ? "good" : ""}`}>
                    {keyCount} keystrokes captured
                    {isGoodSample && " ✓"}
                  </span>
                  <span className="progress-pct">{progress}%</span>
                </div>
              </div>

              {/* Live Match Preview */}
              {liveMatchScore !== null && keyCount >= 5 && (
                <div className="match-preview-container">
                  <div className="match-preview-bar">
                    <div
                      className={`match-preview-fill ${
                        liveMatchScore >= 60 ? "good" : liveMatchScore >= 45 ? "fair" : "poor"
                      }`}
                      style={{ width: `${liveMatchScore}%` }}
                    ></div>
                  </div>
                  <div className="match-preview-info">
                    <span className="match-label">🔍 Live Match Preview:</span>
                    <span className={`match-score ${
                      liveMatchScore >= 60 ? "good" : liveMatchScore >= 45 ? "fair" : "poor"
                    }`}>
                      {Math.round(liveMatchScore)}%
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Live Biometric Indicators */}
            <div className="biometric-status">
              <div className={`bio-tag ${isCapturing ? "active" : ""}`}>⌨️ Typing Rhythm</div>
              <div className={`bio-tag ${isCapturing ? "active" : ""}`}>⏱️ Key Duration</div>
              <div className={`bio-tag ${isCapturing ? "active" : ""}`}>🖱️ Mouse Pattern</div>
              <div className={`bio-tag ${isCapturing ? "active" : ""}`}>🎯 Click Behavior</div>
            </div>

            <div className="button-group">
              <button
                type="button"
                onClick={() => { setStep(1); setError(""); }}
                className="btn-secondary"
                disabled={loading}
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={handleRetry}
                className="btn-ghost"
                disabled={loading}
                title="Clear and retry"
              >
                🔄 Retry
              </button>
              <button
                type="button"
                onClick={handleLoginClick}
                disabled={loading}
                className="btn-primary"
              >
                {loading ? <span className="spinner">Verifying…</span> : "Login →"}
              </button>
            </div>

            <p className="hint-text">
              💡 Type at the same natural pace you used when registering.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

export default Login;