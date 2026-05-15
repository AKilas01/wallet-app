import { useState, useEffect, useRef } from "react";

const CATEGORIES = [
  { id: "food", label: "Food & Drink", emoji: "🍔", color: "#FF6B35" },
  { id: "transport", label: "Transport", emoji: "🚇", color: "#4ECDC4" },
  { id: "shopping", label: "Shopping", emoji: "🛍️", color: "#A855F7" },
  { id: "health", label: "Health", emoji: "💊", color: "#EC4899" },
  { id: "entertainment", label: "Entertainment", emoji: "🎬", color: "#F59E0B" },
  { id: "groceries", label: "Groceries", emoji: "🛒", color: "#22C55E" },
  { id: "bills", label: "Bills", emoji: "📄", color: "#64748B" },
  { id: "travel", label: "Travel", emoji: "✈️", color: "#3B82F6" },
  { id: "fitness", label: "Fitness", emoji: "🏋️", color: "#EF4444" },
  { id: "other", label: "Other", emoji: "💳", color: "#94A3B8" },
];

function formatCurrency(n) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n || 0);
}

function formatTime(date) {
  const d = new Date(date);
  const now = new Date();
  const diff = now - d;
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  if (diff < 172800000) return "Yesterday";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function getCat(id) {
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[9];
}

const STORAGE_KEY = "wallet_tracker_txns";

function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

function saveTransactions(txns) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(txns));
  } catch {}
}

export default function App() {
  const [transactions, setTransactions] = useState(loadTransactions);
  const [view, setView] = useState("home");
  const [showQuickLog, setShowQuickLog] = useState(false);
  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState("");
  const [selectedCat, setSelectedCat] = useState(null);
  const [merchant, setMerchant] = useState("");
  const inputRef = useRef(null);

  // Check for ?add=true in URL (used by iOS Shortcut deep link)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("add") === "true") {
      openQuickLog();
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    saveTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    if (showQuickLog && step === 3 && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [showQuickLog, step]);

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthlyTxns = transactions.filter((t) => new Date(t.date) >= startOfMonth);
  const totalSpent = monthlyTxns.reduce((s, t) => s + t.amount, 0);
  const todaySpent = transactions
    .filter((t) => new Date() - new Date(t.date) < 86400000)
    .reduce((s, t) => s + t.amount, 0);

  const byCategory = CATEGORIES.map((cat) => ({
    ...cat,
    total: monthlyTxns.filter((t) => t.category === cat.id).reduce((s, t) => s + t.amount, 0),
    count: monthlyTxns.filter((t) => t.category === cat.id).length,
  })).filter((c) => c.total > 0).sort((a, b) => b.total - a.total);

  function openQuickLog() {
    setAmount("");
    setSelectedCat(null);
    setMerchant("");
    setStep(1);
    setShowQuickLog(true);
  }

  function handleAmountKey(key) {
    if (key === "⌫") {
      setAmount((a) => a.slice(0, -1));
    } else if (key === "." && amount.includes(".")) {
      return;
    } else if (amount.split(".")[1]?.length >= 2) {
      return;
    } else if (amount.replace(".", "").length < 7) {
      setAmount((a) => a + key);
    }
  }

  function saveTransaction() {
    const num = parseFloat(amount);
    if (!num || !selectedCat) return;
    const newT = {
      id: Date.now(),
      amount: num,
      category: selectedCat,
      merchant: merchant.trim() || "Apple Pay",
      date: new Date().toISOString(),
    };
    setTransactions((prev) => [newT, ...prev]);
    setStep(4);
    setTimeout(() => setShowQuickLog(false), 1400);
  }

  const displayAmount = amount ? `$${amount}` : "$0";
  const recent = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800&display=swap');

        *, *::before, *::after {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
          -webkit-tap-highlight-color: transparent;
          font-family: 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif;
        }

        ::-webkit-scrollbar { display: none; }

        body {
          background: #000;
          color: #fff;
          overscroll-behavior: none;
        }

        .app {
          max-width: 430px;
          min-height: 100dvh;
          margin: 0 auto;
          background: #0A0A0F;
          position: relative;
          overflow-x: hidden;
        }

        .screen {
          min-height: 100dvh;
          padding-bottom: 90px;
          overflow-y: auto;
        }

        .status-bar {
          padding: env(safe-area-inset-top, 14px) 24px 0;
          padding-top: max(env(safe-area-inset-top), 14px);
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12px;
          font-weight: 600;
          color: #fff;
        }

        .card {
          background: #16161F;
          border-radius: 20px;
          padding: 20px;
          margin: 0 16px 12px;
          border: 1px solid rgba(255,255,255,0.06);
        }

        .balance-card {
          background: linear-gradient(135deg, #1a1a2e 0%, #0f0f1a 100%);
          border-radius: 28px;
          padding: 28px 24px;
          margin: 12px 16px 0;
          border: 1px solid rgba(255,255,255,0.08);
          position: relative;
          overflow: hidden;
        }

        .balance-card::before {
          content: '';
          position: absolute;
          top: -60px; right: -60px;
          width: 200px; height: 200px;
          background: radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%);
          pointer-events: none;
        }

        .add-btn {
          width: 64px; height: 64px;
          border-radius: 50%;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          border: none;
          color: white;
          font-size: 30px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 8px 24px rgba(99,102,241,0.4);
          transition: transform 0.15s, box-shadow 0.15s;
          position: relative;
        }

        .add-btn:active { transform: scale(0.93); }

        .pulse-ring {
          position: absolute; inset: -4px;
          border-radius: 50%;
          border: 2px solid rgba(99,102,241,0.3);
          animation: pulse 2s infinite;
        }

        @keyframes pulse {
          0% { transform: scale(1); opacity: 0.6; }
          100% { transform: scale(1.4); opacity: 0; }
        }

        .tab-bar {
          position: fixed;
          bottom: 0; left: 50%;
          transform: translateX(-50%);
          width: 100%;
          max-width: 430px;
          padding-bottom: env(safe-area-inset-bottom, 0px);
          background: rgba(10,10,15,0.95);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border-top: 1px solid rgba(255,255,255,0.07);
          display: flex;
          align-items: center;
          justify-content: space-around;
          padding-top: 10px;
          padding-bottom: max(env(safe-area-inset-bottom), 12px);
          z-index: 100;
        }

        .tab-btn {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          background: none;
          border: none;
          cursor: pointer;
          padding: 6px 20px;
          color: #555;
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.3px;
          transition: color 0.2s;
        }

        .tab-btn.active { color: #6366f1; }

        .tx-row {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 12px 0;
          border-bottom: 1px solid rgba(255,255,255,0.04);
        }

        .tx-row:last-child { border-bottom: none; }

        .tx-icon {
          width: 44px; height: 44px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          flex-shrink: 0;
        }

        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.7);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          z-index: 200;
          animation: fadeIn 0.2s ease;
        }

        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

        .modal-sheet {
          background: #13131C;
          border-radius: 28px 28px 0 0;
          padding: 24px 20px;
          padding-bottom: max(env(safe-area-inset-bottom, 24px), 24px);
          border: 1px solid rgba(255,255,255,0.08);
          border-bottom: none;
          animation: slideUp 0.35s cubic-bezier(0.32, 0.72, 0, 1);
          min-height: 460px;
        }

        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }

        .drag-handle {
          width: 36px; height: 4px;
          background: rgba(255,255,255,0.15);
          border-radius: 2px;
          margin: 0 auto 20px;
        }

        .amount-display {
          text-align: center;
          font-size: 56px;
          font-weight: 800;
          letter-spacing: -2px;
          color: #fff;
          min-height: 72px;
          line-height: 1;
          padding: 8px 0;
        }

        .amount-display.placeholder { color: #2a2a3a; }

        .numpad {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
          margin-top: 12px;
        }

        .num-btn {
          height: 60px;
          background: #1E1E2E;
          border: 1px solid rgba(255,255,255,0.06);
          border-radius: 16px;
          color: #fff;
          font-size: 22px;
          font-weight: 500;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.1s, transform 0.1s;
          -webkit-user-select: none;
          user-select: none;
        }

        .num-btn:active { background: #2a2a3e; transform: scale(0.95); }

        .cat-grid {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 8px;
          margin: 12px 0;
        }

        .cat-chip {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          padding: 10px 4px;
          border-radius: 16px;
          border: 1.5px solid rgba(255,255,255,0.06);
          cursor: pointer;
          background: #1A1A26;
          transition: all 0.15s;
        }

        .cat-chip.selected {
          border-color: currentColor;
          background: rgba(255,255,255,0.05);
        }

        .cat-chip:active { transform: scale(0.92); }
        .cat-chip .emoji { font-size: 22px; }
        .cat-chip .label { font-size: 9px; font-weight: 500; color: #888; text-align: center; line-height: 1.2; }

        .primary-btn {
          width: 100%;
          height: 58px;
          border-radius: 18px;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          border: none;
          color: #fff;
          font-size: 17px;
          font-weight: 600;
          cursor: pointer;
          letter-spacing: 0.2px;
          transition: opacity 0.15s, transform 0.15s;
          margin-top: 12px;
        }

        .primary-btn:active { opacity: 0.85; transform: scale(0.98); }
        .primary-btn:disabled { opacity: 0.25; pointer-events: none; }

        .merchant-input {
          width: 100%;
          background: #1E1E2E;
          border: 1.5px solid rgba(255,255,255,0.08);
          border-radius: 16px;
          color: #fff;
          font-size: 18px;
          padding: 16px 18px;
          outline: none;
          margin: 12px 0;
          transition: border-color 0.2s;
        }

        .merchant-input:focus { border-color: #6366f1; }
        .merchant-input::placeholder { color: #3a3a4a; }

        .success-mark {
          width: 72px; height: 72px;
          border-radius: 50%;
          background: linear-gradient(135deg, #22c55e, #16a34a);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 34px;
          margin: 0 auto;
          animation: pop 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }

        @keyframes pop {
          0% { transform: scale(0); }
          100% { transform: scale(1); }
        }

        .bar-fill {
          height: 100%;
          border-radius: 3px;
          transition: width 0.6s cubic-bezier(0.4,0,0.2,1);
        }

        .section-title {
          padding: 12px 20px 8px;
          font-size: 17px;
          font-weight: 700;
          color: #fff;
          letter-spacing: -0.3px;
        }

        .empty-state {
          text-align: center;
          padding: 40px 20px;
          color: #444;
        }

        .empty-state .icon { font-size: 40px; margin-bottom: 12px; }
        .empty-state p { font-size: 15px; }
      `}</style>

      <div className="app">
        <div className="screen">

          {/* STATUS BAR */}
          <div className="status-bar">
            <span style={{ fontVariantNumeric: "tabular-nums" }}>
              {new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
            </span>
            <div style={{ display: "flex", gap: 5, alignItems: "center", fontSize: 11 }}>
              <span>●●●</span>
              <span>WiFi</span>
              <span>🔋</span>
            </div>
          </div>

          {/* ── HOME ── */}
          {view === "home" && (
            <>
              <div style={{ padding: "16px 20px 8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 12, color: "#555", fontWeight: 600, letterSpacing: 1, textTransform: "uppercase" }}>
                    {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                  </div>
                  <div style={{ fontSize: 26, fontWeight: 800, color: "#fff", letterSpacing: -0.5 }}>My Wallet</div>
                </div>
                <div style={{
                  width: 42, height: 42, borderRadius: "50%",
                  background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 17, fontWeight: 800, color: "#fff"
                }}>W</div>
              </div>

              {/* Balance Card */}
              <div className="balance-card">
                <div style={{ fontSize: 11, color: "#555", fontWeight: 600, letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>This Month</div>
                <div style={{ fontSize: 44, fontWeight: 800, color: "#fff", letterSpacing: -2, marginBottom: 16 }}>
                  {formatCurrency(totalSpent)}
                </div>
                <div style={{ display: "flex", gap: 24 }}>
                  <div>
                    <div style={{ fontSize: 11, color: "#555", marginBottom: 3 }}>Today</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: "#6366f1" }}>{formatCurrency(todaySpent)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: "#555", marginBottom: 3 }}>Transactions</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: "#22c55e" }}>{monthlyTxns.length}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: "#555", marginBottom: 3 }}>Daily avg</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: "#f59e0b" }}>{formatCurrency(totalSpent / new Date().getDate())}</div>
                  </div>
                </div>
              </div>

              {/* Log Button */}
              <div style={{ display: "flex", justifyContent: "center", margin: "24px 0 8px" }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                  <button className="add-btn" onClick={openQuickLog}>
                    <div className="pulse-ring" />
                    <span style={{ fontSize: 28, lineHeight: 1 }}>+</span>
                  </button>
                  <span style={{ fontSize: 12, color: "#555", fontWeight: 500 }}>Log Expense</span>
                </div>
              </div>

              {/* Top Categories */}
              {byCategory.length > 0 && (
                <>
                  <div className="section-title">Top Categories</div>
                  <div className="card">
                    {byCategory.slice(0, 4).map((cat, i) => (
                      <div key={cat.id} style={{ marginBottom: i < Math.min(byCategory.length, 4) - 1 ? 16 : 0 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                          <span style={{ fontSize: 14, color: "#ccc", fontWeight: 500 }}>{cat.emoji} {cat.label}</span>
                          <span style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>{formatCurrency(cat.total)}</span>
                        </div>
                        <div style={{ height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 3, overflow: "hidden" }}>
                          <div className="bar-fill" style={{ width: `${(cat.total / byCategory[0].total) * 100}%`, background: cat.color }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* Recent */}
              <div className="section-title">Recent</div>
              {recent.length === 0 ? (
                <div className="empty-state">
                  <div className="icon">💳</div>
                  <p>No transactions yet.<br />Tap + to log your first expense.</p>
                </div>
              ) : (
                <div className="card">
                  {recent.slice(0, 5).map((tx) => {
                    const cat = getCat(tx.category);
                    return (
                      <div className="tx-row" key={tx.id}>
                        <div className="tx-icon" style={{ background: cat.color + "22" }}>{cat.emoji}</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 15, fontWeight: 600, color: "#fff" }}>{tx.merchant}</div>
                          <div style={{ fontSize: 12, color: "#555", marginTop: 2 }}>{cat.label} · {formatTime(tx.date)}</div>
                        </div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: "#fff" }}>−{formatCurrency(tx.amount)}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ── HISTORY ── */}
          {view === "history" && (
            <>
              <div style={{ padding: "16px 20px 16px" }}>
                <div style={{ fontSize: 12, color: "#555", fontWeight: 600, letterSpacing: 1, textTransform: "uppercase" }}>All time</div>
                <div style={{ fontSize: 26, fontWeight: 800, color: "#fff", letterSpacing: -0.5 }}>Transactions</div>
              </div>
              {recent.length === 0 ? (
                <div className="empty-state">
                  <div className="icon">📋</div>
                  <p>No transactions yet.</p>
                </div>
              ) : (
                <div className="card">
                  {recent.map((tx) => {
                    const cat = getCat(tx.category);
                    return (
                      <div className="tx-row" key={tx.id}>
                        <div className="tx-icon" style={{ background: cat.color + "22" }}>{cat.emoji}</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 15, fontWeight: 600, color: "#fff" }}>{tx.merchant}</div>
                          <div style={{ fontSize: 12, color: "#555", marginTop: 2 }}>{cat.label} · {formatTime(tx.date)}</div>
                        </div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: "#fff" }}>−{formatCurrency(tx.amount)}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ── INSIGHTS ── */}
          {view === "insights" && (
            <>
              <div style={{ padding: "16px 20px 16px" }}>
                <div style={{ fontSize: 12, color: "#555", fontWeight: 600, letterSpacing: 1, textTransform: "uppercase" }}>This month</div>
                <div style={{ fontSize: 26, fontWeight: 800, color: "#fff", letterSpacing: -0.5 }}>Insights</div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, margin: "0 16px 12px" }}>
                {[
                  { label: "Total Spent", value: formatCurrency(totalSpent), icon: "💸", color: "#6366f1" },
                  { label: "Today", value: formatCurrency(todaySpent), icon: "📅", color: "#22c55e" },
                  { label: "Avg Transaction", value: formatCurrency(monthlyTxns.length ? totalSpent / monthlyTxns.length : 0), icon: "📊", color: "#f59e0b" },
                  { label: "Transactions", value: monthlyTxns.length, icon: "🔢", color: "#ec4899" },
                ].map((s) => (
                  <div key={s.label} style={{ background: "#16161F", borderRadius: 20, padding: 16, border: "1px solid rgba(255,255,255,0.06)" }}>
                    <div style={{ fontSize: 24, marginBottom: 6 }}>{s.icon}</div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: s.color, letterSpacing: -0.5 }}>{s.value}</div>
                    <div style={{ fontSize: 11, color: "#555", marginTop: 2 }}>{s.label}</div>
                  </div>
                ))}
              </div>

              <div className="section-title">By Category</div>
              {byCategory.length === 0 ? (
                <div className="empty-state">
                  <div className="icon">📊</div>
                  <p>No data yet this month.</p>
                </div>
              ) : (
                <div className="card">
                  {byCategory.map((cat) => (
                    <div key={cat.id} style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
                      <div style={{ width: 40, height: 40, borderRadius: 14, background: cat.color + "22", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
                        {cat.emoji}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                          <span style={{ fontSize: 14, color: "#ccc", fontWeight: 600 }}>{cat.label}</span>
                          <span style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>{formatCurrency(cat.total)}</span>
                        </div>
                        <div style={{ height: 5, background: "rgba(255,255,255,0.06)", borderRadius: 3, overflow: "hidden" }}>
                          <div className="bar-fill" style={{ width: `${(cat.total / totalSpent) * 100}%`, background: cat.color }} />
                        </div>
                        <div style={{ fontSize: 11, color: "#444", marginTop: 3 }}>
                          {cat.count} transaction{cat.count !== 1 ? "s" : ""} · {((cat.total / totalSpent) * 100).toFixed(0)}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* TAB BAR */}
        <div className="tab-bar">
          {[
            { id: "home", icon: "⊙", label: "Home" },
            { id: "history", icon: "≡", label: "History" },
            { id: "insights", icon: "◎", label: "Insights" },
          ].map((tab) => (
            <button key={tab.id} className={`tab-btn ${view === tab.id ? "active" : ""}`} onClick={() => setView(tab.id)}>
              <span style={{ fontSize: 22 }}>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* QUICK LOG MODAL */}
        {showQuickLog && (
          <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowQuickLog(false); }}>
            <div className="modal-sheet">
              <div className="drag-handle" />

              {step === 4 && (
                <div style={{ textAlign: "center", padding: "30px 0" }}>
                  <div className="success-mark">✓</div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: "#fff", marginTop: 16 }}>Logged!</div>
                  <div style={{ fontSize: 15, color: "#555", marginTop: 6 }}>{formatCurrency(parseFloat(amount))} saved</div>
                </div>
              )}

              {step === 1 && (
                <>
                  <div style={{ textAlign: "center", marginBottom: 4 }}>
                    <div style={{ fontSize: 12, color: "#555", fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 }}>Apple Pay Expense</div>
                  </div>
                  <div className={`amount-display${!amount ? " placeholder" : ""}`}>{displayAmount}</div>
                  <div className="numpad">
                    {["1","2","3","4","5","6","7","8","9",".","0","⌫"].map((k) => (
                      <button key={k} className="num-btn" onClick={() => handleAmountKey(k)}>{k}</button>
                    ))}
                  </div>
                  <button className="primary-btn" disabled={!amount || parseFloat(amount) === 0} onClick={() => setStep(2)}>
                    Continue →
                  </button>
                </>
              )}

              {step === 2 && (
                <>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                    <button onClick={() => setStep(1)} style={{ background: "none", border: "none", color: "#6366f1", fontSize: 16, cursor: "pointer" }}>← Back</button>
                    <div style={{ fontSize: 17, fontWeight: 700, color: "#fff" }}>What's it for?</div>
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: "#6366f1", textAlign: "center", marginBottom: 12, letterSpacing: -0.5 }}>
                    {formatCurrency(parseFloat(amount))}
                  </div>
                  <div className="cat-grid">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        className={`cat-chip${selectedCat === cat.id ? " selected" : ""}`}
                        style={{ color: cat.color }}
                        onClick={() => { setSelectedCat(cat.id); setStep(3); }}
                      >
                        <span className="emoji">{cat.emoji}</span>
                        <span className="label">{cat.label.split(" ")[0]}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                    <button onClick={() => setStep(2)} style={{ background: "none", border: "none", color: "#6366f1", fontSize: 16, cursor: "pointer" }}>← Back</button>
                    <div style={{ fontSize: 17, fontWeight: 700, color: "#fff" }}>Where did you pay?</div>
                  </div>
                  <div style={{ textAlign: "center", marginBottom: 8 }}>
                    <span style={{ fontSize: 36 }}>{getCat(selectedCat).emoji}</span>
                    <div style={{ fontSize: 13, color: "#555", marginTop: 4 }}>{getCat(selectedCat).label}</div>
                  </div>
                  <input
                    ref={inputRef}
                    className="merchant-input"
                    placeholder="Merchant name (optional)"
                    value={merchant}
                    onChange={(e) => setMerchant(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && saveTransaction()}
                  />
                  <button className="primary-btn" onClick={saveTransaction}>
                    Save Expense ✓
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
