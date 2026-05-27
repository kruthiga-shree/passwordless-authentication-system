import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import BiometricCapture from "../utils/BiometricCapture";
import "./Dashboard.css";

const BIOMETRIC_PHRASE = "the quick brown fox jumps over the lazy dog";

function Dashboard() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [userInfo, setUserInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [typedPhrase, setTypedPhrase] = useState("");
  const [keyCount, setKeyCount] = useState(0);
  const [isCapturing, setIsCapturing] = useState(false);

  const biometricRef = useRef(null);
  const enrollInputRef = useRef(null);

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
      if (res.ok) setUserInfo(data);
    } catch (err) {
      console.error("Error fetching user info:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleFocus = () => {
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
    }
  };

  const handleMouseMove = useCallback((e) => {
    if (biometricRef.current && biometricRef.current.isCapturing)
      biometricRef.current.captureMouseMove(e);
  }, []);

  const handleMouseDown = useCallback((e) => {
    if (biometricRef.current && biometricRef.current.isCapturing)
      biometricRef.current.captureMouseDown(e);
  }, []);

  const handleMouseUp = useCallback((e) => {
    if (biometricRef.current && biometricRef.current.isCapturing)
      biometricRef.current.captureMouseUp(e);
  }, []);

  const handleEnrollMore = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (keyCount < 10) {
      setError("Please type the full passphrase before enrolling.");
      if (enrollInputRef.current) enrollInputRef.current.focus();
      return;
    }

    setEnrolling(true);
    try {
      const biometricProfile = biometricRef.current.stop();
      setIsCapturing(false);
      const token = localStorage.getItem("token");

      const res = await fetch("http://localhost:5000/api/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, biometricProfile }),
      });

      const data = await res.json();

      if (data.success) {
        setSuccess(`✅ ${data.message} (${data.totalProfiles} profiles total)`);
        fetchUserInfo(email);
        biometricRef.current = new BiometricCapture();
        setTypedPhrase("");
        setKeyCount(0);
        setIsCapturing(false);
      } else {
        setError(data.message || "Enrollment failed");
        biometricRef.current = new BiometricCapture();
        setKeyCount(0);
        setIsCapturing(false);
      }
    } catch (err) {
      console.error("Error:", err);
      setError("Server error. Make sure backend is running.");
    } finally {
      setEnrolling(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("email");
    navigate("/");
  };

  const progress = Math.min(100, Math.round((typedPhrase.length / BIOMETRIC_PHRASE.length) * 100));
  const isGoodSample = keyCount >= 10;

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Loading your dashboard…</p>
      </div>
    );
  }

  return (
    <div
      className="dashboard-page"
      onMouseMove={handleMouseMove}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
    >
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <span className="sidebar-logo-icon">🧬</span>
          <span className="sidebar-logo-text">BioAuth</span>
        </div>
        <nav className="sidebar-nav">
          <a className="nav-item active" href="#overview">
            <span>📊</span> Overview
          </a>
          <a className="nav-item" href="#enroll">
            <span>➕</span> Enroll
          </a>
          <a className="nav-item" href="#security">
            <span>🛡️</span> Security
          </a>
        </nav>
        <div className="sidebar-footer">
          <div className="user-badge">
            <div className="user-avatar">{email.charAt(0).toUpperCase()}</div>
            <div className="user-info-small">
              <p className="user-email-small">{email}</p>
              <p className="user-role">Authenticated</p>
            </div>
          </div>
          <button onClick={handleLogout} className="btn-logout">
            🚪 Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="dashboard-main">
        {/* Top Bar */}
        <header className="topbar">
          <div>
            <h1 className="topbar-title">Dashboard</h1>
            <p className="topbar-sub">Welcome back, {email.split("@")[0]} 👋</p>
          </div>
          <div className="topbar-badge">
            <span className="status-dot"></span> Biometrics Active
          </div>
        </header>

        {/* Stats Row */}
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-icon">🧬</div>
            <div>
              <div className="stat-value">{userInfo?.enrollmentCount || 0}</div>
              <div className="stat-label">Total Enrollments</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🔐</div>
            <div>
              <div className="stat-value">Active</div>
              <div className="stat-label">Account Status</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">📅</div>
            <div>
              <div className="stat-value">
                {userInfo?.updatedAt
                  ? new Date(userInfo.updatedAt).toLocaleDateString()
                  : "—"}
              </div>
              <div className="stat-label">Last Login</div>
            </div>
          </div>
        </div>

        {/* Enroll Section */}
        <section id="enroll" className="section-card">
          <div className="section-header">
            <h2 className="section-title">➕ Enroll Additional Profile</h2>
            <p className="section-desc">
              More enrollments improve authentication accuracy. Type the passphrase naturally.
            </p>
          </div>

          {error && (
            <div className="dash-alert dash-alert-error">⚠️ {error}</div>
          )}
          {success && (
            <div className="dash-alert dash-alert-success">{success}</div>
          )}

          <form onSubmit={handleEnrollMore}>
            <div className="phrase-display">
              <span className="phrase-display-label">📋 Passphrase to type:</span>
              <span className="phrase-display-text">{BIOMETRIC_PHRASE}</span>
            </div>

            <div className="enroll-input-group">
              <div className="enroll-label-row">
                <label htmlFor="enroll-input">Your Typing</label>
                <span className={`capture-pill ${isCapturing ? "active" : ""}`}>
                  {isCapturing ? "● CAPTURING" : "○ READY"}
                </span>
              </div>
              <input
                ref={enrollInputRef}
                id="enroll-input"
                type="text"
                value={typedPhrase}
                onChange={(e) => setTypedPhrase(e.target.value.toLowerCase())}
                onFocus={handleFocus}
                onKeyDown={handleKeyDown}
                onKeyUp={handleKeyUp}
                placeholder="Click here and type the passphrase…"
                disabled={enrolling}
                autoComplete="off"
                spellCheck="false"
                className="enroll-text-input"
              />
              <div className="enroll-progress-bar">
                <div className="enroll-progress-fill" style={{ width: `${progress}%` }}></div>
              </div>
              <div className="enroll-meta">
                <span className={isGoodSample ? "meta-good" : "meta-dim"}>
                  {keyCount} keystrokes{isGoodSample ? " ✓ Ready" : " (need 10+)"}
                </span>
                <span className="meta-dim">{progress}%</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={enrolling || !isGoodSample}
              className="btn-enroll"
            >
              {enrolling ? "🔄 Enrolling…" : "Enroll Biometric Profile"}
            </button>
          </form>
        </section>

        {/* Biometric Features */}
        <section id="security" className="section-card">
          <div className="section-header">
            <h2 className="section-title">🎯 Captured Biometrics</h2>
            <p className="section-desc">
              These behavioral signals create your unique biometric fingerprint.
            </p>
          </div>
          <div className="features-grid">
            {[
              { icon: "⌨️", title: "Typing Speed", desc: "Words per minute & character rate" },
              { icon: "⏱️", title: "Key Duration", desc: "How long each key is held down" },
              { icon: "🔤", title: "Typing Rhythm", desc: "Inter-keystroke timing patterns" },
              { icon: "🖱️", title: "Mouse Velocity", desc: "Movement speed & acceleration" },
              { icon: "🎯", title: "Click Behavior", desc: "Click frequency & timing" },
              { icon: "📐", title: "Movement Range", desc: "Screen area covered while typing" },
            ].map((f) => (
              <div key={f.title} className="feature-card">
                <div className="feature-icon">{f.icon}</div>
                <h3 className="feature-title">{f.title}</h3>
                <p className="feature-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Security Info */}
        <section className="section-card info-section">
          <h2 className="section-title">🛡️ Security Information</h2>
          <ul className="security-list">
            <li>✓ No passwords stored — biometrics only</li>
            <li>✓ Dynamic threshold: 45%–60% based on profile count</li>
            <li>✓ Continuous learning from every successful login</li>
            <li>✓ Up to 10 profiles kept for adaptive comparison</li>
            <li>✓ Same passphrase used for consistent pattern capture</li>
            <li>✓ JWT tokens secure your session (7-day expiry)</li>
          </ul>
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
