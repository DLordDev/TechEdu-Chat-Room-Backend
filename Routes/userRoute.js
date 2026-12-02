const express = require("express")
const router = express.Router()

const {protect} = require("../Middleware/authMiddleware")
const {getMe, searchUsers} = require("../Controllers/userControllers")

router.get("/me", protect, getMe)
router.get("/", protect, searchUsers)

module.exports = router