import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { db } from "../firebase";

export const getMessages = async (roomId) => {
  const q = query(
    collection(db, "rooms", roomId, "messages"),
    orderBy("timestamp")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data());
};
