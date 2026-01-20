import { useEffect, useState } from "react";
import socket from "../socket";
import sendMessage from "../services/sendMessage";

function LanTest() {
  const [text, setText] = useState("");
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    socket.on("init", (state) => {
      setMessages(state.messages);
    });

    socket.on("message", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    return () => {
      socket.off("init");
      socket.off("message");
    };
  }, []);

  const send = async () => {
    if (!text.trim()) return;
    await sendMessage("room1", text);
    setText("");
  };

  return (
    <div>
      <h3>LAN Roommate Interaction</h3>

      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button onClick={send}>Send</button>

      {messages.map((m, i) => (
        <p key={i}>{m}</p>
      ))}
    </div>
  );
}

export default LanTest;
