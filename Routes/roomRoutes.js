const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { isId } = require("../utils/validate");
const {
  getRooms,
  getMyRooms,
  getRoomById,
  createRoom,
  joinRoom,
  addMember,
  leaveRoom,
  deleteRoom,
} = require("../controllers/roomController");

// a badly written id gets 404 instead of crashing into a 500
const checkId = (req, res, next) => {
  if (!isId(req.params.id)) {
    return res.status(404).json({ message: "Room not found" });
  }
  next();
};

router.get("/", protect, getRooms);
router.get("/my", protect, getMyRooms); // must be above "/:id"
router.post("/", protect, createRoom);
router.get("/:id", protect, checkId, getRoomById);
router.post("/:id/join", protect, checkId, joinRoom);
router.post("/:id/members", protect, checkId, addMember);
router.post("/:id/leave", protect, checkId, leaveRoom);
router.delete("/:id", protect, checkId, deleteRoom);

module.exports = router;
