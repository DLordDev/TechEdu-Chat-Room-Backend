const User = require("../Models/User")
const Room = require("../Models/Room")

// Get the api
const getMe = async (req, res) => {
  try {
    const rooms = await Room.find({members: req.user._id}).select(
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
    })
  } catch (error) {
    res.status(500).json({message:"Server error", error: error.message})
  }
}

// Get and Search User by name
const searchUsers = async (req, res) => {
  try {
    const search = (req.query.search || "").trim()
    if(!search){
      return res.json([])
    }
    // Make special Characters safe before searching
    const safe = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    const users = await User.find({
      fullName: {$regex: safe, $options: "i"},
    }).select("fullName email role").limit(10)

    res.json(users)
  } catch (error) {
    res.status(500).json({message: "Server error", error: error.message})
  }
}

module.exports = {getMe, searchUsers}