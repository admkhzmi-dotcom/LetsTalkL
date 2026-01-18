import { initializeApp } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js";
import { getDatabase, ref, push, set, get } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-database.js";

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
const db = getDatabase(app);

const titleEl = document.getElementById("title");
const msgEl = document.getElementById("message");
const statusEl = document.getElementById("status");
const btnConfirm = document.getElementById("btnConfirm");
const btnReply = document.getElementById("btnReply");
const replyBox = document.getElementById("replyBox");

function qs(name) {
  return new URLSearchParams(location.search).get(name);
}

const linkId = qs("l");

btnReply.addEventListener("click", () => {
  replyBox.classList.toggle("hidden");
});

async function loadLink() {
  if (!linkId) {
    titleEl.textContent = "Missing link";
    msgEl.textContent = "This page needs a link id. Ask the sender for the correct link.";
    return;
  }

  // Load message content
  try {
    const snap = await get(ref(db, `links/${linkId}`));
    if (!snap.exists()) {
      titleEl.textContent = "Link not found";
      msgEl.textContent = "This link doesn’t exist (or was deleted).";
      return;
    }

    const data = snap.val();
    const name = (data.name || "").trim();
    titleEl.textContent = data.title || "Hey 🙂";
    msgEl.textContent = (name ? `Hi ${name},\n\n` : "") + (data.message || "");
  } catch (e) {
    console.error(e);
    titleEl.textContent = "Error";
    msgEl.textContent = "Could not load message. Please try again later.";
    return;
  }

  // Log OPEN (anonymous)
  try {
    const openRef = push(ref(db, `links/${linkId}/opens`));
    await set(openRef, { ts: Date.now() });
    statusEl.textContent = "✓ Opened recorded (anonymous).";
  } catch (e) {
    console.error(e);
    statusEl.textContent = "Could not record open (rules/config issue).";
  }
}

btnConfirm.addEventListener("click", async () => {
  if (!linkId) return;

  try {
    const cRef = push(ref(db, `links/${linkId}/confirmations`));
    await set(cRef, { ts: Date.now() });
    statusEl.textContent = "✓ Confirmation sent. Thank you.";
    btnConfirm.disabled = true;
    btnConfirm.textContent = "Confirmed";
  } catch (e) {
    console.error(e);
    statusEl.textContent = "Could not send confirmation.";
  }
});

loadLink();
