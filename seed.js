const mongoose = require("mongoose");
require("dotenv").config();
const User = require("./models/User");
const Room = require("./models/Room");

const courses = [
  "Frontend Development",
  "Backend Development",
  "Full Stack Development",
  "Cyber Security",
  "Data Analysis",
  "Product Design",
  "Mobile App Development",
  "AI Integration",
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    // official rooms need an owner, so we use the first tutor
    const tutor = await User.findOne({ role: "tutor" });
    if (!tutor) {
      console.log("Register one tutor first, then run this again.");
      process.exit(0);
    }

    for (const name of courses) {
      const exists = await Room.findOne({ name });
      if (!exists) {
        await Room.create({
          name,
          isOfficial: true,
          createdBy: tutor._id,
          members: [tutor._id],
        });
        console.log("Created:", name);
      }
    }

    console.log("Done");
    process.exit(0);
  } catch (error) {
    console.log("Seed error:", error.message);
    process.exit(1);
  }
};

seed();
