# Techedu Chatroom: Backend

## Run it
1. `npm install`
2. Copy `.env.example` to a new file named `.env`. Put in your MongoDB address and a long random `JWT_SECRET`. If you already have a `.env`, keep yours.
3. `npm run dev`. Wait for "Database connected" and "Server running on port 5000".
4. Register one account with role `tutor`: `POST http://localhost:5000/api/auth/register`
5. In a second terminal: `node seed.js` (creates the course rooms).
6. Live chat test: `node socketTest.js TUTOR_TOKEN ROOM_ID`

On a Mac, AirPlay often takes port 5000. If that happens, use `PORT=5001` in `.env` and in your request addresses.

## For the frontend team
The routes are the same as the cheat sheet in the guide.

- Send the token on private requests: `Authorization: Bearer <token>`
- The role value is `student` or `tutor`. The "Tutor / Staff" option sends `tutor`.
- My message or someone else's: compare `message.sender._id` with `user.id`.
- Show Delete Group only when `room.createdBy._id` equals `user.id`.

Socket events:

| Event | Who sends it | Data |
|---|---|---|
| `joinRoom` | frontend, when a room is opened | `roomId` |
| `leaveRoom` | frontend, when the room is closed or switched | `roomId` |
| `sendMessage` | frontend | `{ roomId, text }` |
| `newMessage` | server | the message, with `sender` |
| `onlineUsers` | server | `{ roomId, users: [{ _id, fullName, role }] }` |
| `errorMessage` | server | text |

- Set up the `onlineUsers` and `newMessage` listeners before sending `joinRoom`.
- After a reconnect, send `joinRoom` again for the open room.
- `leaveRoom` only closes the live view. To stop being a member, use `POST /api/rooms/:id/leave`.

## Changed from the guide
- Added "who is online" (`utils/online.js`, `leaveRoom` event).
- Added Mobile App Development and AI Integration to `seed.js`.
- Fixed: `sendMessage` with no data crashed the whole server.
- Fixed: sending a list of ids to `joinRoom` could let someone listen to a room they had not joined.
- Fixed: empty or badly formed input returned 500 instead of a proper 400 or 404.
- Fixed: people who left a room, or whose room was deleted, stayed in its live channel.
- Fixed: a double click on Join could add the same person twice.

## Still open
Anyone can register as `tutor`.
