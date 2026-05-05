import { useState, useRef, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase/config";

const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_KEY);
let cachedContext = "";

const SYSTEM_PROMPT = `You are NagarBot, the AI assistant for CivicChain-NagarSeva — a civic infrastructure management platform for Indian municipal corporations. You help citizens, administrators, and contractors with:
- Project status and updates
- Budget information
- How to file complaints or project ideas
- Contractor bidding process
- General civic governance questions
- MPLADS scheme information

Keep responses concise (2-4 sentences). Be helpful, friendly, and use simple language. If asked about specific project data, say you can access the dashboard for real-time info. Always respond in the same language the user writes in (Hindi or English).`;

const QUICK_PROMPTS = [
  "How do I file a complaint?",
  "What projects are active?",
  "How does contractor bidding work?",
  "What is MPLADS?",
];

export default function Chatbot() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: "bot", text: `Namaskar! 🙏 I'm NagarBot, your CivicChain assistant. How can I help you today?` }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

 
  const sendMessage = async (text) => {
  const msg = text || input.trim();
  if (!msg) return;

  setInput("");
  setMessages(prev => [...prev, { role: "user", text: msg }]);
  setLoading(true);

  try {
    // 🧠 STEP 1: Collect Firebase Data
    let context = "";

if (!cachedContext) {
  const projectSnap = await getDocs(collection(db, "projects"));
  projectSnap.forEach(doc => {
    const d = doc.data();
    context += `Project: ${d.title}, Status: ${d.status}, Budget: ${d.budget}\n`;
  });

  const complaintSnap = await getDocs(collection(db, "complaints"));
  complaintSnap.forEach(doc => {
    const d = doc.data();
    context += `Complaint: ${d.title}, Status: ${d.status}\n`;
  });

  const bidSnap = await getDocs(collection(db, "bids"));
  bidSnap.forEach(doc => {
    const d = doc.data();
    context += `Bid: ${d.amount}, Project: ${d.projectId}\n`;
  });

  cachedContext = context.slice(0, 2000);
}

// ✅ use cached data
context = cachedContext;

    // 🤖 STEP 2: Gemini AI
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const result = await model.generateContent([
      SYSTEM_PROMPT,
      `Answer using ONLY this website data:
${context}

Question:
${msg}`
    ]);

    const reply = result.response.text();

    // 🧾 STEP 3: Show reply
    setMessages(prev => [...prev, { role: "bot", text: reply }]);

  } catch (err) {
    console.error(err);

    setMessages(prev => [...prev, {
      role: "bot",
      text: "AI error, try again"
    }]);
  }

  setLoading(false);
};
  return (
    <>
      <button className="chatbot-fab" onClick={() => setOpen(o => !o)} title="Chat with NagarBot">
        {open ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        )}
      </button>

      {open && (
        <div className="chatbot-panel">
          <div className="chat-header">
            <div className="avatar" style={{ width: 28, height: 28, fontSize: 11, background: "rgba(255,255,255,0.2)", color: "#fff" }}>AI</div>
            <h3>NagarBot</h3>
            <span style={{ fontSize: 11, opacity: 0.7 }}>Civic Assistant</span>
          </div>

          <div className="chat-messages">
            {messages.map((m, i) => (
              <div key={i} className={`chat-msg ${m.role}`}>
                <div className="chat-bubble">{m.text}</div>
              </div>
            ))}
            {loading && (
              <div className="chat-msg bot">
                <div className="chat-bubble" style={{ opacity: 0.6 }}>
                  <span>Thinking</span>
                  <span style={{ animation: "pulse 1s infinite" }}>...</span>
                </div>
              </div>
            )}
            {messages.length === 1 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
                {QUICK_PROMPTS.map(q => (
                  <button key={q} onClick={() => sendMessage(q)} style={{ background: "var(--primary-light)", border: "1px solid var(--border)", borderRadius: 8, padding: "6px 10px", fontSize: 12, cursor: "pointer", textAlign: "left", color: "var(--primary)", fontWeight: 500 }}>
                    {q}
                  </button>
                ))}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="chat-input-row">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && sendMessage()}
              placeholder="Ask anything about CivicChain..."
              disabled={loading}
            />
            <button className="chat-send-btn" onClick={() => sendMessage()} disabled={loading}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
