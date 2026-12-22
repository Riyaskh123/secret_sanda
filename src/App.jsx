import { useEffect, useState } from "react";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "firebase/auth";
import { doc, setDoc, onSnapshot, collection } from "firebase/firestore";
import { auth, db, drawFriend } from "./firebase";

import logo from "./assets/logo.png"

const field = "w-full rounded-xl bg-white px-4 py-3 text-slate-900 outline-offset-2";
const button = "w-full rounded-full bg-red-600 px-6 py-3 font-bold shadow-lg hover:bg-red-500 disabled:opacity-50";
const snow = Array.from({ length: 40 }, (_, i) => ({
  left: `${(i * 37) % 100}%`, fontSize: 8 + (i % 5) * 4, opacity: 0.3 + (i % 4) * 0.2,
  animationDuration: `${7 + (i % 6) * 2}s`, animationDelay: `-${(i * 1.3) % 15}s`,
}));

export default function App() {
  const [user, setUser] = useState();
  const [members, setMembers] = useState([]);
  const [open, setOpen] = useState(false);
  const [friendId, setFriendId] = useState();

  useEffect(() => onAuthStateChanged(auth, (u) => { setUser(u); setFriendId(); }), []);
  useEffect(() => {
    if (!user) return;
    const stops = [
      onSnapshot(collection(db, "members"), (s) => setMembers(s.docs.map((d) => ({ id: d.id, ...d.data() })))),
      onSnapshot(doc(db, "settings", "game"), (s) => setOpen(!!s.data()?.drawOpen)),
      onSnapshot(doc(db, "picks", user.uid), (s) => setFriendId(s.data()?.friendId)),
    ];
    return () => stops.forEach((stop) => stop());
  }, [user]);

  const me = members.find((m) => m.id === user?.uid);

  return (
    <main className="mx-auto flex max-w-md flex-col items-center gap-6 px-5 py-8 text-center">
      {snow.map((style, i) => <span key={i} aria-hidden className="flake" style={style}>❄</span>)}

      <div>
        <img src={logo}  className="w-[250px] drop-shadow-(color:white) drop-shadow-2xl"/>
      </div>
      <div aria-hidden className="flex gap-8 text-4xl">
        {["🔔", "⭐", "🎄", "⭐", "🔔"].map((x, i) => <span key={i} className="swing" style={{ animationDelay: `-${i * 0.6}s` }}>{x}</span>)}
      </div>
      <h1 className="text-5xl sm:text-6xl">Secret Santa draw</h1>
      {user === undefined ? <p>Loading…</p> : !user ? <Auth /> : (
        <>
          {!me ? <Profile uid={user.uid} open={open} />
            : <Draw uid={user.uid} open={open} friend={members.find((m) => m.id === friendId)} />}
          <section className="w-full">
            <h2 className="mb-3 text-3xl">On the list ({members.length})</h2>
            <ul className="flex flex-wrap justify-center gap-2">
              {members.map((m) => <li key={m.id} className="pop rounded-full bg-emerald-700 px-4 py-1">{m.name}</li>)}
            </ul>
          </section>
          <button className="underline" onClick={() => signOut(auth)}>Sign out</button>
        </>
      )}
    </main>
  );
}

function Auth() {
  const [joining, setJoining] = useState(true);
  const [error, setError] = useState("");
  async function submit(ev) {
    ev.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(ev.target));
    try {
      await (joining ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(auth, email, password);
    } catch (err) { setError(err.message.replace("Firebase: Error ", "")); }
  }
  return (
    <form onSubmit={submit} className="flex w-full flex-col gap-3">
      {error && <p className="text-red-600" role="alert">{error}</p>}
      <input name="email" type="email" required placeholder="Email" className={field} />
      <input name="password" type="password" required minLength={6} placeholder="Password (6+ characters)" className={field} />
      <button className={button}>{joining ? "Register" : "Sign in"}</button>
      <button type="button" className="underline" onClick={() => setJoining(!joining)}>
        {joining ? "I already registered" : "I'm new here"}
      </button>
    </form>
  );
}

function Profile({ uid, open }) {
  const [error, setError] = useState("");
  if (open) return <p>The draw has started, so new names can't be added.</p>;
  async function submit(ev) {
    ev.preventDefault();
    const data = Object.fromEntries(new FormData(ev.target));
    try { await setDoc(doc(db, "members", uid), { ...data, drawn: false }); }
    catch { setError("Couldn't save your name. Try again."); }
  }
  return (
    <form onSubmit={submit} className="flex w-full flex-col gap-3">
      {error && <p className="text-red" role="alert">{error}</p>}
      <input name="name" required maxLength={40} placeholder="Your name" className={field} />
      <button className={button}>Add me to the list</button>
    </form>
  );
}

function Draw({ uid, open, friend }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function draw() {
    setBusy(true); setError("");
    try {
      await new Promise((r) => setTimeout(r, 1500)); // let the gift shake
      await drawFriend(uid);
    } catch (err) { setError(err.message); }
    setBusy(false);
  }
  if (friend && !busy) return (
    <div className="pop w-full rounded-3xl border-4 border-dashed border-red-600 bg-amber-50 p-6 text-slate-900">
      <p>Your Christmas friend is</p>
      <h2 className="my-2 break-words text-5xl text-red-700">{friend.name}</h2>
      {friend.wish && <p>Wishes for: {friend.wish}</p>}
      <p className="mt-3 text-sm">Keep it a secret 🤫</p>
    </div>
  );
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <span aria-hidden className={`text-9xl ${busy ? "shake" : "swing"}`}>🎁</span>
      <button className={button} disabled={!open || busy} onClick={draw}>
        {busy ? "Drawing…" : "Draw my friend"}
      </button>
      {!open && <p>Waiting for the organiser to open the draw.</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
