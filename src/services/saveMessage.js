import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";

export const saveMessage = async (roomId, text) => {
  await addDoc(collection(db, "rooms", roomId, "messages"), {
    text,
    timestamp: serverTimestamp()
  });
};
