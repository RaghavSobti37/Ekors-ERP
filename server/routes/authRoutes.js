const express = require("express");
const router = express.Router();
const { loginUser } = require("../controllers/authController");
const auth = require("../middleware/auth");

// @route   POST /login
// @desc    Login user
// @access  Public
// Basic in-memory rate limit: 10 attempts per IP + email per 15 minutes.
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10;
const loginAttempts = new Map();
const loginRateLimit = (req, res, next) => {
  const now = Date.now();
  const email = String((req.body && req.body.email) || "").toLowerCase().trim();
  const key = `${req.ip || "unknown"}|${email}`;
  const entry = loginAttempts.get(key);
  if (!entry || now - entry.start > LOGIN_WINDOW_MS) {
    loginAttempts.set(key, { start: now, count: 1 });
    if (loginAttempts.size > 10000) {
      for (const [k, v] of loginAttempts) {
        if (now - v.start > LOGIN_WINDOW_MS) loginAttempts.delete(k);
      }
    }
    return next();
  }
  entry.count += 1;
  if (entry.count > LOGIN_MAX_ATTEMPTS) {
    return res.status(429).json({ error: "Too many login attempts. Please try again later." });
  }
  return next();
};

router.post("/login", loginRateLimit, loginUser);

// @route   GET /verify
// @desc    Verify token
// @access  Private
router.get("/verify", auth, (req, res) => {
  console.log("[DEBUG] Token verification successful for:", req.user.email);
  res.json({ 
    user: req.user,
    message: "Token is valid" 
  });
});

module.exports = router;