const User = require("../models/User");
const Room = require("../models/Room");

// GET /api/users/me : my profile and the rooms I joined
const getMe = async (req, res) => {
  try {
    const rooms = await Room.find({ members: req.user._id }).select(
      "name isOfficial"
    );

    res.json({
      user: {
        id: req.user._id,
        fullName: req.user.fullName,
        email: req.user.email,
        role: req.user.role,
      },
      rooms,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// GET /api/users?search=ada : find people by name
const searchUsers = async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();
    if (!search) {
      return res.json([]);
    }

    // make special characters safe before searching
    const safe = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const users = await User.find({
      fullName: { $regex: safe, $options: "i" },
    })
      .select("fullName email role")
      .limit(10);

    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { getMe, searchUsers };
