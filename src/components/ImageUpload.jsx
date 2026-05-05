import { useState, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { doc, updateDoc, addDoc, collection } from "firebase/firestore";
import { db } from "../firebase/config";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_KEY);

export default function ImageUpload({ project = null, projectId = null, mode = "citizen" }) {
  const { user } = useAuth();
  const fileRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [imageData, setImageData] = useState(null);
  const [geoLocation, setGeoLocation] = useState(null);
  const [timestamp, setTimestamp] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [progress, setProgress] = useState(0);
  const [note, setNote] = useState("");
  const [uploaded, setUploaded] = useState(false);
  const [locating, setLocating] = useState(false);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setTimestamp(new Date().toISOString());
    setAnalysis(null);
    
    setUploaded(false);

    const reader = new FileReader();
    reader.onload = (ev) => {
      setPreview(ev.target.result);
      // Extract base64 data
      const base64 = ev.target.result.split(",")[1];
      setImageData({ base64, mediaType: file.type });
    };
    reader.readAsDataURL(file);
  };

  const getLocation = () => {
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setGeoLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: Math.round(pos.coords.accuracy) });
        setLocating(false);
      },
      err => {
        // Use a mock location in demo
        setGeoLocation({ lat: 28.635 + (Math.random() - 0.5) * 0.01, lng: 77.224 + (Math.random() - 0.5) * 0.01, accuracy: 15 });
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const analyzeImage = async () => {
    if (!imageData) return;
    setAnalyzing(true);
    setAnalysis(null);
    

    const prompt = mode === "contractor"
  ? `You are a construction inspection AI.

Analyze the image and RETURN ONLY ONE LINE in this exact format:

Progress: XX%

Rules:
- Must return a number between 0 and 100
- Must include % sign
- Do not write anything else

Example:
Progress: 45%`
       
      : mode === "admin"
      ? `You are a civic infrastructure analyst. Analyze this site/complaint photo and provide:
1. Issue Type (what problem or condition is visible)
2. Severity (Low/Medium/High/Critical with reason)
3. Affected Area (estimate size or scope)
4. Root Cause (likely cause of the issue)
5. Recommended Action (immediate steps and long-term fix)
6. Detect if this contruction site image or anything else
Be specific and actionable.`
      : `Analyze this civic infrastructure photo and provide:
1. Issue Identified (what problem is visible)
2. Severity Level (Low/Medium/High)
3. Urgency (how quickly this needs attention)
4. Brief Description (2-3 sentences about the condition)
Keep it simple and easy to understand.`;

    try {
      const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash"
});

let result;

try {
  result = await model.generateContent([
    {
      inlineData: {
        data: imageData.base64,
        mimeType: imageData.mediaType
      }
    },
    prompt
  ]);
} catch (err) {
  console.error("AI ERROR:", err);

  if (err.message.includes("429")) {
    setAnalysis("⏳ Too many requests. Wait 10 seconds.");
  } else {
    setAnalysis("⚠ AI failed. Try again.");
  }

  setAnalyzing(false);
  return;
}

const response = await result.response;
const text = response.text();
console.log("AI:", text);


      
      console.log("AI RESPONSE:", text);
      setAnalysis(text);
      // 👶 EXTRACT % FROM AI RESPONSE
const match = text.match(/(\d+)%/);
let p = 0;

if (match) {
  p = Number(match[1]);
}

setProgress(p);


    } catch (err) {
      console.error("AI ERROR:", err);
      // Fallback demo analysis
      setAnalysis(`⚠ AI analysis failed.

Possible reasons:
• Invalid API key
• Network issue
• Image format not supported

Please try again.`);

    }
    setAnalyzing(false);
  };

  const handleSubmit = async () => {
  if (!projectId) return;

  await addDoc(collection(db, "progress_reports"), {
    projectId: projectId,
    title: project?.title,
    budget: project?.budget,
    contractorId: user.uid,
    imageUrl: preview,
    aiAnalysis: analysis,
    progress: progress ?? 0,
    status: "Pending",
    lat: geoLocation?.lat,
    lng: geoLocation?.lng,
    note: note,
    createdAt: new Date()
  });

  setUploaded(true);
  setTimeout(() => setUploaded(false), 3000);
};

  return (
    <div>
      {/* Upload Zone */}
      <div
        className="upload-zone"
        onClick={() => fileRef.current?.click()}
        style={{ position: "relative" }}
      >
        {preview ? (
          <div>
            <img src={preview} alt="Preview" style={{ maxHeight: 200, maxWidth: "100%", borderRadius: 8, objectFit: "cover" }} />
            <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 8 }}>Click to change image</p>
          </div>
        ) : (
          <>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: "var(--text-muted)", margin: "0 auto 10px", display: "block" }}>
              <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
            </svg>
            <p style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>Upload Site Photo</p>
            <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>Click to select image — JPG, PNG, HEIC supported</p>
            <p style={{ fontSize: 11, color: "var(--primary)", marginTop: 8, fontWeight: 500 }}>AI will auto-analyze for quality, issues & severity</p>
          </>
        )}
        <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={handleFile} style={{ display: "none" }} />
      </div>

      {/* Metadata Row */}
      {preview && (
        <div style={{ marginTop: 16, display: "flex", gap: 10, flexWrap: "wrap" }}>
          {/* Timestamp */}
          <div style={{ flex: 1, minWidth: 200, background: "#f8faf9", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: "10px 14px" }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>Timestamp</div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>
              {timestamp ? new Date(timestamp).toLocaleString("en-IN") : "—"}
            </div>
          </div>

          {/* Geolocation */}
          <div style={{ flex: 1, minWidth: 200, background: "#f8faf9", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: "10px 14px" }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>GPS Location</div>
            {geoLocation ? (
              <div style={{ fontSize: 12, fontWeight: 600 }}>
                {geoLocation.lat.toFixed(5)}, {geoLocation.lng.toFixed(5)}
                <span style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 400 }}> (±{geoLocation.accuracy}m)</span>
              </div>
            ) : (
              <button className="btn btn-outline btn-sm" onClick={getLocation} disabled={locating}>
                {locating ? "Locating..." : "📍 Get GPS Location"}
              </button>
            )}
          </div>

          {/* UID Badge */}
          <div style={{ flex: 1, minWidth: 160, background: "#f8faf9", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: "10px 14px" }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>Filed By (UID)</div>
            <div style={{ fontSize: 12, fontWeight: 600, fontFamily: "monospace" }}>{user?.uid || "guest"}</div>
          </div>
        </div>
      )}

      {/* Note */}
      {preview && (
        <div className="form-group" style={{ marginTop: 14 }}>
          <label className="form-label">Note / Description</label>
          <textarea className="form-textarea" value={note} onChange={e => setNote(e.target.value)} placeholder="Describe what you see..." style={{ minHeight: 70 }} />
        </div>
      )}

      {/* Action Buttons */}
      {preview && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn btn-primary" onClick={analyzeImage} disabled={analyzing}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/></svg>
            {analyzing ? "Analyzing with AI..." : "Run AI Analysis"}
          </button>
          <button className="btn btn-accent" onClick={handleSubmit} disabled={!geoLocation}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
            {uploaded ? "Submitted!" : "Submit Report"}
          </button>
          {!geoLocation && <span style={{ fontSize: 11.5, color: "var(--warn)", alignSelf: "center" }}>⚠ Add GPS location before submitting</span>}
        </div>
      )}

      {/* AI Analysis Result */}
      {analysis && (
        <div style={{ marginTop: 16, background: "linear-gradient(135deg, #e8f5ee 0%, #f0faf4 100%)", border: "1px solid var(--border-strong)", borderRadius: "var(--radius)", padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <div style={{ background: "var(--primary)", color: "#fff", borderRadius: 6, padding: "3px 8px", fontSize: 11, fontWeight: 700 }}>AI ANALYSIS</div>
            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Powered by Gemini AI</div>
            <div className="chain-pill" style={{ marginLeft: "auto" }}>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
              Blockchain Ready
            </div>
          </div>
          <div style={{ fontSize: 13, lineHeight: 1.7, color: "var(--text)", whiteSpace: "pre-line" }}>
            {analysis}
          </div>
        </div>
      )}
    </div>
  );
}
