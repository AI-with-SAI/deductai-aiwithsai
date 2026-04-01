# 🧾 DeductAI — AI Tax Preparation Agent

> Built by [AIwithSAI](https://aiwithsai.substack.com) · Powered by Claude (Anthropic)
> 
> *"It's April 13th. I Just Started My Taxes. So I Built an AI to Do Them."*

DeductAI is an AI-powered tax preparation agent that walks you through your entire return — organizing documents, analyzing income, optimizing deductions, and generating a complete Form 1040 summary. Beautiful Apple-inspired design. Zero accountant guilt trips. About five cents in API costs.

---

## ✨ Features

- **7-Stage Guided Workflow** — Welcome → Profile → Documents → Income → Deductions → Analysis → Form 1040
- **Smart Document Checklist** — W-2s, 1099s, K-1, Schedule E, mortgage forms, and more
- **Multi-Source Income Analysis** — wages, capital gains, rental income, self-employment, dividends
- **Deduction Optimizer** — automatically compares standard vs. itemized; flags cost segregation, REPS, bonus depreciation
- **AI Tax Analysis** — full Claude-powered analysis with specific dollar figures and actionable recommendations
- **Form 1040 Generator** — complete line-by-line tax summary, downloadable as .txt
- **Persistent Chat** — ask DeductAI follow-up questions with your full tax context pre-loaded
- **Apple-inspired Design** — clean white UI with frosted glass nav, pill buttons, and iMessage-style chat

---

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ ([download here](https://nodejs.org))
- An Anthropic API key ([get one free at console.anthropic.com](https://console.anthropic.com))

### Setup

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/deductai-aiwithsai.git
cd deductai-aiwithsai

# 2. Install dependencies
npm install

# 3. Start the app
npm start

# 4. Open http://localhost:3000
```

The app calls the Anthropic API directly from the browser. No backend required. No environment variables. It just works.

---

## 💰 Cost

Running a complete DeductAI session — full analysis + Form 1040 generation + follow-up questions — costs approximately **$0.03–$0.08** in Anthropic API credits.

| Service | Cost |
|---|---|
| TurboTax Premier | $89 |
| H&R Block Deluxe | $55 |
| Average CPA (W-2 + rental) | $800–$1,500 |
| **DeductAI** | **~$0.05** |

---

## 🏗️ Architecture

Single-file React application. No backend. No database. Everything runs in the browser.

```
deductai-aiwithsai/
  src/
    App.jsx          ← Complete DeductAI application (single file)
    index.js         ← React entry point
  public/
    index.html       ← HTML shell
  package.json       ← Dependencies (just React)
  README.md          ← You're reading it
  .gitignore         ← Clean repo, no node_modules
```

**Tech stack:**
- React 18 (hooks, state management)
- Anthropic Claude API (`claude-sonnet-4-20250514`)
- Apple design system (SF Pro, #f5f5f7, #0071e3, frosted glass)
- No additional UI libraries required

---

## 🔧 Customization

### Add new income types
In `App.jsx`, find the `income` state object and add a new field:
```javascript
const [income, setIncome] = useState({
  // ... existing fields
  cryptoGains: "",  // ← add this
});
```
Then add a corresponding input in the income stage render section.

### Add new deduction categories
Same pattern — add to `deductions` state and render:
```javascript
const [deductions, setDeductions] = useState({
  // ... existing fields
  educationExpenses: "",  // ← add this
});
```

### Change the AI model
Find the `callClaude` function and update the model string:
```javascript
model: "claude-opus-4-20250514",  // More powerful, slightly higher cost
```

### Modify the tax analysis prompt
Find `handleAnalyze()` and edit the system/user prompt strings to focus on specific areas — AMT, NIIT, state-specific rules, QBI optimization, whatever your situation calls for.

---

## 🗺️ Roadmap

- [ ] PDF document upload — drag your W-2 and 1099s, DeductAI extracts the numbers
- [ ] Prior year return comparison — upload last year's return, see exactly what changed
- [ ] State tax calculation — currently estimates federal only; all 50 states coming
- [ ] Downloadable Schedule C, Schedule E, Form 8829 PDFs
- [ ] Multi-year tax planning — project next year's income, get strategies now

Vote for features by replying to the [AIwithSAI Substack post](https://aiwithsai.substack.com).

---

## ⚠️ Disclaimer

DeductAI is an AI-powered educational and preparatory tool. It is **not** a licensed CPA, enrolled agent, or tax attorney. The Form 1040 summary it generates is **not** a filed tax return and should not be submitted to the IRS without review by a qualified tax professional.

For straightforward returns — W-2, maybe some interest income — DeductAI's output is likely close enough to file with confidence. For complex situations (self-employment, rental property, partnerships, significant capital gains), use DeductAI to get organized and bring that brief to a CPA. They will be impressed. You will save money.

---

## 📬 From the Author

Built by **Sai** — AVP of P&C Innovation at USAA, AI practitioner, and writer of the [AIwithSAI Substack](https://aiwithsai.substack.com).

It's April 13th. Start your taxes. You've got this.

---

## 📄 License

MIT — use it, fork it, build on it. Just don't mail the output directly to the IRS without having a human check it first. 🙏
