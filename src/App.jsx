import { useState, useRef, useEffect } from "react";

const STAGES = [
  { id: "welcome", label: "Welcome", icon: "✦" },
  { id: "profile", label: "Profile", icon: "01" },
  { id: "documents", label: "Documents", icon: "02" },
  { id: "income", label: "Income", icon: "03" },
  { id: "deductions", label: "Deductions", icon: "04" },
  { id: "review", label: "Analysis", icon: "05" },
  { id: "form1040", label: "Form 1040", icon: "06" },
];

const FILING_STATUSES = [
  "Single",
  "Married Filing Jointly",
  "Married Filing Separately",
  "Head of Household",
  "Qualifying Widow(er)",
];

const DOC_CHECKLIST = [
  { id: "w2", label: "W-2", desc: "Wages & Salary", required: true },
  { id: "1099int", label: "1099-INT", desc: "Interest Income", required: false },
  { id: "1099div", label: "1099-DIV", desc: "Dividends", required: false },
  { id: "1099b", label: "1099-B", desc: "Brokerage / Trading", required: false },
  { id: "1099nec", label: "1099-NEC", desc: "Self-Employment", required: false },
  { id: "1099misc", label: "1099-MISC", desc: "Miscellaneous Income", required: false },
  { id: "sch_e", label: "Schedule E", desc: "Rental Income", required: false },
  { id: "k1", label: "K-1", desc: "Partnership / S-Corp", required: false },
  { id: "prior", label: "Prior Return", desc: "Last Year's Tax Return", required: false },
  { id: "mortgage", label: "Form 1098", desc: "Mortgage Interest", required: false },
  { id: "charity", label: "Donation Records", desc: "Charitable Contributions", required: false },
  { id: "medical", label: "Medical Records", desc: "Healthcare Expenses", required: false },
];

export default function DeductAI() {
  const [stage, setStage] = useState("welcome");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [userInput, setUserInput] = useState("");
  const [profile, setProfile] = useState({
    name: "", filingStatus: "Married Filing Jointly",
    state: "", taxYear: "2024", spouseName: ""
  });
  const [docs, setDocs] = useState({});
  const [income, setIncome] = useState({
    w2Wages: "", spouseW2: "", tradingGains: "", rentalIncome: "",
    selfEmployment: "", dividends: "", interest: "", other: ""
  });
  const [deductions, setDeductions] = useState({
    mortgageInterest: "", propertyTax: "", stateIncomeTax: "",
    charity: "", medical: "", businessExpenses: "",
    costSegregation: "", rentalDepreciation: "", other: ""
  });
  const [form1040, setForm1040] = useState(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const stageIndex = STAGES.findIndex(s => s.id === stage);

  const callClaude = async (systemPrompt, userPrompt) => {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });
    const data = await response.json();
    return data.content?.[0]?.text || "";
  };

  const addMessage = (role, text) => {
    setMessages(prev => [...prev, { role, text, ts: Date.now() }]);
  };

  const handleAnalyze = async () => {
    setLoading(true);
    addMessage("agent", "Analyzing your complete tax picture…");
    try {
      const checkedDocs = Object.entries(docs).filter(([, v]) => v).map(([k]) => k).join(", ");
      const result = await callClaude(
        `You are DeductAI — a knowledgeable, friendly AI tax preparation assistant (NOT a licensed CPA).
You help users understand their tax situation, identify potential deductions, and prepare for filing.
Always note you are not a licensed CPA and recommend professional review for complex situations.
Be specific, numerical where possible, and structured. Use clear sections with clean formatting.`,
        `Analyze this taxpayer's full situation for tax year ${profile.taxYear}:

PROFILE:
- Name: ${profile.name || "Taxpayer"}
- Filing Status: ${profile.filingStatus}
- State: ${profile.state || "Not specified"}
- Spouse: ${profile.spouseName || "N/A"}

DOCUMENTS AVAILABLE: ${checkedDocs || "None checked"}

INCOME:
- W-2 Wages (Taxpayer): $${income.w2Wages || 0}
- W-2 Wages (Spouse): $${income.spouseW2 || 0}
- Trading/Capital Gains: $${income.tradingGains || 0}
- Rental Income: $${income.rentalIncome || 0}
- Self-Employment: $${income.selfEmployment || 0}
- Dividends: $${income.dividends || 0}
- Interest: $${income.interest || 0}
- Other: $${income.other || 0}

DEDUCTIONS:
- Mortgage Interest: $${deductions.mortgageInterest || 0}
- Property Tax: $${deductions.propertyTax || 0}
- State Income Tax: $${deductions.stateIncomeTax || 0}
- Charitable Donations: $${deductions.charity || 0}
- Medical Expenses: $${deductions.medical || 0}
- Business Expenses: $${deductions.businessExpenses || 0}
- Cost Segregation/Bonus Depreciation: $${deductions.costSegregation || 0}
- Rental Depreciation: $${deductions.rentalDepreciation || 0}
- Other Deductions: $${deductions.other || 0}

Please provide:
1. Total Gross Income estimate
2. Standard vs Itemized Deduction recommendation with numbers
3. Estimated Taxable Income
4. Estimated Federal Tax Liability (use 2024 brackets)
5. Key Tax Strategies & Opportunities
6. Missing Documents or Red Flags
7. State Tax Note if applicable
8. Next Steps before filing

Note any limitations as a non-CPA tool.`
      );
      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = { ...updated[updated.length - 1], text: result };
        return updated;
      });
    } catch (e) {
      addMessage("agent", "Unable to complete analysis. Please check your connection and try again.");
    }
    setLoading(false);
  };

  const handleGenerate1040 = async () => {
    setLoading(true);
    addMessage("agent", "Preparing your Form 1040 summary…");
    try {
      const totalIncome = Object.values(income).reduce((s, v) => s + (parseFloat(v) || 0), 0);
      const totalDeductions = Object.values(deductions).reduce((s, v) => s + (parseFloat(v) || 0), 0);
      const standardDed = profile.filingStatus === "Married Filing Jointly" ? 29200 : 14600;
      const useItemized = totalDeductions > standardDed;
      const deductionAmt = useItemized ? totalDeductions : standardDed;
      const taxableIncome = Math.max(0, totalIncome - deductionAmt);

      const result = await callClaude(
        `You are a tax form preparation assistant. Generate a realistic, structured Form 1040 summary.
Format your response as a clean, readable tax form with clear line numbers matching actual IRS Form 1040.
This is educational — always recommend professional review before actual filing.`,
        `Generate a Form 1040 summary for tax year ${profile.taxYear}:

Taxpayer: ${profile.name || "Taxpayer"} ${profile.spouseName ? `& ${profile.spouseName}` : ""}
Filing Status: ${profile.filingStatus}
State: ${profile.state || "N/A"}

KEY FIGURES:
- Total Income: $${totalIncome.toLocaleString()}
- Deduction Method: ${useItemized ? "Itemized" : "Standard"}
- Deduction Amount: $${deductionAmt.toLocaleString()}
- Estimated Taxable Income: $${taxableIncome.toLocaleString()}

INCOME BREAKDOWN:
- Wages (Line 1): $${(parseFloat(income.w2Wages) || 0) + (parseFloat(income.spouseW2) || 0)}
- Capital Gains (Sch D, Line 7): $${income.tradingGains || 0}
- Rental (Sch E, Line 5): $${income.rentalIncome || 0}
- Business Income (Sch C): $${income.selfEmployment || 0}
- Dividends (Line 3b): $${income.dividends || 0}
- Interest (Line 2b): $${income.interest || 0}
- Other: $${income.other || 0}

Generate a complete Form 1040 line-by-line summary including:
- All income lines (1–8)
- Adjustments to income (Schedule 1)
- Standard/Itemized deduction
- QBI deduction if applicable
- Taxable income
- Tax calculation using 2024 brackets
- Credits that may apply
- SE tax if applicable
- Total tax owed or refund estimate
- Filing deadline reminder

End with a clear REFUND / AMOUNT DUE estimate.`
      );
      setForm1040(result);
      addMessage("agent", "Your Form 1040 summary is ready. Review the preview below.");
      setStage("form1040");
    } catch (e) {
      addMessage("agent", "Unable to generate the form. Please try again.");
    }
    setLoading(false);
  };

  const handleChat = async () => {
    if (!userInput.trim() || loading) return;
    const q = userInput.trim();
    setUserInput("");
    addMessage("user", q);
    setLoading(true);
    try {
      const ctx = `Taxpayer: ${profile.name}, Filing: ${profile.filingStatus}, Year: ${profile.taxYear}, State: ${profile.state}. Income: W2=$${income.w2Wages}, Trading=$${income.tradingGains}, Rental=$${income.rentalIncome}`;
      const result = await callClaude(
        `You are DeductAI, a friendly AI tax assistant (not a licensed CPA).
You have context about this specific taxpayer. Answer helpfully and specifically.
Always recommend professional review for major decisions. Be concise but thorough.
Context: ${ctx}`, q
      );
      addMessage("agent", result);
    } catch (e) {
      addMessage("agent", "Sorry, something went wrong. Please try again.");
    }
    setLoading(false);
  };

  const totalIncome = Object.values(income).reduce((s, v) => s + (parseFloat(v) || 0), 0);
  const totalDed = Object.values(deductions).reduce((s, v) => s + (parseFloat(v) || 0), 0);
  const stdDed = profile.filingStatus === "Married Filing Jointly" ? 29200 : 14600;
  const useItemized = totalDed > stdDed;
  const finalDed = useItemized ? totalDed : stdDed;
  const taxable = Math.max(0, totalIncome - finalDed);

  return (
    <div style={{ fontFamily: "-apple-system, 'SF Pro Display', 'Helvetica Neue', sans-serif", background: "#f5f5f7", minHeight: "100vh", color: "#1d1d1f" }}>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #d2d2d7; border-radius: 10px; }

        .tb-input {
          width: 100%;
          background: #ffffff;
          border: 1px solid #d2d2d7;
          border-radius: 10px;
          padding: 11px 14px;
          color: #1d1d1f;
          font-size: 15px;
          font-family: inherit;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
          margin-bottom: 14px;
        }
        .tb-input:focus {
          border-color: #0071e3;
          box-shadow: 0 0 0 3px rgba(0,113,227,0.15);
        }
        .tb-select {
          width: 100%;
          background: #ffffff;
          border: 1px solid #d2d2d7;
          border-radius: 10px;
          padding: 11px 14px;
          color: #1d1d1f;
          font-size: 15px;
          font-family: inherit;
          outline: none;
          appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%2386868b' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 14px center;
          padding-right: 36px;
          cursor: pointer;
          margin-bottom: 14px;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .tb-select:focus {
          border-color: #0071e3;
          box-shadow: 0 0 0 3px rgba(0,113,227,0.15);
        }

        .tb-btn-primary {
          display: inline-flex; align-items: center; justify-content: center; gap: 6px;
          background: #0071e3;
          color: white;
          border: none;
          border-radius: 980px;
          padding: 12px 22px;
          font-size: 15px;
          font-family: inherit;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.2s, transform 0.1s;
          white-space: nowrap;
        }
        .tb-btn-primary:hover { background: #0077ed; }
        .tb-btn-primary:active { transform: scale(0.98); background: #006bda; }
        .tb-btn-primary:disabled { background: #b0c8ef; cursor: not-allowed; }

        .tb-btn-secondary {
          display: inline-flex; align-items: center; justify-content: center; gap: 6px;
          background: transparent;
          color: #0071e3;
          border: 1px solid #d2d2d7;
          border-radius: 980px;
          padding: 10px 20px;
          font-size: 14px;
          font-family: inherit;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
        }
        .tb-btn-secondary:hover { background: #f0f0f5; border-color: #b0b0b8; }

        .tb-btn-green {
          display: inline-flex; align-items: center; justify-content: center; gap: 6px;
          background: #34c759;
          color: white;
          border: none;
          border-radius: 980px;
          padding: 12px 22px;
          font-size: 15px;
          font-family: inherit;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.2s, transform 0.1s;
        }
        .tb-btn-green:hover { background: #30b351; }
        .tb-btn-green:disabled { background: #a8e4b8; cursor: not-allowed; }

        .stage-pill {
          display: flex; align-items: center; gap: 7px;
          padding: 6px 14px;
          border-radius: 980px;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
          white-space: nowrap;
          border: 1px solid transparent;
        }
        .stage-pill.active {
          background: white;
          border-color: #d2d2d7;
          color: #1d1d1f;
          box-shadow: 0 1px 4px rgba(0,0,0,0.08);
        }
        .stage-pill.done {
          color: #0071e3;
        }
        .stage-pill.idle {
          color: #86868b;
        }
        .stage-pill:hover { color: #1d1d1f; }

        .doc-row {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 0;
          border-bottom: 1px solid #f0f0f5;
          cursor: pointer;
          transition: opacity 0.15s;
        }
        .doc-row:last-child { border-bottom: none; }
        .doc-row:hover { opacity: 0.8; }

        .custom-checkbox {
          width: 20px; height: 20px; min-width: 20px;
          border-radius: 6px;
          border: 1.5px solid #d2d2d7;
          background: white;
          display: flex; align-items: center; justify-content: center;
          transition: all 0.15s;
        }
        .custom-checkbox.checked {
          background: #0071e3;
          border-color: #0071e3;
        }

        .chat-msg-agent {
          background: white;
          border: 1px solid #e5e5ea;
          border-radius: 18px 18px 18px 4px;
          padding: 14px 18px;
          font-size: 14px;
          line-height: 1.75;
          color: #1d1d1f;
          white-space: pre-wrap;
          word-break: break-word;
          box-shadow: 0 1px 3px rgba(0,0,0,0.06);
          max-width: 88%;
          align-self: flex-start;
        }
        .chat-msg-user {
          background: #0071e3;
          border-radius: 18px 18px 4px 18px;
          padding: 12px 16px;
          font-size: 14px;
          line-height: 1.6;
          color: white;
          max-width: 72%;
          align-self: flex-end;
          word-break: break-word;
        }

        .stat-card {
          background: white;
          border-radius: 14px;
          padding: 16px;
          border: 1px solid #e5e5ea;
        }

        @keyframes shimmer {
          0% { opacity: 0.4; }
          50% { opacity: 1; }
          100% { opacity: 0.4; }
        }
        .loading-dot {
          width: 7px; height: 7px;
          background: #86868b;
          border-radius: 50%;
          animation: shimmer 1.4s ease-in-out infinite;
        }
        .loading-dot:nth-child(2) { animation-delay: 0.2s; }
        .loading-dot:nth-child(3) { animation-delay: 0.4s; }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .fade-up { animation: fadeUp 0.5s ease forwards; }
        .fade-up-2 { animation: fadeUp 0.5s 0.1s ease both; }
        .fade-up-3 { animation: fadeUp 0.5s 0.2s ease both; }
        .fade-up-4 { animation: fadeUp 0.5s 0.3s ease both; }

        .feature-tile {
          background: white;
          border-radius: 18px;
          padding: 22px;
          border: 1px solid #e5e5ea;
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .feature-tile:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(0,0,0,0.08);
        }
      `}</style>

      {/* ── NAV ── */}
      <nav style={{
        position: "sticky", top: 0, zIndex: 100,
        background: "rgba(245,245,247,0.85)",
        backdropFilter: "saturate(180%) blur(20px)",
        WebkitBackdropFilter: "saturate(180%) blur(20px)",
        borderBottom: "1px solid rgba(0,0,0,0.08)",
        padding: "0 28px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        height: "52px",
      }}>
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: "9px" }}>
          <div style={{
            width: "28px", height: "28px",
            background: "linear-gradient(145deg, #0071e3 0%, #34aadc 100%)",
            borderRadius: "7px",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "14px", boxShadow: "0 2px 8px rgba(0,113,227,0.3)"
          }}>🧾</div>
          <span style={{ fontSize: "15px", fontWeight: "600", letterSpacing: "-0.3px", color: "#1d1d1f" }}>DeductAI</span>
          <span style={{ fontSize: "12px", color: "#86868b", marginLeft: "2px" }}>by AIwithSAI</span>
        </div>

        {/* Stage pills */}
        <div style={{ display: "flex", gap: "2px", overflowX: "auto" }}>
          {STAGES.filter(s => s.id !== "welcome").map((s, i) => {
            const realIdx = i + 1;
            const isDone = realIdx < stageIndex;
            const isActive = s.id === stage;
            return (
              <div key={s.id}
                className={`stage-pill ${isActive ? "active" : isDone ? "done" : "idle"}`}
                onClick={() => isDone && setStage(s.id)}>
                {isDone ? (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M2 6l3 3 5-5" stroke="#0071e3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                ) : (
                  <span style={{ fontSize: "11px", color: isActive ? "#0071e3" : "inherit" }}>{s.icon}</span>
                )}
                {s.label}
              </div>
            );
          })}
        </div>

        {/* Year badge */}
        <div style={{
          background: "#f0f0f5", borderRadius: "980px",
          padding: "4px 12px", fontSize: "12px", color: "#86868b", fontWeight: "500"
        }}>
          {profile.taxYear}
        </div>
      </nav>

      {/* ── WELCOME ── */}
      {stage === "welcome" && (
        <div style={{ maxWidth: "860px", margin: "0 auto", padding: "80px 28px 60px" }}>
          <div className="fade-up" style={{ textAlign: "center", marginBottom: "64px" }}>
            <div style={{
              width: "72px", height: "72px",
              background: "linear-gradient(145deg, #0071e3, #34aadc)",
              borderRadius: "20px",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "32px", margin: "0 auto 24px",
              boxShadow: "0 8px 32px rgba(0,113,227,0.25)"
            }}>🧾</div>
            <h1 style={{ fontSize: "48px", fontWeight: "700", letterSpacing: "-1.5px", color: "#1d1d1f", marginBottom: "16px", lineHeight: 1.1 }}>
              Meet DeductAI.<br />Your AI Tax Agent.
            </h1>
            <p style={{ fontSize: "19px", color: "#6e6e73", lineHeight: 1.6, maxWidth: "480px", margin: "0 auto 36px" }}>
              DeductAI organizes your documents, analyzes your income, finds every deduction, and generates a ready-to-review Form 1040 — in minutes.
            </p>
            <button className="tb-btn-primary" style={{ fontSize: "17px", padding: "14px 28px" }}
              onClick={() => {
                setStage("profile");
                addMessage("agent", `Welcome${profile.name ? ", " + profile.name : ""}! I'm DeductAI — your AI-powered tax preparation assistant.\n\nLet's start with your basic profile on the left. I'll walk you through each step: documents, income, deductions, and finally your Form 1040 summary.\n\n⚠️ A quick note: I'm not a licensed CPA. I'm here to help you organize and understand your taxes — always have a professional review before filing.`);
              }}>
              Get started →
            </button>
          </div>

          <div className="fade-up-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginBottom: "20px" }}>
            {[
              { icon: "📁", title: "Smart Document Checklist", body: "Check off your W-2s, 1099s, K-1s, mortgage forms, and more in one organized view." },
              { icon: "💼", title: "Multi-Source Income Analysis", body: "Wages, capital gains, rental income, self-employment — every dollar accounted for." },
              { icon: "✂️", title: "Deduction Optimizer", body: "Automatically compares standard vs itemized. Flags cost segregation, REPS, and more." },
              { icon: "📋", title: "Form 1040 Generator", body: "A complete line-by-line tax summary — ready to review with your CPA or file yourself." },
            ].map(f => (
              <div key={f.title} className="feature-tile">
                <div style={{ fontSize: "26px", marginBottom: "10px" }}>{f.icon}</div>
                <div style={{ fontSize: "15px", fontWeight: "600", color: "#1d1d1f", marginBottom: "6px" }}>{f.title}</div>
                <div style={{ fontSize: "14px", color: "#6e6e73", lineHeight: 1.5 }}>{f.body}</div>
              </div>
            ))}
          </div>

          <div className="fade-up-3" style={{
            background: "#fff8ec", border: "1px solid #fde8b0", borderRadius: "14px",
            padding: "14px 18px", fontSize: "13px", color: "#7c5c00", lineHeight: 1.5
          }}>
            <strong>⚠️ Disclaimer:</strong> DeductAI is an AI assistant for educational and preparatory purposes. It is not a licensed CPA or legal tax advisor. Please consult a qualified tax professional before filing your return with the IRS.
          </div>
        </div>
      )}

      {/* ── MAIN LAYOUT (all non-welcome stages) ── */}
      {stage !== "welcome" && (
        <div style={{ display: "flex", height: "calc(100vh - 52px)", overflow: "hidden" }}>

          {/* LEFT SIDEBAR */}
          <div style={{
            width: "340px", minWidth: "340px",
            background: "white",
            borderRight: "1px solid #e5e5ea",
            overflowY: "auto",
            padding: "24px 20px",
          }}>

            {/* PROFILE */}
            {stage === "profile" && (
              <div className="fade-up">
                <p style={{ fontSize: "11px", fontWeight: "600", letterSpacing: "0.8px", color: "#86868b", textTransform: "uppercase", marginBottom: "18px" }}>01 — Your Profile</p>
                <div style={{ marginBottom: "6px" }}>
                  <label style={{ fontSize: "13px", fontWeight: "500", color: "#1d1d1f", display: "block", marginBottom: "6px" }}>Full Name</label>
                  <input className="tb-input" placeholder="John Appleseed" value={profile.name}
                    onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} />
                </div>
                <div>
                  <label style={{ fontSize: "13px", fontWeight: "500", color: "#1d1d1f", display: "block", marginBottom: "6px" }}>Filing Status</label>
                  <select className="tb-select" value={profile.filingStatus}
                    onChange={e => setProfile(p => ({ ...p, filingStatus: e.target.value }))}>
                    {FILING_STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: "13px", fontWeight: "500", color: "#1d1d1f", display: "block", marginBottom: "6px" }}>Spouse Name <span style={{ color: "#86868b", fontWeight: 400 }}>(if MFJ)</span></label>
                  <input className="tb-input" placeholder="Jane Appleseed" value={profile.spouseName}
                    onChange={e => setProfile(p => ({ ...p, spouseName: e.target.value }))} />
                </div>
                <div>
                  <label style={{ fontSize: "13px", fontWeight: "500", color: "#1d1d1f", display: "block", marginBottom: "6px" }}>State</label>
                  <input className="tb-input" placeholder="TX, CA, NY..." value={profile.state}
                    onChange={e => setProfile(p => ({ ...p, state: e.target.value }))} />
                </div>
                <div>
                  <label style={{ fontSize: "13px", fontWeight: "500", color: "#1d1d1f", display: "block", marginBottom: "6px" }}>Tax Year</label>
                  <select className="tb-select" value={profile.taxYear}
                    onChange={e => setProfile(p => ({ ...p, taxYear: e.target.value }))}>
                    {["2024", "2023", "2022"].map(y => <option key={y}>{y}</option>)}
                  </select>
                </div>
                <button className="tb-btn-primary" style={{ width: "100%", marginTop: "4px" }}
                  onClick={() => setStage("documents")}>Continue →</button>
              </div>
            )}

            {/* DOCUMENTS */}
            {stage === "documents" && (
              <div className="fade-up">
                <p style={{ fontSize: "11px", fontWeight: "600", letterSpacing: "0.8px", color: "#86868b", textTransform: "uppercase", marginBottom: "6px" }}>02 — Documents</p>
                <p style={{ fontSize: "13px", color: "#6e6e73", marginBottom: "18px" }}>Check all forms you have available.</p>
                {DOC_CHECKLIST.map(doc => (
                  <label key={doc.id} className="doc-row"
                    onClick={() => setDocs(d => ({ ...d, [doc.id]: !d[doc.id] }))}>
                    <div className={`custom-checkbox ${docs[doc.id] ? "checked" : ""}`}>
                      {docs[doc.id] && (
                        <svg width="11" height="9" viewBox="0 0 11 9" fill="none">
                          <path d="M1 4l3.5 3.5L10 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <div>
                      <div style={{ fontSize: "14px", fontWeight: "500", color: "#1d1d1f" }}>{doc.label}</div>
                      <div style={{ fontSize: "12px", color: "#86868b" }}>{doc.desc}</div>
                    </div>
                    {doc.required && <div style={{ marginLeft: "auto", fontSize: "10px", background: "#fff2f2", color: "#c00", borderRadius: "4px", padding: "2px 6px", fontWeight: "600" }}>REQ</div>}
                  </label>
                ))}
                <div style={{ display: "flex", gap: "8px", marginTop: "20px" }}>
                  <button className="tb-btn-secondary" onClick={() => setStage("profile")}>← Back</button>
                  <button className="tb-btn-primary" style={{ flex: 1 }} onClick={() => setStage("income")}>Continue →</button>
                </div>
              </div>
            )}

            {/* INCOME */}
            {stage === "income" && (
              <div className="fade-up">
                <p style={{ fontSize: "11px", fontWeight: "600", letterSpacing: "0.8px", color: "#86868b", textTransform: "uppercase", marginBottom: "18px" }}>03 — Income</p>
                {[
                  ["w2Wages", "W-2 Wages (You)"],
                  ["spouseW2", "W-2 Wages (Spouse)"],
                  ["tradingGains", "Capital Gains / Trading"],
                  ["rentalIncome", "Rental Income (Gross)"],
                  ["selfEmployment", "Self-Employment / 1099"],
                  ["dividends", "Dividends"],
                  ["interest", "Interest Income"],
                  ["other", "Other Income"],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label style={{ fontSize: "13px", fontWeight: "500", color: "#1d1d1f", display: "block", marginBottom: "6px" }}>{label}</label>
                    <input className="tb-input" type="number" placeholder="0" value={income[key]}
                      onChange={e => setIncome(i => ({ ...i, [key]: e.target.value }))} />
                  </div>
                ))}
                <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                  <button className="tb-btn-secondary" onClick={() => setStage("documents")}>← Back</button>
                  <button className="tb-btn-primary" style={{ flex: 1 }} onClick={() => setStage("deductions")}>Continue →</button>
                </div>
              </div>
            )}

            {/* DEDUCTIONS */}
            {stage === "deductions" && (
              <div className="fade-up">
                <p style={{ fontSize: "11px", fontWeight: "600", letterSpacing: "0.8px", color: "#86868b", textTransform: "uppercase", marginBottom: "18px" }}>04 — Deductions</p>
                {[
                  ["mortgageInterest", "Mortgage Interest (Form 1098)"],
                  ["propertyTax", "Property Taxes"],
                  ["stateIncomeTax", "State Income Tax Paid"],
                  ["charity", "Charitable Donations"],
                  ["medical", "Medical Expenses"],
                  ["businessExpenses", "Business Expenses (Sch C)"],
                  ["costSegregation", "Cost Segregation / Bonus Depreciation"],
                  ["rentalDepreciation", "Rental Depreciation (Sch E)"],
                  ["other", "Other Deductions"],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label style={{ fontSize: "13px", fontWeight: "500", color: "#1d1d1f", display: "block", marginBottom: "6px" }}>{label}</label>
                    <input className="tb-input" type="number" placeholder="0" value={deductions[key]}
                      onChange={e => setDeductions(d => ({ ...d, [key]: e.target.value }))} />
                  </div>
                ))}
                <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                  <button className="tb-btn-secondary" onClick={() => setStage("income")}>← Back</button>
                  <button className="tb-btn-primary" style={{ flex: 1 }}
                    onClick={() => { setStage("review"); handleAnalyze(); }}>
                    Analyze My Taxes →
                  </button>
                </div>
              </div>
            )}

            {/* REVIEW / FORM 1040 SIDEBAR */}
            {(stage === "review" || stage === "form1040") && (
              <div className="fade-up">
                <p style={{ fontSize: "11px", fontWeight: "600", letterSpacing: "0.8px", color: "#86868b", textTransform: "uppercase", marginBottom: "18px" }}>Summary</p>

                {/* Stats */}
                <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "20px" }}>
                  <div className="stat-card">
                    <div style={{ fontSize: "11px", color: "#86868b", fontWeight: "500", marginBottom: "4px" }}>TOTAL INCOME</div>
                    <div style={{ fontSize: "22px", fontWeight: "700", color: "#1d1d1f", letterSpacing: "-0.5px" }}>
                      ${totalIncome.toLocaleString()}
                    </div>
                  </div>
                  <div className="stat-card">
                    <div style={{ fontSize: "11px", color: "#86868b", fontWeight: "500", marginBottom: "4px" }}>
                      {useItemized ? "ITEMIZED" : "STANDARD"} DEDUCTION
                    </div>
                    <div style={{ fontSize: "22px", fontWeight: "700", color: "#ff9f0a", letterSpacing: "-0.5px" }}>
                      −${finalDed.toLocaleString()}
                    </div>
                    {useItemized && (
                      <div style={{ fontSize: "11px", color: "#34c759", marginTop: "4px" }}>
                        Saves ${(totalDed - stdDed).toLocaleString()} vs standard
                      </div>
                    )}
                  </div>
                  <div className="stat-card">
                    <div style={{ fontSize: "11px", color: "#86868b", fontWeight: "500", marginBottom: "4px" }}>EST. TAXABLE INCOME</div>
                    <div style={{ fontSize: "22px", fontWeight: "700", color: "#0071e3", letterSpacing: "-0.5px" }}>
                      ${taxable.toLocaleString()}
                    </div>
                  </div>
                </div>

                <button className="tb-btn-green" style={{ width: "100%", marginBottom: "10px" }}
                  onClick={handleGenerate1040} disabled={loading}>
                  Generate Form 1040 →
                </button>
                <button className="tb-btn-secondary" style={{ width: "100%" }}
                  onClick={() => setStage("deductions")}>
                  ← Edit Deductions
                </button>

                <div style={{ marginTop: "18px", background: "#fff8ec", border: "1px solid #fde8b0", borderRadius: "12px", padding: "12px 14px", fontSize: "12px", color: "#7c5c00", lineHeight: 1.5 }}>
                  ⚠️ Not a licensed CPA. Review with a tax professional before filing.
                </div>
              </div>
            )}
          </div>

          {/* RIGHT PANEL */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#f5f5f7", overflow: "hidden" }}>

            {/* FORM 1040 VIEW */}
            {stage === "form1040" && form1040 ? (
              <>
                <div style={{ flex: 1, overflowY: "auto", padding: "28px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
                    <div>
                      <h2 style={{ fontSize: "22px", fontWeight: "700", letterSpacing: "-0.5px", color: "#1d1d1f" }}>Form 1040 — {profile.taxYear}</h2>
                      <p style={{ fontSize: "14px", color: "#86868b" }}>AI-generated summary · Review before filing</p>
                    </div>
                    <button className="tb-btn-secondary"
                      onClick={() => {
                        const el = document.createElement("a");
                        el.href = "data:text/plain;charset=utf-8," + encodeURIComponent(form1040);
                        el.download = `DeductAI_1040_${profile.taxYear}.txt`;
                        el.click();
                      }}>
                      ↓ Download
                    </button>
                  </div>
                  <div style={{
                    background: "white",
                    border: "1px solid #e5e5ea",
                    borderRadius: "16px",
                    padding: "28px 32px",
                    fontFamily: "'SF Mono', 'Menlo', 'Monaco', monospace",
                    fontSize: "13px",
                    lineHeight: "1.9",
                    color: "#1d1d1f",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    boxShadow: "0 2px 12px rgba(0,0,0,0.06)"
                  }}>{form1040}</div>
                  <div style={{ marginTop: "14px", background: "#fff8ec", border: "1px solid #fde8b0", borderRadius: "12px", padding: "12px 16px", fontSize: "13px", color: "#7c5c00", lineHeight: 1.5 }}>
                    ⚠️ This is an AI-generated educational summary — not a filed tax return. Please review with a licensed CPA before submitting to the IRS.
                  </div>
                </div>
                {/* Chat at bottom of 1040 view */}
                <div style={{ borderTop: "1px solid #e5e5ea", padding: "14px 20px", background: "white", display: "flex", gap: "10px" }}>
                  <input className="tb-input" style={{ margin: 0, flex: 1 }}
                    placeholder="Ask DeductAI anything about your return…"
                    value={userInput} onChange={e => setUserInput(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleChat()} />
                  <button className="tb-btn-primary" onClick={handleChat} disabled={loading}>Send</button>
                </div>
              </>
            ) : (
              /* CHAT VIEW */
              <>
                {/* Chat header */}
                <div style={{ padding: "18px 24px 14px", borderBottom: "1px solid #e5e5ea", background: "white" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{ width: "32px", height: "32px", background: "linear-gradient(145deg, #0071e3, #34aadc)", borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "15px" }}>🤖</div>
                    <div>
                      <div style={{ fontSize: "14px", fontWeight: "600", color: "#1d1d1f" }}>DeductAI</div>
                      <div style={{ fontSize: "12px", color: "#34c759", display: "flex", alignItems: "center", gap: "4px" }}>
                        <span style={{ width: "6px", height: "6px", background: "#34c759", borderRadius: "50%", display: "inline-block" }}></span>
                        Online
                      </div>
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px", display: "flex", flexDirection: "column", gap: "14px" }}>
                  {messages.length === 0 && (
                    <div style={{ textAlign: "center", color: "#86868b", fontSize: "14px", marginTop: "60px" }}>
                      <div style={{ fontSize: "36px", marginBottom: "12px" }}>💬</div>
                      Complete the form on the left to begin.<br />DeductAI will guide you through every step.
                    </div>
                  )}
                  {messages.map((m, i) => (
                    <div key={i} style={{ display: "flex", flexDirection: "column" }}>
                      {m.role === "agent" && (
                        <span style={{ fontSize: "11px", color: "#86868b", fontWeight: "500", marginBottom: "5px", marginLeft: "2px" }}>DeductAI</span>
                      )}
                      <div className={m.role === "agent" ? "chat-msg-agent" : "chat-msg-user"}>
                        {m.text}
                      </div>
                    </div>
                  ))}
                  {loading && (
                    <div style={{ display: "flex", flexDirection: "column" }}>
                      <span style={{ fontSize: "11px", color: "#86868b", fontWeight: "500", marginBottom: "5px", marginLeft: "2px" }}>DeductAI</span>
                      <div className="chat-msg-agent" style={{ padding: "16px 20px" }}>
                        <div style={{ display: "flex", gap: "5px", alignItems: "center" }}>
                          <div className="loading-dot"></div>
                          <div className="loading-dot"></div>
                          <div className="loading-dot"></div>
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Chat input */}
                <div style={{ borderTop: "1px solid #e5e5ea", padding: "14px 20px", background: "white", display: "flex", gap: "10px", alignItems: "center" }}>
                  <input className="tb-input" style={{ margin: 0, flex: 1 }}
                    placeholder="Ask DeductAI: 'What is REPS?' · 'Can I deduct my home office?'"
                    value={userInput} onChange={e => setUserInput(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && !loading && handleChat()} />
                  <button className="tb-btn-primary" onClick={handleChat} disabled={loading || !userInput.trim()}>
                    Send
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
