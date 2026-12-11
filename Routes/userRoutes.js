const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { getMe, searchUsers } = require("../controllers/userController");

router.get("/me", protect, getMe);
router.get("/", protect, searchUsers);

module.exports = router;
