import { initializeApp } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js";
import {
  getDatabase,
  ref,
  push,
  set,
  onValue,
  get
} from "https://www.gstatic.com/firebasejs/12.8.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyBM5SVqK23up-q4jClEc_5LqkqKXR0GyaA",
  authDomain: "l-app-359d5.firebaseapp.com",
  databaseURL: "https://l-app-359d5-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "l-app-359d5",
  storageBucket: "l-app-359d5.firebasestorage.app",
  messagingSenderId: "111653481792",
  appId: "1:111653481792:web:af5a98230a8811bf311ea5",
  measurementId: "G-BSBY8Z5G1Y"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

// UI
const loginBox = document.getElementById("loginBox");
const panel = document.getElementById("panel");
const btnLogin = document.getElementById("btnLogin");
const btnLogout = document.getElementById("btnLogout");
const emailEl = document.getElementById("email");
const passEl = document.getElementById("password");
const loginStatus = document.getElementById("loginStatus");

const newTitle = document.getElementById("newTitle");
const newName = document.getElementById("newName");
const newMsg = document.getElementById("newMsg");
const btnCreate = document.getElementById("btnCreate");
const createStatus = document.getElementById("createStatus");

const shareBox = document.getElementById("shareBox");
const shareLink = document.getElementById("shareLink");
const btnCopy = document.getElementById("btnCopy");

const trackId = document.getElementById("trackId");
const btnTrack = document.getElementById("btnTrack");

const stats = document.getElementById("stats");
const openCountEl = document.getElementById("openCount");
const confirmCountEl = document.getElementById("confirmCount");

const events = document.getElementById("events");
const eventList = document.getElementById("eventList");

let currentUid = null;
let openUnsub = null;
let confUnsub = null;

btnLogin.addEventListener("click", async () => {
  loginStatus.textContent = "Logging in…";
  try {
    await signInWithEmailAndPassword(auth, emailEl.value.trim(), passEl.value);
    loginStatus.textContent = "Logged in ✓";
  } catch (e) {
    console.error(e);
    loginStatus.textContent = "Login failed: " + (e?.message || e);
  }
});

btnLogout.addEventListener("click", async () => {
  await signOut(auth);
});

onAuthStateChanged(auth, (user) => {
  if (user) {
    currentUid = user.uid;
    loginBox.classList.add("hidden");
    panel.classList.remove("hidden");
    btnLogout.classList.remove("hidden");
  } else {
    currentUid = null;
    loginBox.classList.remove("hidden");
    panel.classList.add("hidden");
    btnLogout.classList.add("hidden");
  }
});

btnCreate.addEventListener("click", async () => {
  if (!currentUid) return;

  createStatus.textContent = "Creating…";

  const linkRef = push(ref(db, "links"));
  const linkId = linkRef.key;

  await set(linkRef, {
    ownerUid: currentUid,
    title: (newTitle.value.trim() || "Hey 🙂"),
    name: (newName.value.trim() || ""),
    message: (newMsg.value.trim() || "I wanted to talk when you’re ready."),
    createdAt: Date.now()
  });

  // Build share URL (works on GitHub Pages and localhost)
  const basePath = location.pathname.endsWith("/admin.html")
    ? location.pathname.replace("/admin.html", "/index.html")
    : location.pathname.replace("admin.html", "index.html");

  const shareUrl = `${location.origin}${basePath}?l=${encodeURIComponent(linkId)}`;

  shareLink.value = shareUrl;
  shareBox.classList.remove("hidden");
  createStatus.textContent = `Created ✓ LinkId: ${linkId}`;

  trackId.value = linkId;
  startTracking(linkId);
});

btnCopy.addEventListener("click", async () => {
  await navigator.clipboard.writeText(shareLink.value);
  btnCopy.textContent = "Copied";
  setTimeout(() => (btnCopy.textContent = "Copy"), 1200);
});

btnTrack.addEventListener("click", () => {
  const id = trackId.value.trim();
  if (!id) return;
  startTracking(id);
});

function startTracking(linkId) {
  // clean old listeners
  if (openUnsub) openUnsub();
  if (confUnsub) confUnsub();

  stats.classList.remove("hidden");
  events.classList.remove("hidden");
  eventList.innerHTML = "";

  const opensRef = ref(db, `links/${linkId}/opens`);
  const confRef = ref(db, `links/${linkId}/confirmations`);

  openUnsub = onValue(opensRef, (snap) => {
    const val = snap.val() || {};
    openCountEl.textContent = String(Object.keys(val).length);
    renderEvents(linkId);
  });

  confUnsub = onValue(confRef, (snap) => {
    const val = snap.val() || {};
    confirmCountEl.textContent = String(Object.keys(val).length);
    renderEvents(linkId);
  });
}

async function renderEvents(linkId) {
  eventList.innerHTML = "";

  const opensRef = ref(db, `links/${linkId}/opens`);
  const confRef = ref(db, `links/${linkId}/confirmations`);

  try {
    const [oSnap, cSnap] = await Promise.all([get(opensRef), get(confRef)]);
    const opens = Object.values(oSnap.val() || {}).map(x => ({ type: "Opened", ts: x.ts }));
    const confs = Object.values(cSnap.val() || {}).map(x => ({ type: "Confirmed", ts: x.ts }));

    const merged = opens.concat(confs).sort((a, b) => b.ts - a.ts).slice(0, 10);

    for (const e of merged) {
      const li = document.createElement("li");
      li.textContent = `${e.type} • ${new Date(e.ts).toLocaleString()}`;
      eventList.appendChild(li);
    }
  } catch (e) {
    console.error(e);
  }
}
