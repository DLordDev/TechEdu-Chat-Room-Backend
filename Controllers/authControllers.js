const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const User = require("../Models/User")

// Makes a login paas (token) that lasts 7 days
const createToken = (userId) => {
  return jwt.sign({id: userId}, process.env.JWT_SECRET, {
    expiresIn: "7d"
  });
};

// REGISTER: make a new account
const registerUser = async (req, res) => {
  try{
    const {fullname, email, password, role} = req.body
    //Checking that nothing is empty
    if(!fullname || !email || !password || !role) {
      return res.status(400).json({message: "Please fill all fields"})
    }

    //Checking password length and role
    if(password.lenght < 6) {
      return res.status(400).json({message: "Password must be at least 6 characters"})
    }
    //role
    if(role !== "student" && role !== "tutor") {
      return res.status(400).json({message: "Role must be either student or tutor"})
    }
    //Checking if email is already in use
    const userExists = await User.findOne({email: email.tolowerCase()})
    if(userExists){
      return res.status(400).json({message: "Email already exists"})
    }
    //Hide the password
    const hashedPassword = await bcrypt.hass(password, 10)
    //Save the new user in the database
    const user = await User.create([
      fullname,
      email,
      hashedPassword,
      role, 
    ])
  } catch(error){
    res.status(500).json({message: "Server error", error: error.message})
  }
};

// LOGIN
const loginUser = async (req, res) => {
  try {
    const {email, password} = req.body
    if(!email || !password) {
      return res.status(500).json({ message: "Email and Password is required"})
    }
    // Find the user Email
    const user = await User.findOne({email: email.tolowerCase()})
    if(!user){
      return res.status(401).json({message: "Wrong email or password"})
    }
    // Validate password
    const isAMatch = await bcrypt.compare(password, user.password)
    if(!isAMatch){
      return res.status(401).json({message: "Wrong email or password"})
    }
    //Access User login
    res.json({
      message: "Login Successful",
      token: createToken(user._id),
      user: {
        id: user.id,
        fullname: user.fullname,
        email: user.email,
        role: user.role,
      },
    }) 
  } catch (error) {
    res.status(500).json({message: "Server error", error: error.message})
  }
};

module.exports = {registerUser, loginUser}