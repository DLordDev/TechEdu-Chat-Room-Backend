const { io } = require("socket.io-client");
require("dotenv").config();

// run: node socketTest.js YOUR_TOKEN ROOM_ID
const [token, roomId] = process.argv.slice(2);

const url = "http://localhost:" + (process.env.PORT || 5000);
const socket = io(url, { auth: { token } });

socket.on("connect", () => {
  console.log("Connected!");
  socket.emit("joinRoom", roomId);
  setTimeout(() => {
    socket.emit("sendMessage", { roomId, text: "Hello from the test!" });
  }, 500);
});

socket.on("onlineUsers", ({ users }) => {
  console.log("Online:", users.map((u) => u.fullName).join(", "));
});

socket.on("newMessage", (message) => {
  console.log("New message:", message.sender.fullName, "-", message.text);
  process.exit(0);
});

socket.on("errorMessage", (msg) => {
  console.log("Error:", msg);
  process.exit(1);
});

socket.on("connect_error", (err) => {
  console.log("Cannot connect:", err.message);
  process.exit(1);
});
