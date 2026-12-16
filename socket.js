const jwt = require("jsonwebtoken");
const User = require("./models/User");
const Room = require("./models/Room");
const Message = require("./models/Message");
const { isId, isText } = require("./utils/validate");
const { sendOnlineUsers } = require("./utils/online");

const setupSocket = (io) => {
  // 1. The guard: only logged-in people can connect
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("-password");
      if (!user) {
        return next(new Error("User not found"));
      }
      socket.user = user;
      next();
    } catch (error) {
      next(new Error("Not logged in"));
    }
  });

  io.on("connection", (socket) => {
    // what other people see in the "who is online" list
    socket.data.user = {
      _id: String(socket.user._id),
      fullName: socket.user.fullName,
      role: socket.user.role,
    };
    // a private channel, so we can find all of one person's tabs
    socket.join("user:" + socket.user._id);

    // is this a real room id, and is this person a member of it?
    const canUse = async (roomId) =>
      isId(roomId) &&
      Boolean(await Room.exists({ _id: roomId, members: socket.user._id }));

    // 2. Person opens a room: put them in that room's live channel
    socket.on("joinRoom", async (roomId) => {
      try {
        if (!(await canUse(roomId))) {
          return socket.emit("errorMessage", "You are not in this room");
        }
        if (!socket.connected) {
          return;
        }
        socket.join(roomId);
        await sendOnlineUsers(io, roomId);
      } catch (error) {
        socket.emit("errorMessage", "Could not join the room");
      }
    });

    // 3. Person closes a room (goes back to Home)
    socket.on("leaveRoom", async (roomId) => {
      try {
        if (!isId(roomId) || !socket.rooms.has(roomId)) {
          return;
        }
        socket.leave(roomId);
        await sendOnlineUsers(io, roomId);
      } catch (error) {
        socket.emit("errorMessage", "Could not leave the room");
      }
    });

    // 4. Person sends a message: save it, then tell everyone in the room
    socket.on("sendMessage", async (data) => {
      try {
        const { roomId, text } = data || {};
        if (!isText(text)) {
          return;
        }
        if (!(await canUse(roomId))) {
          return socket.emit("errorMessage", "You are not in this room");
        }

        const message = await Message.create({
          room: roomId,
          sender: socket.user._id,
          text,
        });
        await message.populate("sender", "fullName role");

        io.to(roomId).emit("newMessage", message);
      } catch (error) {
        socket.emit("errorMessage", "Message not sent");
      }
    });

    // 5. Person closes the app: update the online list of their rooms
    socket.on("disconnecting", () => {
      for (const roomId of socket.rooms) {
        if (isId(roomId)) {
          sendOnlineUsers(io, roomId, socket.id).catch((error) => {
            console.log("Online list error:", error.message);
          });
        }
      }
    });
  });
};

module.exports = setupSocket;
