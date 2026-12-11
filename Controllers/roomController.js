const Room = require("../models/Room");
const User = require("../models/User");
const Message = require("../models/Message");
const { isId, isText } = require("../utils/validate");
const { sendOnlineUsers } = require("../utils/online");

// Small helpers
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isMember = (room, userId) =>
  room.members.some((m) => String(m._id || m) === String(userId));

// GET /api/rooms?search=back : all rooms for the Home Screen
const getRooms = async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();
    const filter = search
      ? { name: { $regex: escapeRegex(search), $options: "i" } }
      : {};

    const rooms = await Room.find(filter)
      .populate("createdBy", "fullName role")
      .sort({ isOfficial: -1, name: 1 });

    const list = rooms.map((room) => ({
      _id: room._id,
      name: room.name,
      description: room.description,
      isOfficial: room.isOfficial,
      createdBy: room.createdBy,
      membersCount: room.members.length,
      isMember: isMember(room, req.user._id),
    }));

    res.json(list);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// GET /api/rooms/my : rooms I joined
const getMyRooms = async (req, res) => {
  try {
    const rooms = await Room.find({ members: req.user._id })
      .populate("createdBy", "fullName role")
      .sort({ updatedAt: -1 });

    res.json(rooms);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// GET /api/rooms/:id : one room with its members (members only)
const getRoomById = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id)
      .populate("createdBy", "fullName role")
      .populate("members", "fullName role");

    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }
    if (!isMember(room, req.user._id)) {
      return res.status(403).json({ message: "Join this room first" });
    }

    res.json(room);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// POST /api/rooms : create a room
const createRoom = async (req, res) => {
  try {
    const { name, description, isOfficial } = req.body || {};

    if (!isText(name)) {
      return res.status(400).json({ message: "Room name is needed" });
    }

    // only tutors can make official course rooms
    const official = isOfficial === true || isOfficial === "true";
    if (official && req.user.role !== "tutor") {
      return res
        .status(403)
        .json({ message: "Only tutors can make official rooms" });
    }

    const exists = await Room.findOne({
      name: { $regex: "^" + escapeRegex(name.trim()) + "$", $options: "i" },
    });
    if (exists) {
      return res.status(400).json({ message: "This room name is taken" });
    }

    const room = await Room.create({
      name: name.trim(),
      description: isText(description) ? description.trim() : "",
      isOfficial: official,
      createdBy: req.user._id,
      members: [req.user._id],
    });

    res.status(201).json(room);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// POST /api/rooms/:id/join : join a room
const joinRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }
    if (isMember(room, req.user._id)) {
      return res.status(400).json({ message: "You are already in this room" });
    }

    // addToSet never saves the same person twice (e.g. a double click)
    room.members.addToSet(req.user._id);
    await room.save();

    res.json({ message: "Joined room", roomId: room._id });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// POST /api/rooms/:id/members : add a person to the room
const addMember = async (req, res) => {
  try {
    const { userId } = req.body || {};
    if (!isId(userId)) {
      return res.status(400).json({ message: "A valid userId is needed" });
    }

    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }
    if (!isMember(room, req.user._id)) {
      return res.status(403).json({ message: "Only members can add people" });
    }

    const person = await User.findById(userId);
    if (!person) {
      return res.status(404).json({ message: "User not found" });
    }
    if (isMember(room, person._id)) {
      return res.status(400).json({ message: "Already in this room" });
    }

    room.members.addToSet(person._id);
    await room.save();

    res.json({ message: person.fullName + " added to the room" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// POST /api/rooms/:id/leave : leave a room
const leaveRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }
    if (!isMember(room, req.user._id)) {
      return res.status(400).json({ message: "You are not in this room" });
    }
    if (String(room.createdBy) === String(req.user._id)) {
      return res
        .status(400)
        .json({ message: "Owner cannot leave. Delete the room instead." });
    }

    room.members.pull(req.user._id);
    await room.save();

    // stop sending this room's live messages to the person who left
    const io = req.app.get("io");
    const roomId = String(room._id);
    io.in("user:" + req.user._id).socketsLeave(roomId);
    await sendOnlineUsers(io, roomId);

    res.json({ message: "You left the room" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// DELETE /api/rooms/:id : delete a room (owner only)
const deleteRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }
    if (String(room.createdBy) !== String(req.user._id)) {
      return res
        .status(403)
        .json({ message: "Only the owner can delete this room" });
    }

    await Message.deleteMany({ room: room._id });
    await room.deleteOne();

    // close the live channel for this room
    const roomId = String(room._id);
    req.app.get("io").in(roomId).socketsLeave(roomId);

    res.json({ message: "Room deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = {
  getRooms,
  getMyRooms,
  getRoomById,
  createRoom,
  joinRoom,
  addMember,
  leaveRoom,
  deleteRoom,
};
