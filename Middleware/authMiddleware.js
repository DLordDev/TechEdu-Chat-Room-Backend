const jwt = require("jsonwebtoken")
const User = require("../Models/User")
// Validate Users with token

const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization
    //Check if there is a token
    if(!header || !header.startsWith("Bearer")){
      return res.status(401).json({message: "Not logged in"})
    }
    const token = header.split(" ")[1]
    //Check if token is expired
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    //Find the user
    const user = await User.findById(decoded.id).select(".password")
    if(!user){
      return res.status(401).json({message: "User not found"})
    }
    req.user = user;
    //After the checking, send them to the controllers
    next()
  } catch (error) {
    res.status(401).json({message: "Invalid or expired token"})
  }
}

module.exports = {protect}