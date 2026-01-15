import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";

/* 🔥 SAME FIREBASE AS OPENSPACE */
const app = initializeApp({
  apiKey: "AIzaSyANVx0rYT9nTYCppGJBLLL90FjgdUEsdzw",
  authDomain: "openspacechatsite.firebaseapp.com",
  projectId: "openspacechatsite"
});

const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

const loginBtn = document.getElementById("loginBtn");
const calendarUI = document.getElementById("calendarUI");
const input = document.getElementById("input");
const send = document.getElementById("send");
const messages = document.getElementById("messages");

let user = null;

/* 🔐 AUTH */
loginBtn.onclick = () => signInWithPopup(auth, provider);

onAuthStateChanged(auth, u => {
  if (!u) return;
  user = u;
  loginBtn.style.display = "none";
  calendarUI.style.display = "block";
  loadTasks();
});

/* 🧠 MINI AI TRANSLATOR */
function parseText(text) {
  const durationMatch = text.match(/(\d+)\s*(h|hr|hrs|hour)/i);
  const duration = durationMatch ? Number(durationMatch[1]) * 60 : 60;

  const task = text
    .replace(durationMatch?.[0] || "", "")
    .trim();

  return {
    task,
    duration
  };
}

/* 🗓️ FIND SLOT (simple) */
function findTime(duration) {
  const start = new Date();
  start.setMinutes(start.getMinutes() + 30);

  return {
    date: start.toDateString(),
    time: start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  };
}

/* ➕ ADD TASK */send.onclick = async () => {
  const text = input.value.trim();
  if (!text) return;
  input.value = "";

  // USER MESSAGE (local)
  messages.innerHTML += `
    <div class="message">
      <div class="message-content">
        <div class="username">You</div>
        <div>${text}</div>
      </div>
    </div>
  `;

  const parsed = parseText(text);
  const slot = findTime(parsed.duration);

  await addDoc(collection(db, "calendarTasks"), {
    uid: user.uid,
    raw: text,
    task: parsed.task,
    duration: parsed.duration,
    date: slot.date,
    time: slot.time,
    created: Date.now()
  });

  // AI RESPONSE
  messages.innerHTML += `
    <div class="message ai">
      <div class="message-content">
        <div class="username">Calendar AI</div>
        <div>
          I scheduled <b>${parsed.task}</b><br>
          📅 ${slot.date}<br>
          🕒 ${slot.time}<br>
          <span class="small">Tell me if you want to move it.</span>
        </div>
      </div>
    </div>
  `;

  messages.scrollTop = messages.scrollHeight;
};


/* 📡 LOAD TASKS */
function loadTasks() {
  const q = query(
    collection(db, "calendarTasks"),
    where("uid", "==", user.uid),
    orderBy("created")
  );

  onSnapshot(q, snap => {
    messages.innerHTML = "";
    snap.forEach(d => {
      const t = d.data();
      messages.innerHTML += `
        <div class="message">
          <div class="message-content">
            <div class="username">AI Scheduler</div>
            <div>
              📌 <b>${t.task}</b><br>
              🕒 ${t.date} at ${t.time}<br>
              <span class="small">${t.raw}</span>
            </div>
          </div>
        </div>
      `;
    });
  });
}

send.addEventListener("keydown", e => e.key === "Enter" && send.onclick());

