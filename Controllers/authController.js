const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { isText } = require("../utils/validate");

// Makes a login pass (token) that lasts 7 days
const createToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

// REGISTER: make a new account
const registerUser = async (req, res) => {
  try {
    const { fullName, email, password, role } = req.body || {};

    // 1. Check nothing is empty
    if (!isText(fullName) || !isText(email) || !isText(password) || !role) {
      return res.status(400).json({ message: "Please fill all fields" });
    }

    // 2. Check password length and role
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }
    if (role !== "student" && role !== "tutor") {
      return res.status(400).json({ message: "Role must be student or tutor" });
    }

    // 3. Check if the email is already used
    const cleanEmail = email.trim().toLowerCase();
    const userExists = await User.findOne({ email: cleanEmail });
    if (userExists) {
      return res.status(400).json({ message: "Email already in use" });
    }

    // 4. Hide the password (never save the real one)
    const hashedPassword = await bcrypt.hash(password, 10);

    // 5. Save the new user in the database
    const user = await User.create({
      fullName: fullName.trim(),
      email: cleanEmail,
      password: hashedPassword,
      role,
    });

    // 6. Reply with a token and user info (never send the password back)
    res.status(201).json({
      message: "Account created",
      token: createToken(user._id),
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    // 11000 = two people registered the same email at the same moment
    if (error.code === 11000) {
      return res.status(400).json({ message: "Email already in use" });
    }
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// LOGIN: enter an account that already exists
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!isText(email) || !isText(password)) {
      return res.status(400).json({ message: "Email and password needed" });
    }

    // 1. Find the user by email
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: "Wrong email or password" });
    }

    // 2. Compare the typed password with the hidden one
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Wrong email or password" });
    }

    // 3. Give the user a login pass
    res.json({
      message: "Login successful",
      token: createToken(user._id),
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { registerUser, loginUser };
