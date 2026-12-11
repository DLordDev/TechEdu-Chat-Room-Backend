const Room = require("../models/Room");
const Message = require("../models/Message");
const { isId } = require("../utils/validate");

// GET /api/messages/:roomId : the last 50 messages of a room
const getMessages = async (req, res) => {
  try {
    const { roomId } = req.params;
    if (!isId(roomId)) {
      return res.status(404).json({ message: "Room not found" });
    }

    // only members can read the messages
    const isMember = await Room.exists({
      _id: roomId,
      members: req.user._id,
    });
    if (!isMember) {
      return res.status(403).json({ message: "You are not in this room" });
    }

    const messages = await Message.find({ room: roomId })
      .populate("sender", "fullName role")
      .sort({ createdAt: -1 })
      .limit(50);

    // newest were fetched first, so flip them: oldest at the top
    res.json(messages.reverse());
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { getMessages };
