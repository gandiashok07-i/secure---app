import React, { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || "http://localhost:5000";

function App() {
  const [page, setPage] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [file, setFile] = useState(null);
  const [visibility, setVisibility] = useState("public");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [shareType, setShareType] = useState("general");
  const [expiry, setExpiry] = useState("60m");
  const [maxAccessCount, setMaxAccessCount] = useState("");
  const [downloadLink, setDownloadLink] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [downloadToken, setDownloadToken] = useState("");
  const [fileInfo, setFileInfo] = useState(null);
  const [downloadVerifyEmail, setDownloadVerifyEmail] = useState("");
  const [downloadVerifyPassword, setDownloadVerifyPassword] = useState("");
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const dlToken = params.get("token");
    if (dlToken) {
      setDownloadToken(dlToken);
      setPage("download-verify");
      setVerified(false);
      fetchFileInfo(dlToken);
    }
  }, []);

  const fetchFileInfo = async (token) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/file-info/${token}`);
      setFileInfo(response.data);
    } catch (err) {
      setError("Unable to fetch file information.");
    }
  };

  const resetMessages = () => {
    setError("");
    setSuccess("");
  };

  const resetUpload = () => {
    setFile(null);
    setRecipientEmail("");
    setDownloadLink("");
    setShareType("general");
    setVisibility("public");
    setExpiry("60m");
    setMaxAccessCount("");
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    resetMessages();
    try {
      const response = await axios.post(`${API_BASE_URL}/login`, {
        email,
        password,
      });

      setToken(response.data.token);
      setUserEmail(response.data.email);
      setSuccess("Login successful");
      setPage("dashboard");
      setPassword("");
    } catch (err) {
      setError(err.response?.data || err.message);
    }
  };

  const handleDownloadVerifyLogin = async (event) => {
    event.preventDefault();
    resetMessages();
    
    if (!fileInfo) {
      setError("File information not available.");
      return;
    }

    try {
      const response = await axios.post(`${API_BASE_URL}/login`, {
        email: downloadVerifyEmail,
        password: downloadVerifyPassword,
      });

      setDownloadVerifyPassword("");
      setVerified(true);
      setSuccess("Login verified. You can now view or download the file.");
    } catch (err) {
      setError(err.response?.data || err.message);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    resetMessages();

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address");
      return;
    }

    // Password validation
    if (password.length < 3) {
      setError("Password must be at least 3 characters long");
      return;
    }

    try {
      await axios.post(`${API_BASE_URL}/register`, {
        name,
        email,
        password,
      });
      setSuccess("Registration successful. Please login.");
      setPage("login");
      setName("");
      setPassword("");
      setEmail("");
    } catch (err) {
      setError(err.response?.data || err.message);
    }
  };

  const handleUpload = async (event) => {
    event.preventDefault();
    resetMessages();
    setDownloadLink("");

    if (!file) {
      setError("Please choose a file to upload.");
      return;
    }

    // Validate file size and type
    const typeConfig = fileTypeOptions[shareType];
    if (file.size > typeConfig.maxSize) {
      const maxSizeMB = typeConfig.maxSize / (1024 * 1024);
      setError(`File size exceeds ${maxSizeMB}MB limit for ${typeConfig.label}`);
      return;
    }

    // Validate file extension
    const fileName = file.name.toLowerCase();
    const fileExtension = "." + fileName.split(".").pop();
    if (!typeConfig.extensions.some((ext) => ext.toLowerCase() === fileExtension)) {
      setError(
        `Invalid file type. Allowed types for ${typeConfig.label}: ${typeConfig.extensions.join(", ")}`
      );
      return;
    }

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("visibility", visibility);
      formData.append("recipientEmail", recipientEmail);
      formData.append("shareType", shareType);
      formData.append("expiry", expiry);
      if (maxAccessCount) {
        formData.append("maxAccessCount", maxAccessCount);
      }

      const response = await axios.post(`${API_BASE_URL}/upload`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      setSuccess("File uploaded successfully.");
      setDownloadLink(response.data.link);
      setFile(null);
    } catch (err) {
      setError(err.response?.data || err.message);
    }
  };

  const handleLogout = () => {
    setToken("");
    setUserEmail("");
    setPage("login");
    resetUpload();
    resetMessages();
  };

  const fileTypeOptions = {
    general: {
      label: "General file",
      extensions: [".pdf", ".doc", ".docx", ".txt", ".xlsx", ".csv"],
      accept: "*/*",
      maxSize: 100 * 1024 * 1024, // 100MB
      description: "All document types (PDF, Word, Excel, etc.)",
    },
    text: {
      label: "Text document",
      extensions: [".txt", ".md", ".doc", ".docx", ".pdf"],
      accept: ".txt,.md,.doc,.docx,.pdf,text/plain,application/pdf,application/msword",
      maxSize: 10 * 1024 * 1024, // 10MB
      description: "Text documents, markdown, or PDFs (Max 10MB)",
    },
    image: {
      label: "Image",
      extensions: [".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp"],
      accept: "image/*",
      maxSize: 50 * 1024 * 1024, // 50MB
      description: "Image files (JPG, PNG, GIF, etc.) - Max 50MB",
    },
    video: {
      label: "Video",
      extensions: [".mp4", ".avi", ".mov", ".mkv", ".webm", ".flv"],
      accept: "video/*",
      maxSize: 500 * 1024 * 1024, // 500MB
      description: "Video files (MP4, AVI, MOV, MKV, etc.) - Max 500MB",
    },
    archive: {
      label: "Archive",
      extensions: [".zip", ".rar", ".7z", ".tar", ".gz"],
      accept: ".zip,.rar,.7z,.tar,.gz,application/zip,application/x-rar-compressed,application/x-7z-compressed",
      maxSize: 1024 * 1024 * 1024, // 1GB
      description: "Compressed archives (ZIP, RAR, 7Z, TAR, GZ) - Max 1GB",
    },
  };

  const allowedTypes = Object.values(fileTypeOptions).map((type) => type.description);

  return (
    <main className="app-screen">
      <section className="hero-panel">
        <div className="hero-copy">
          <span className="eyebrow">Fast. Secure. Trusted.</span>
          <h1>Secure File Sharing for Teams and Individuals</h1>
          <p className="hero-description">
            Protect sensitive information with encrypted uploads, controlled access, and a polished sharing experience.
            Send files publicly or privately with a secure download link.
          </p>
          <ul className="hero-features">
            {allowedTypes.map((type) => (
              <li key={type}>{type}</li>
            ))}
          </ul>

          <div className="hero-cards">
            <div className="hero-card">
              <strong>Secure</strong>
              <p>Encrypted uploads with recipient verification for private sharing.</p>
            </div>
            <div className="hero-card">
              <strong>Flexible</strong>
              <p>Set expiration times or keep links active indefinitely.</p>
            </div>
            <div className="hero-card">
              <strong>Reliable</strong>
              <p>Share text, images, videos, and compressed files with confidence.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="auth-panel">
        <div className="panel-card">
          {page === "download-verify" ? (
            <>
              <div className="panel-header">
                <h2>Verify Identity to Download</h2>
                <p>
                  {fileInfo
                    ? fileInfo.visibility === "private"
                      ? `Private file: ${fileInfo.originalName}. Please log in to verify access.`
                      : `Public file: ${fileInfo.originalName}. Please log in to download.`
                    : "Please log in with your credentials to access this file."}
                </p>
                {fileInfo && fileInfo.maxAccessCount !== null && (
                  <p>
                    Remaining accesses: {fileInfo.remainingAccesses}
                    {fileInfo.remainingAccesses === 0 && " (Access limit reached)"}
                  </p>
                )}
              </div>

              <form onSubmit={handleDownloadVerifyLogin} className="form-card">
                <input
                  value={downloadVerifyEmail}
                  onChange={(e) => setDownloadVerifyEmail(e.target.value)}
                  placeholder="Email"
                />
                <input
                  type="password"
                  value={downloadVerifyPassword}
                  onChange={(e) => setDownloadVerifyPassword(e.target.value)}
                  placeholder="Password"
                />
                <button type="submit">Verify Login</button>
              </form>

              {verified && (
                <div className="file-actions">
                  <button
                    type="button"
                    disabled={fileInfo?.remainingAccesses === 0}
                    onClick={() => {
                      const viewUrl = `${API_BASE_URL}/download/${downloadToken}?action=view&email=${encodeURIComponent(
                        downloadVerifyEmail.toLowerCase()
                      )}`;
                      window.open(viewUrl, '_blank');
                    }}
                  >
                    View File Online
                  </button>
                  <button
                    type="button"
                    disabled={fileInfo?.remainingAccesses === 0}
                    onClick={() => {
                      const downloadUrl = `${API_BASE_URL}/download/${downloadToken}?action=download&email=${encodeURIComponent(
                        downloadVerifyEmail.toLowerCase()
                      )}`;
                      window.open(downloadUrl, '_blank');
                    }}
                  >
                    Download File
                  </button>
                </div>
              )}
            </>
          ) : page !== "dashboard" ? (
            <>
              <div className="panel-header">
                <h2>{page === "login" ? "Welcome Back" : "Create Your Account"}</h2>
                <p>
                  {page === "login"
                    ? "Sign in to continue to your secure workspace."
                    : "Register now to start sharing files safely."}
                </p>
              </div>

              <div className="page-switch">
                <button
                  type="button"
                  className={page === "login" ? "active" : ""}
                  onClick={() => {
                    resetMessages();
                    setPage("login");
                  }}
                >
                  Login
                </button>
                <button
                  type="button"
                  className={page === "register" ? "active" : ""}
                  onClick={() => {
                    resetMessages();
                    setPage("register");
                  }}
                >
                  Register
                </button>
              </div>

              {page === "login" ? (
                <form onSubmit={handleLogin} className="form-card">
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                  />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                  />
                  <button type="submit">Login</button>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="form-card">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Name"
                  />
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                  />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                  />
                  <button type="submit">Register</button>
                </form>
              )}
            </>
          ) : (
            <>
              <div className="panel-header">
                <h2>Share Files Securely</h2>
                <p>
                  Upload a file, choose whether it is public or private, and generate a secure download link.
                  Private shares require a recipient email address.
                </p>
              </div>

              <form onSubmit={handleUpload} className="form-card">
                <label className="file-type-label">
                  <span>File type</span>
                  <select value={shareType} onChange={(e) => setShareType(e.target.value)}>
                    {Object.entries(fileTypeOptions).map(([key, option]) => (
                      <option key={key} value={key}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="file-type-info">
                  <p>{fileTypeOptions[shareType].description}</p>
                  <p className="file-extensions">
                    <strong>Supported formats:</strong> {fileTypeOptions[shareType].extensions.join(", ")}
                  </p>
                </div>

                <label className="file-label">
                  <span>Choose file</span>
                  <input
                    type="file"
                    accept={fileTypeOptions[shareType].accept}
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                </label>

                <div className="visibility-group">
                  <label>
                    <input
                      type="radio"
                      value="public"
                      checked={visibility === "public"}
                      onChange={() => setVisibility("public")}
                    />
                    Public - available to all users
                  </label>
                  <label>
                    <input
                      type="radio"
                      value="private"
                      checked={visibility === "private"}
                      onChange={() => setVisibility("private")}
                    />
                    Private - send to a specific user
                  </label>
                </div>

                {visibility === "private" && (
                  <input
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder="Recipient email"
                  />
                )}

                <label className="expiry-label">
                  <span>Link expiration</span>
                  <select value={expiry} onChange={(e) => setExpiry(e.target.value)}>
                    <option value="10m">10 minutes</option>
                    <option value="60m">1 hour</option>
                    <option value="12h">12 hours</option>
                    <option value="24h">1 day</option>
                    <option value="none">No expiration</option>
                  </select>
                </label>

                <label className="access-count-label">
                  <span>Max access count (optional)</span>
                  <input
                    type="number"
                    value={maxAccessCount}
                    onChange={(e) => setMaxAccessCount(e.target.value)}
                    placeholder="Leave empty for unlimited"
                    min="1"
                  />
                </label>

                <button type="submit">Upload and Generate Link</button>
              </form>

              {downloadLink && (
                <div className="link-box">
                  <span>Download link</span>
                  <a href={downloadLink} target="_blank" rel="noreferrer">
                    {downloadLink}
                  </a>
                </div>
              )}

              <button type="button" className="secondary logout-button" onClick={handleLogout}>
                Logout
              </button>
            </>
          )}

          {error && <div className="status-message error">{error}</div>}
          {success && <div className="status-message success">{success}</div>}
        </div>
      </section>
    </main>
  );
}

export default App;

