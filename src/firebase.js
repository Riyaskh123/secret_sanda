import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, doc, collection, getDocs, runTransaction } from "firebase/firestore";

const e = import.meta.env;
const app = initializeApp({ apiKey: e.VITE_API_KEY, authDomain: e.VITE_AUTH_DOMAIN, projectId: e.VITE_PROJECT_ID, appId: e.VITE_APP_ID });
export const auth = getAuth(app);
export const db = getFirestore(app);

export async function drawFriend(uid) {
  const ids = (await getDocs(collection(db, "members"))).docs.map((d) => d.id);
  return runTransaction(db, async (tx) => {
    const mine = await tx.get(doc(db, "picks", uid));
    if (mine.exists()) return mine.data().friendId;
    const rows = await Promise.all(ids.map(async (id) => ({
      id,
      drawn: (await tx.get(doc(db, "members", id))).data().drawn,
      taken: (await tx.get(doc(db, "taken", id))).exists(),
    })));
    const free = rows.filter((r) => !r.taken && r.id !== uid);
    if (!free.length) throw new Error("No friends left to draw. Ask the organiser.");
    // If only one other person still has to draw and is unpicked, take them,
    // otherwise they would be left with only their own name.
    const waiting = rows.filter((r) => !r.drawn && r.id !== uid);
    const forced = waiting.length === 1 && free.find((r) => r.id === waiting[0].id);
    const friend = forced || free[crypto.getRandomValues(new Uint32Array(1))[0] % free.length];
    tx.set(doc(db, "picks", uid), { friendId: friend.id });
    tx.set(doc(db, "taken", friend.id), { taken: true });
    tx.update(doc(db, "members", uid), { drawn: true });
    return friend.id;
  });
}
