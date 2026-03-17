const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: ["http://localhost:3000"],
    methods: ["GET", "POST"],
  },
});

const WAITING_QUEUE = [];
const ROOM_MAP = new Map(); // roomId -> { a: socketId, b: socketId }
const SOCKET_ROOM = new Map(); // socketId -> roomId

function createRoomId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `room_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function cleanUpRoom(roomId) {
  const room = ROOM_MAP.get(roomId);
  if (!room) return;

  [room.a, room.b].forEach((socketId) => {
    SOCKET_ROOM.delete(socketId);
  });

  ROOM_MAP.delete(roomId);
}

function leaveCurrentRoom(socket) {
  const roomId = SOCKET_ROOM.get(socket.id);
  if (!roomId) return null;

  const room = ROOM_MAP.get(roomId);
  if (!room) {
    SOCKET_ROOM.delete(socket.id);
    return null;
  }

  const peerId = room.a === socket.id ? room.b : room.a;

  socket.leave(roomId);
  SOCKET_ROOM.delete(socket.id);

  // Remove peer from room if present
  if (peerId) {
    const peerSocket = io.sockets.sockets.get(peerId);
    if (peerSocket) {
      peerSocket.leave(roomId);
      peerSocket.emit("partner_left");
    }
  }

  ROOM_MAP.delete(roomId);

  return peerId;
}

function tryMatch(socket) {
  if (WAITING_QUEUE.length === 0) {
    WAITING_QUEUE.push(socket.id);
    socket.emit("waiting");
    return;
  }

  const otherSocketId = WAITING_QUEUE.shift();
  const otherSocket = io.sockets.sockets.get(otherSocketId);

  if (!otherSocket) {
    // other socket disconnected; try again
    tryMatch(socket);
    return;
  }

  const roomId = createRoomId();
  ROOM_MAP.set(roomId, { a: socket.id, b: otherSocket.id });
  SOCKET_ROOM.set(socket.id, roomId);
  SOCKET_ROOM.set(otherSocket.id, roomId);

  socket.join(roomId);
  otherSocket.join(roomId);

  socket.emit("matched", { roomId });
  otherSocket.emit("matched", { roomId });
}

io.on("connection", (socket) => {
  console.log("new socket", socket.id);

  socket.on("find_match", () => {
    // Clean up previous state (if any)
    leaveCurrentRoom(socket);
    const waitingIndex = WAITING_QUEUE.indexOf(socket.id);
    if (waitingIndex !== -1) {
      WAITING_QUEUE.splice(waitingIndex, 1);
    }

    tryMatch(socket);
  });

  socket.on("send_message", ({ roomId, message }) => {
    if (!roomId) return;
    socket.to(roomId).emit("receive_message", {
      message,
      from: socket.id,
      timestamp: Date.now(),
    });
  });

  socket.on("next_match", () => {
    leaveCurrentRoom(socket);
    tryMatch(socket);
  });

  socket.on("end_chat", () => {
    const peerId = leaveCurrentRoom(socket);
    if (peerId) {
      const peerSocket = io.sockets.sockets.get(peerId);
      if (peerSocket) {
        peerSocket.emit("partner_ended");
      }
    }
  });

  socket.on("disconnect", () => {
    console.log("disconnected", socket.id);

    const waitIndex = WAITING_QUEUE.indexOf(socket.id);
    if (waitIndex !== -1) {
      WAITING_QUEUE.splice(waitIndex, 1);
    }

    const roomId = SOCKET_ROOM.get(socket.id);
    if (roomId) {
      const room = ROOM_MAP.get(roomId);
      if (room) {
        const peerId = room.a === socket.id ? room.b : room.a;
        cleanUpRoom(roomId);
        const peerSocket = io.sockets.sockets.get(peerId);
        if (peerSocket) {
          peerSocket.emit("partner_disconnected");
        }
      }
    }
  });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`Socket.IO server listening on port ${PORT}`);
});
