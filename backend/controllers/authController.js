const mongoose = require("mongoose");
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const ensureDbConnected = (res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      msg: "Database connection unavailable. Please try again later.",
    });
    return false;
  }
  return true;
};

exports.register = async (req, res) => {
  try {
    if (!ensureDbConnected(res)) return;

    const { name, email, password } = req.body || {};
    const trimmedName = typeof name === "string" ? name.trim() : "";
    const trimmedEmail = typeof email === "string" ? email.trim() : "";
    const normalizedEmail = trimmedEmail.toLowerCase();

    if (!trimmedName || !normalizedEmail || typeof password !== "string" || !password) {
      return res.status(400).json({
        msg: "Name, email, and password are required",
      });
    }

    // 1️⃣ Check if user already exists (exact or lowercase)
    const existingUser = await User.findOne({
      email: { $in: [trimmedEmail, normalizedEmail] },
    });
    if (existingUser) {
      return res.status(400).json({
        msg: "User already exists with this email",
      });
    }

    // 2️⃣ Hash password
    const hashed = await bcrypt.hash(password, 10);

    // 3️⃣ Create user
    const user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      password: hashed,
    });

    // 4️⃣ Send safe response
    return res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (error) {
    console.error("Register error:", error);
    if (error.code === 11000) {
      return res.status(400).json({ msg: "User already exists with this email" });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ msg: error.message });
    }
    return res.status(500).json({ msg: "Server error" });
  }
};

exports.login = async (req, res) => {
  try {
    if (!ensureDbConnected(res)) return;

    const { email, password } = req.body || {};
    const trimmedEmail = typeof email === "string" ? email.trim() : "";
    const normalizedEmail = trimmedEmail.toLowerCase();

    if (!normalizedEmail || typeof password !== "string" || !password) {
      return res.status(400).json({ msg: "Email and password are required" });
    }

    const user = await User.findOne({
      email: { $in: [trimmedEmail, normalizedEmail] },
    });
    if (!user) return res.status(400).json({ msg: "User not found" });

    if (!user.password) {
      return res.status(400).json({ msg: "Invalid credentials" });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ msg: "Wrong password" });

    if (!process.env.JWT_SECRET) {
      console.error("Login error: JWT_SECRET is not configured");
      return res.status(500).json({ msg: "Server configuration error" });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    return res.json({
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ msg: "Server error" });
  }
};

exports.getMe = async (req, res) => {
  try {
    if (!ensureDbConnected(res)) return;

    const user = await User.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }
    return res.json(user);
  } catch (error) {
    console.error("GetMe error:", error);
    return res.status(500).json({ msg: "Server error" });
  }
};

