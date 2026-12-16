import React, { useState } from "react";
import "./LoginPage.css";
export const DEFAULT_USERS = [
  {
    id: "usr_admin",
    name: "Shivam Luthra",
    email: "shivam@stocksphere.io",
    password: "password123",
    role: "Administrator",
    roleBadge: "Admin",
    avatar: "SL",
    color: "#806747",
  },
];

export function getStoredUsers() {
  try {
    const raw = localStorage.getItem("stocksphere_users");

    if (!raw) {
      localStorage.setItem(
        "stocksphere_users",
        JSON.stringify(DEFAULT_USERS)
      );
      return DEFAULT_USERS;
    }

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : DEFAULT_USERS;
  } catch {
    return DEFAULT_USERS;
  }
}

export function saveStoredUsers(users) {
  try {
    localStorage.setItem("stocksphere_users", JSON.stringify(users));
  } catch (error) {
    console.error("Could not save users:", error);
  }
}

export default function LoginPage({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("shivam@stocksphere.io");
  const [password, setPassword] = useState("password123");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupRole, setSignupRole] = useState("Inventory Manager");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupConfirmPassword, setSignupConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [forgotModal, setForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSent, setForgotSent] = useState(false);

  function clearMessages() {
    setError("");
    setSuccess("");
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    clearMessages();
  }

  function getInitials(name) {
    const parts = name.trim().split(/\s+/);

    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }

    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function handleLoginSubmit(event) {
    event.preventDefault();
    clearMessages();

    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      setError("Please enter both email and password.");
      return;
    }

    const users = getStoredUsers();
    const user = users.find(
      (item) => item.email.toLowerCase() === cleanEmail
    );

    if (!user || user.password !== cleanPassword) {
      setError("The email or password you entered is incorrect.");
      return;
    }

    setSuccess(`Welcome back, ${user.name}.`);

    setTimeout(() => {
      onLogin(user, rememberMe);
    }, 350);
  }

  function handleSignupSubmit(event) {
    event.preventDefault();
    clearMessages();

    const name = signupName.trim();
    const cleanEmail = signupEmail.trim().toLowerCase();

    if (!name || !cleanEmail || !signupPassword) {
      setError("Please fill out all required fields.");
      return;
    }

    if (signupPassword.length < 4) {
      setError("Password should be at least 4 characters.");
      return;
    }

    if (signupPassword !== signupConfirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const users = getStoredUsers();

    if (
      users.some(
        (user) => user.email.toLowerCase() === cleanEmail
      )
    ) {
      setError("An account with this email already exists.");
      return;
    }

    const newUser = {
      id: "usr_" + Date.now(),
      name,
      email: cleanEmail,
      password: signupPassword,
      role: signupRole,
      roleBadge: signupRole.split(" ")[0],
      avatar: getInitials(name),
      color: "#59664b",
      createdAt: new Date().toISOString(),
    };

    saveStoredUsers([newUser, ...users]);
    setSuccess("Account created successfully.");

    setTimeout(() => {
      onLogin(newUser, true);
    }, 400);
  }

  function handleDemoLogin(user) {
    clearMessages();
    setEmail(user.email);
    setPassword(user.password);
    setSuccess(`Signing in as ${user.name}...`);

    setTimeout(() => {
      onLogin(user, true);
    }, 300);
  }

  function handleForgotSubmit(event) {
    event.preventDefault();

    if (!forgotEmail.trim()) return;

    setForgotSent(true);

    setTimeout(() => {
      setForgotModal(false);
      setForgotSent(false);
      setForgotEmail("");
      setSuccess("Password reset instructions simulated successfully.");
    }, 1500);
  }

  return (
    <main className="ss-login-page">
      <div className="ss-login-container">
        <header className="ss-top-brand">
          <div className="ss-brand-mark">S</div>
          <div>
            <div className="ss-brand-name">StockSphere</div>
            <div className="ss-brand-caption">
              Inventory Management
            </div>
          </div>
        </header>

        <div className="ss-login-columns">
          <section className="ss-intro">
            <p className="ss-intro-label">INVENTORY MANAGEMENT</p>

            <h1>
              A clearer view of
              <br />
              your inventory.
            </h1>

            <p className="ss-intro-description">
              Keep product records, monitor stock levels and
              manage your inventory from one workspace.
            </p>

            <div className="ss-intro-details">
              <div>
                <span className="ss-detail-number">01</span>
                <span>Manage product records</span>
              </div>
              <div>
                <span className="ss-detail-number">02</span>
                <span>Monitor available stock</span>
              </div>
              <div>
                <span className="ss-detail-number">03</span>
                <span>Keep business records organised</span>
              </div>
            </div>

            <p className="ss-intro-footer">
              StockSphere · Smart Inventory Suite
            </p>
          </section>

          <section className="ss-login-main">
            <div className="ss-auth-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                className={mode === "login" ? "active" : ""}
                onClick={() => switchMode("login")}
              >
                Sign in
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                className={mode === "signup" ? "active" : ""}
                onClick={() => switchMode("signup")}
              >
                Create account
              </button>
            </div>

            {error && (
              <div className="ss-message error" role="alert">
                {error}
              </div>
            )}

            {success && (
              <div className="ss-message success" role="status">
                {success}
              </div>
            )}

            {mode === "login" ? (
              <>
                <div className="ss-form-heading">
                  <h2>Welcome back</h2>
                  <p>Sign in to continue to your workspace.</p>
                </div>

                <form
                  className="ss-form"
                  onSubmit={handleLoginSubmit}
                >
                  <div className="ss-field">
                    <label htmlFor="login-email">
                      Email address
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="name@example.com"
                      autoComplete="email"
                      required
                    />
                  </div>

                  <div className="ss-field">
                    <div className="ss-label-row">
                      <label htmlFor="login-password">
                        Password
                      </label>

                      <button
                        type="button"
                        className="ss-text-button"
                        onClick={() => setForgotModal(true)}
                      >
                        Forgot password?
                      </button>
                    </div>

                    <div className="ss-password-field">
                      <input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(event) =>
                          setPassword(event.target.value)
                        }
                        placeholder="Enter your password"
                        autoComplete="current-password"
                        required
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <label className="ss-remember">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(event) =>
                        setRememberMe(event.target.checked)
                      }
                    />
                    <span>Keep me signed in</span>
                  </label>

                  <button type="submit" className="ss-submit">
                    Sign in to StockSphere
                    <span aria-hidden="true">→</span>
                  </button>
                </form>

                <div className="ss-demo-section">
                  <div className="ss-demo-heading">
                    Demo accounts
                  </div>

                  <div className="ss-demo-list">
                    {DEFAULT_USERS.map((user) => (
                      <button
                        type="button"
                        key={user.id}
                        className="ss-demo-user"
                        onClick={() => handleDemoLogin(user)}
                      >
                        <span
                          className="ss-demo-avatar"
                          style={{ backgroundColor: user.color }}
                        >
                          {user.avatar}
                        </span>

                        <span className="ss-demo-info">
                          <strong>{user.name}</strong>
                          <small>{user.role}</small>
                        </span>

                        <span className="ss-demo-arrow">→</span>
                      </button>
                    ))}
                  </div>
                </div>

                <p className="ss-bottom-prompt">
                  New to StockSphere?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("signup")}
                  >
                    Create an account
                  </button>
                </p>
              </>
            ) : (
              <>
                <div className="ss-form-heading">
                  <h2>Create an account</h2>
                  <p>Enter your details to get started.</p>
                </div>

                <form
                  className="ss-form"
                  onSubmit={handleSignupSubmit}
                >
                  <div className="ss-field">
                    <label htmlFor="signup-name">Full name</label>
                    <input
                      id="signup-name"
                      type="text"
                      value={signupName}
                      onChange={(event) =>
                        setSignupName(event.target.value)
                      }
                      placeholder="Your full name"
                      required
                    />
                  </div>

                  <div className="ss-field">
                    <label htmlFor="signup-email">
                      Email address
                    </label>
                    <input
                      id="signup-email"
                      type="email"
                      value={signupEmail}
                      onChange={(event) =>
                        setSignupEmail(event.target.value)
                      }
                      placeholder="name@example.com"
                      required
                    />
                  </div>

                  <div className="ss-field">
                    <label htmlFor="signup-role">Account role</label>
                    <select
                      id="signup-role"
                      value={signupRole}
                      onChange={(event) =>
                        setSignupRole(event.target.value)
                      }
                    >
                      <option value="Administrator">
                        Administrator
                      </option>
                      <option value="Inventory Manager">
                        Inventory Manager
                      </option>
                      <option value="Warehouse Operations">
                        Warehouse Operations
                      </option>
                      <option value="Financial Auditor">
                        Financial Auditor
                      </option>
                    </select>
                  </div>

                  <div className="ss-form-two">
                    <div className="ss-field">
                      <label htmlFor="signup-password">
                        Password
                      </label>
                      <input
                        id="signup-password"
                        type={showPassword ? "text" : "password"}
                        value={signupPassword}
                        onChange={(event) =>
                          setSignupPassword(event.target.value)
                        }
                        placeholder="At least 4 characters"
                        minLength={4}
                        required
                      />
                    </div>

                    <div className="ss-field">
                      <label htmlFor="signup-confirm">
                        Confirm password
                      </label>
                      <input
                        id="signup-confirm"
                        type={showPassword ? "text" : "password"}
                        value={signupConfirmPassword}
                        onChange={(event) =>
                          setSignupConfirmPassword(event.target.value)
                        }
                        placeholder="Re-enter password"
                        minLength={4}
                        required
                      />
                    </div>
                  </div>

                  <label className="ss-remember">
                    <input
                      type="checkbox"
                      checked={showPassword}
                      onChange={(event) =>
                        setShowPassword(event.target.checked)
                      }
                    />
                    <span>Show passwords</span>
                  </label>

                  <button type="submit" className="ss-submit">
                    Create account
                    <span aria-hidden="true">→</span>
                  </button>
                </form>

                <p className="ss-bottom-prompt">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                  >
                    Sign in
                  </button>
                </p>
              </>
            )}
          </section>
        </div>
      </div>

      {forgotModal && (
        <div
          className="ss-modal-backdrop"
          onClick={() => setForgotModal(false)}
        >
          <div
            className="ss-forgot-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="forgot-title"
          >
            <div className="ss-modal-header">
              <h3 id="forgot-title">Reset password</h3>
              <button
                type="button"
                onClick={() => setForgotModal(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <p>
              Enter your registered email address. This demo will
              simulate the password reset process.
            </p>

            {forgotSent ? (
              <div className="ss-message success">
                Reset instructions have been simulated.
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit}>
                <div className="ss-field">
                  <label htmlFor="forgot-email">
                    Email address
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    value={forgotEmail}
                    onChange={(event) =>
                      setForgotEmail(event.target.value)
                    }
                    placeholder="name@example.com"
                    required
                  />
                </div>

                <div className="ss-modal-actions">
                  <button
                    type="button"
                    className="ss-cancel"
                    onClick={() => setForgotModal(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="ss-submit ss-submit-small"
                  >
                    Continue
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}