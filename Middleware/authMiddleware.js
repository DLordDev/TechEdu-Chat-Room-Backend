const jwt = require("jsonwebtoken");
const User = require("../models/User");

// The guard: only people with a good token can pass
const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;

    // 1. Is there a token? It must look like: Bearer eyJhbGci...
    if (!header || !header.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not logged in" });
    }
    const token = header.split(" ")[1];

    // 2. Check the token is real and not expired
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Find the person and keep them in req.user
    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }
    req.user = user;

    // 4. Let them pass to the next step (the controller)
    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

module.exports = { protect };
