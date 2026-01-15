import * as webllm from "https://esm.run/@mlc-ai/web-llm";

const input = document.getElementById("input");
const log = document.getElementById("log");
const button = document.getElementById("send");

let engine;

// ---------------------------
// INIT AI
// ---------------------------
async function initAI() {
  log.textContent = "Loading AI model (first load may take ~30s)...";

  engine = await webllm.CreateMLCEngine({
    model: "phi-3-mini-4k-instruct",
    device: "webgpu" // fallback later if needed
  });

  log.textContent = "AI ready.\n";
}

initAI();

// ---------------------------
// PROMPT (COMPILER MODE)
// ---------------------------
function buildPrompt(userText) {
  return `
You are a compiler that translates messy human text into JavaScript-readable JSON.

RULES:
- Output ONLY valid JSON
- No explanations
- No markdown
- No comments
- Missing info must be null

Allowed intents:
- "schedule"
- "query"
- "unknown"

Schema:
{
  intent: string,
  task: string | null,
  duration_minutes: number | null,
  date: string | null,
  time_preference: string | null,
  flexibility: boolean
}

Examples:

Input:
"study math for 2 hours tomorrow evening"
Output:
{
  "intent": "schedule",
  "task": "study math",
  "duration_minutes": 120,
  "date": "tomorrow",
  "time_preference": "evening",
  "flexibility": true
}

Input:
"when should i do gym this week"
Output:
{
  "intent": "query",
  "task": "gym",
  "duration_minutes": null,
  "date": "this week",
  "time_preference": null,
  "flexibility": true
}

NOW TRANSLATE THIS INPUT:
"${userText}"
`;
}

// ---------------------------
// SCHEDULER (DETERMINISTIC)
// ---------------------------
function findBestSlot({ duration_minutes }) {
  // VERY SIMPLE DEMO SCHEDULER
  // Pretend the user is free today 16:00–22:00

  const startHour = 16;
  const startMinute = 0;

  const start = new Date();
  start.setHours(startHour, startMinute, 0, 0);

  const end = new Date(start.getTime() + duration_minutes * 60000);

  return {
    date: start.toDateString(),
    start: start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    end: end.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  };
}

// ---------------------------
// FRIENDLY RESPONSE (NO LOGIC)
// ---------------------------
function formatResponse(task, slot) {
  return `✅ Scheduled "${task}" on ${slot.date}
🕒 ${slot.start} – ${slot.end}

If you don’t like this time, tell me to change it.`;
}

// ---------------------------
// CLICK HANDLER
// ---------------------------
button.onclick = async () => {
  const text = input.value.trim();
  if (!text) return;

  log.textContent = "Parsing input...\n";

  const prompt = buildPrompt(text);

  let raw;
  try {
    const res = await engine.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      temperature: 0
    });

    raw = res.choices[0].message.content;
  } catch (e) {
    log.textContent = "AI error. Try again.";
    return;
  }

  log.textContent += "\nRAW AI OUTPUT:\n" + raw + "\n";

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    log.textContent += "\n❌ Invalid JSON from AI.";
    return;
  }

  if (parsed.intent !== "schedule") {
    log.textContent += "\n⚠️ I can only schedule tasks for now.";
    return;
  }

  if (!parsed.duration_minutes || !parsed.task) {
    log.textContent += "\n⚠️ Missing task or duration.";
    return;
  }

  const slot = findBestSlot(parsed);

  const response = formatResponse(parsed.task, slot);

  log.textContent += "\n\n" + response;
};
