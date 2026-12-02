const express = require("express")
const cors = require("cors")
const mongoose = require("mongoose")
require("dotenv").config

const app = express()

app.use(cors())
app.get("/api/health", (req, res) => {
  res.json({message: "TechEdu server is live"})
})

app.use("/api/auth", require("./Routes/authRoute"))
const PORT = process.env.PORT || 5000

mongoose
      .connect(process.env.MONGODB_URI)
      .then(() => {
        console.log("Database connected")
        app.listen(PORT, () =>{
          console.log(`Server is running on port ${PORT}`)
        })
      }).catch((error) => {
        console.log("Database error", error.message)
      })
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`)
});