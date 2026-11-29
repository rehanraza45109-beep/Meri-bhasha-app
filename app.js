const state = {
  language: "hi-IN",
  listening: false,
  documentName: null
};

const statusEl = document.getElementById("status");
const micButton = document.getElementById("micButton");
const micLabel = document.getElementById("micLabel");
const conversation = document.getElementById("conversation");
const documentInput = document.getElementById("documentInput");
const documentPreview = document.getElementById("documentPreview");

const responses = {
  hi: {
    explain: "Ye document ek form/document hai. Main iske important points ko simple Hindi mein samjha sakta hoon.",
    fill: "Form mein jo fields dikh rahi hain, unhe ek-ek karke fill karein. Name mein apna poora naam aur Date of Birth mein apni janm-tithi bharni hoti hai.",
    date: "Document mein agar koi important date clearly available hai to main use highlight karunga. Demo mein date verification ke liye official document bhi check karein.",
    term: "Income proof ka matlab aisa document hota hai jo aapki income ko prove karta hai, jaise salary slip ya relevant official proof.",
    generic: "Maine aapki baat samajhne ki koshish ki. Aap document ke baare mein kya jaana chahte hain?"
  },
  en: {
    explain: "This document appears to be a form or official document. I can explain its important parts in simple English.",
    fill: "Fill the visible fields one by one. For example, enter your full name in the Name field and your date of birth in the Date of Birth field.",
    date: "I can highlight an important date when it is clearly available. For important deadlines, please verify the official document too.",
    term: "Income proof means a document used to support or verify your income, such as a salary slip or another accepted official document.",
    generic: "I understood that you need help with the document. What would you like to know?"
  }
};

function currentLang() {
  return state.language.startsWith("hi") ? "hi" : "en";
}

function addMessage(type, text) {
  const wrapper = document.createElement("div");
  wrapper.className = `message ${type}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = type === "assistant" ? "म" : "You";

  const content = document.createElement("div");
  const name = document.createElement("strong");
  name.textContent = type === "assistant" ? "Meri Bhasha" : "You";
  const p = document.createElement("p");
  p.textContent = text;

  content.append(name, p);
  wrapper.append(avatar, content);
  conversation.appendChild(wrapper);
  wrapper.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = state.language;
  utterance.rate = 0.92;
  window.speechSynthesis.speak(utterance);
}

function answerFor(text) {
  const t = text.toLowerCase();
  const r = responses[currentLang()];

  if (t.includes("fill") || t.includes("bhar") || t.includes("form")) return r.fill;
  if (t.includes("date") || t.includes("last date") || t.includes("deadline")) return r.date;
  if (t.includes("income") || t.includes("proof")) return r.term;
  if (t.includes("kya likha") || t.includes("explain") || t.includes("samajh")) return r.explain;
  return r.generic;
}

function processUserSpeech(text) {
  addMessage("user", text);

  const reply = answerFor(text);
  setTimeout(() => {
    addMessage("assistant", reply);
    speak(reply);
    statusEl.textContent = "Ready";
  }, 350);
}

function showListening() {
  state.listening = true;
  micButton.classList.add("listening");
  micLabel.textContent = "Sun raha hoon... boliye";
  statusEl.textContent = "Listening";
}

function stopListening() {
  state.listening = false;
  micButton.classList.remove("listening");
  micLabel.textContent = "Bolne ke liye tap karein";
  statusEl.textContent = "Ready";
}

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

let recognition = null;

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = showListening;

  recognition.onresult = (event) => {
    const text = event.results[0][0].transcript.trim();
    stopListening();

    if (text) {
      processUserSpeech(text);
    } else {
      handleSpeechProblem();
    }
  };

  recognition.onerror = (event) => {
    stopListening();

    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      addMessage(
        "assistant",
        currentLang() === "hi"
          ? "Microphone permission allow karein. Agar permission already hai, browser settings check karein."
          : "Please allow microphone permission. If it is already allowed, check your browser settings."
      );
      return;
    }

    handleSpeechProblem();
  };

  recognition.onend = stopListening;
} else {
  statusEl.textContent = "Voice unavailable";
}

function handleSpeechProblem() {
  const message = currentLang() === "hi"
    ? "Mujhe aapki baat clearly sunai nahi di. Please thoda slowly dobara boliye."
    : "I could not hear that clearly. Please speak slowly and try again.";

  addMessage("assistant", message);
  speak(message);
}

micButton.addEventListener("click", () => {
  if (!recognition) {
    handleSpeechProblem();
    return;
  }

  if (state.listening) {
    recognition.stop();
    return;
  }

  recognition.lang = state.language;
  try {
    recognition.start();
  } catch (error) {
    statusEl.textContent = "Try again";
  }
});

document.querySelectorAll(".lang").forEach((button) => {
  button.addEventListener("click", () => {
    state.language = button.dataset.lang;

    document.querySelectorAll(".lang").forEach((item) => {
      item.classList.remove("active");
    });

    button.classList.add("active");

    document.getElementById("voiceHint").textContent =
      state.language === "hi-IN"
        ? "Try: “Is form mein kya fill karna hai?”"
        : "Try: “What do I need to fill in this form?”";
  });
});

document.querySelectorAll(".quick-actions button").forEach((button) => {
  button.addEventListener("click", () => {
    const question = button.dataset.question;
    processUserSpeech(question);
  });
});

documentInput.addEventListener("change", () => {
  const file = documentInput.files[0];
  if (!file) return;

  state.documentName = file.name;
  documentPreview.classList.remove("hidden");
  documentPreview.innerHTML = `
    <strong>Uploaded:</strong> ${escapeHtml(file.name)}
    <br>
    <span>Document ready for voice questions.</span>
  `;

  addMessage(
    "assistant",
    currentLang() === "hi"
      ? "Document upload ho gaya hai. Ab aap bolkar pooch sakte hain ki isme kya likha hai ya kya fill karna hai."
      : "The document is uploaded. You can now ask what it says or what you need to fill in."
  );
});

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
