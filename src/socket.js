import { io } from "socket.io-client";

const socket = io("http://192.168.1.104:3000"); // HOST IP

export default socket;
