import socket from "../socket";
import { saveMessage } from "./saveMessage";

const sendMessage = async (roomId, text) => {
  socket.emit("message", text);        // LAN real-time
  await saveMessage(roomId, text);     // Firebase storage
};

export default sendMessage;
