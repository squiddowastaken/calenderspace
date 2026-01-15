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

/* SAME FIREBASE AS OPENSPACE */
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
const calendarEl = document.getElementById("calendar");

let user = null;

/* AUTH */
loginBtn.onclick = () => signInWithPopup(auth, provider);

onAuthStateChanged(auth, u => {
  if (!u) return;
  user = u;
  loginBtn.style.display = "none";
  calendarUI.style.display = "block";
  loadTasks();
});

/* ENTER KEY */
input.addEventListener("keydown", e => {
  if (e.key === "Enter") sendMessage();
});
send.onclick = sendMessage;

/* FAKE AI PARSER */
function parseText(text) {
  const m = text.match(/(\d+)\s*(h|hr|hrs|hour)/i);
  return {
    task: text.replace(m?.[0] || "", "").trim(),
    duration: m ? Number(m[1]) * 60 : 60
  };
}

/* FIND SLOT */
function findTime() {
  const d = new Date();
  d.setMinutes(d.getMinutes() + 30);
  return {
    date: d.toDateString(),
    time: d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  };
}

/* SEND MESSAGE */
async function sendMessage() {
  const text = input.value.trim();
  if (!text) return;
  input.value = "";

  messages.innerHTML += `
    <div class="message">
      <div class="message-content">
        <div class="username">You</div>
        <div>${text}</div>
      </div>
    </div>
  `;

  messages.innerHTML += `
    <div class="message ai">
      <div class="message-content">
        <div class="username">Calendar AI</div>
        <div>Thinking…</div>
      </div>
    </div>
  `;

  messages.scrollTop = messages.scrollHeight;

  const parsed = parseText(text);
  const slot = findTime();

  await addDoc(collection(db, "calendarTasks"), {
    uid: user.uid,
    task: parsed.task,
    date: slot.date,
    time: slot.time,
    created: Date.now()
  });

  messages.lastElementChild.innerHTML = `
    <div class="message-content">
      <div class="username">Calendar AI</div>
      <div>
        Scheduled <b>${parsed.task}</b><br>
        📅 ${slot.date}<br>
        🕒 ${slot.time}
      </div>
    </div>
  `;
}

/* LIVE CALENDAR */
function loadTasks() {
  const q = query(
    collection(db, "calendarTasks"),
    where("uid", "==", user.uid),
    orderBy("created")
  );

  onSnapshot(q, snap => {
    const tasks = [];
    snap.forEach(d => tasks.push(d.data()));
    renderCalendar(tasks);
  });
}

function renderCalendar(tasks) {
  calendarEl.innerHTML = "";
  const days = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const key = d.toDateString();

    calendarEl.innerHTML += `
      <div class="day">
        <h3>${days[d.getDay()]}</h3>
        ${tasks.filter(t => t.date === key).map(t => `
          <div class="event">
            <b>${t.task}</b><br>${t.time}
          </div>
        `).join("")}
      </div>
    `;
  }
}


