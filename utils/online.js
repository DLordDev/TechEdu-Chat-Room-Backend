// Tells everyone in a room who is inside it right now
const sendOnlineUsers = async (io, roomId, leavingSocketId) => {
  const sockets = await io.in(roomId).fetchSockets();

  // one entry per person, even if they have two tabs open
  const users = new Map();
  for (const s of sockets) {
    if (s.id !== leavingSocketId) {
      users.set(s.data.user._id, s.data.user);
    }
  }

  io.to(roomId).emit("onlineUsers", { roomId, users: [...users.values()] });
};

module.exports = { sendOnlineUsers };
