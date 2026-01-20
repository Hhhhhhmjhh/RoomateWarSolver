const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

let sharedState = {
  messages: []
};

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // Send current state to new user
  socket.emit("init", sharedState);

  socket.on("message", (msg) => {
    sharedState.messages.push(msg);
    io.emit("message", msg);
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

server.listen(3000, () => {
  console.log("LAN server running on port 3000");
});
