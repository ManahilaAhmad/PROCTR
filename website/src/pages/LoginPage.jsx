import { useState } from "react";
import { C } from "../theme/colors";
import { Icon } from "../theme/icons";
import Input from "../components/common/Input";
import { API_BASE_URL } from "../config/apiConfig";
import loginIllustration from "../assets/login-illustration-transparent.png";

const loginStyles = `
  @keyframes fadeUp { from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  @keyframes pulse-ring { 0% { transform: scale(1); opacity: .6; } 70%, 100% { transform: scale(1.5); opacity: 0; } }
  @keyframes floatDot { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-18px); } }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes shakeX { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-6px)} 40%{transform:translateX(6px)} 60%{transform:translateX(-4px)} 80%{transform:translateX(4px)} }

  /* Two columns: brand panel on the left, sign-in card on the right.
     The page grows and scrolls when the screen is short, so nothing is cut off. */
  .login-bg {
    position: relative; isolation: isolate; box-sizing: border-box;
    width: 100%; min-height: 100vh; min-height: 100svh;
    display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    background: linear-gradient(90deg, #fff 0 50%, #c3d8e4 50% 100%);
    text-align: left; animation: fadeIn .4s ease both;
  }
  .login-dot { position: absolute; border-radius: 50%; background: #00b4a6; pointer-events: none; z-index: 0; }

  .login-hero {
    position: relative; z-index: 1; min-width: 0; box-sizing: border-box;
    display: flex; flex-direction: column; justify-content: space-between; gap: 32px;
    padding: clamp(32px, 5vh, 64px) clamp(28px, 4vw, 64px);
    color: #557987;
  }
  .login-hero-logo { display: flex; align-items: center; gap: 12px; }
  .login-hero-logo-mark { display: grid; place-items: center; width: 48px; height: 48px; flex: 0 0 48px; border-radius: 10px; background: linear-gradient(145deg, #416c82, #254b61); box-shadow: 0 7px 18px rgba(26,43,75,.16); color: #fff; }
  .login-hero-logo-mark svg { width: 28px; height: 28px; }
  .login-hero-logo-name { font-size: 22px; font-weight: 900; line-height: 1; color: #557987; }
  .login-hero-logo-sub { margin-top: 5px; font-size: 9px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; color: #557987; }

  .login-hero-main { display: flex; align-items: center; gap: clamp(16px, 3vw, 48px); flex-wrap: wrap; }
  .login-hero-copy { flex: 1 1 220px; min-width: 0; }
  .login-hero-copy h1 { margin: 0; font-family: Georgia, "Times New Roman", serif; font-weight: 400; font-size: clamp(40px, 4.4vw, 72px); line-height: 1; letter-spacing: 0; color: #557987; }
  .login-hero-copy p { max-width: 300px; margin: 16px 0 0; font-size: 14px; line-height: 1.6; color: #557987; }
  .login-illustration { flex: 1 1 240px; min-width: 0; width: 100%; max-width: 420px; max-height: 44vh; object-fit: contain; filter: drop-shadow(0 14px 28px rgba(43,168,207,.42)); }

  .login-hero-features { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; max-width: 420px; text-align: center; }
  .login-hero-feature-icon { width: 44px; height: 44px; margin: 0 auto 8px; display: grid; place-items: center; border-radius: 50%; border: 1px solid rgba(255,255,255,.94); background: rgba(207,231,240,.82); color: #557987; box-shadow: 0 9px 28px rgba(63,150,183,.3), inset 0 1px 0 rgba(255,255,255,.96); }
  .login-hero-feature-title { font-size: 12px; font-weight: 700; color: #3f6678; }
  .login-hero-feature-copy { margin-top: 4px; font-size: 11px; line-height: 1.4; color: #5f7885; }

  .login-panel {
    position: relative; z-index: 1; min-width: 0; box-sizing: border-box;
    display: flex; align-items: center; justify-content: center;
    padding: 32px clamp(20px, 4vw, 64px);
  }
  .login-card {
    width: 100%; max-width: 520px; box-sizing: border-box;
    padding: clamp(28px, 4vh, 48px) clamp(20px, 3vw, 44px);
    background: linear-gradient(145deg, rgba(255,255,255,.82), rgba(255,255,255,.62));
    border: 1px solid rgba(255,255,255,.85); border-radius: 22px;
    box-shadow: 0 28px 80px rgba(41,91,117,.22), inset 0 1px 0 rgba(255,255,255,.94);
    backdrop-filter: blur(24px) saturate(145%); -webkit-backdrop-filter: blur(24px) saturate(145%);
    animation: fadeUp .55s cubic-bezier(.22,.68,0,1.2) both;
  }
  .login-logo-container { display: none; align-items: center; gap: 12px; margin-bottom: 24px; }
  .login-card input { background: rgba(255,255,255,.6) !important; border: 1px solid rgba(255,255,255,.9) !important; border-radius: 11px !important; box-shadow: inset 0 1px 2px rgba(48,91,112,.06), 0 7px 22px rgba(63,145,177,.16); }

  .login-role-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-bottom: 24px; }
  .login-role-grid.shake { animation: shakeX .4s ease; }
  .role-btn { min-width: 0; padding: 11px 6px; border-radius: 10px; font-size: 12px; font-weight: 600; line-height: 1.3; text-align: center; cursor: pointer; overflow-wrap: anywhere; box-shadow: inset 0 1px 0 rgba(255,255,255,.72), 0 8px 26px rgba(51,133,165,.2); transition: transform .18s cubic-bezier(.22,.68,0,1.2), box-shadow .18s; }
  .role-btn:hover { transform: translateY(-2px); box-shadow: 0 4px 16px rgba(0,180,166,.18); }
  .role-btn:focus-visible, .sign-btn:focus-visible { outline: 3px solid rgba(85,121,135,.45); outline-offset: 2px; }
  .sign-btn { transition: transform .18s ease, box-shadow .18s ease; border-radius: 11px; box-shadow: 0 0 36px rgba(58,177,215,.48), 0 10px 26px rgba(47,110,139,.25), inset 0 1px 0 rgba(255,255,255,.24); }
  .sign-btn:hover:not(:disabled) { transform: translateY(-1px); }

  /* Large screens: a little more room. */
  @media (min-width: 1440px) {
    .login-card { max-width: 580px; }
    .login-hero-features { max-width: 480px; }
  }
  /* Tablets and smaller laptops: the brand panel is dropped and the card is centred,
     with the logo shown inside the card instead. */
  @media (max-width: 960px) {
    .login-bg { grid-template-columns: minmax(0, 1fr); background: linear-gradient(160deg, #ffffff 0%, #e4eff4 45%, #c3d8e4 100%); }
    .login-hero { display: none; }
    .login-panel { padding: 32px 20px; }
    .login-logo-container { display: flex; }
  }
  /* Phones. */
  @media (max-width: 480px) {
    .login-panel { padding: 16px 12px; align-items: flex-start; }
    .login-card { padding: 28px 18px 22px; border-radius: 18px; }
    .login-role-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  /* Short laptop screens: shrink the illustration so the brand panel fits. */
  @media (max-height: 760px) and (min-width: 961px) {
    .login-illustration { max-height: 34vh; }
    .login-hero { gap: 20px; }
  }
`;

export default function LoginPage({ setPage, setRole, setUser }) {
  const [selectedRole, setSelectedRole] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);

  const roles = [
    { id: "admin",       label: "System Administrator",  icon: Icon.server },
    { id: "student",     label: "Student",              icon: Icon.users },
    { id: "teacher",     label: "Teacher",              icon: Icon.clipboardList },
    { id: "hod",         label: "Head of Department",   icon: Icon.check },
    { id: "coordinator", label: "Coordinator",           icon: Icon.calendar },
    { id: "director",    label: "Director Examination", icon: Icon.chart },
    { id: "dec",         label: "Dept. Exam Committee", icon: Icon.shield },
  ];

  function handleLogin() {
    if (!selectedRole) { setShake(true); setTimeout(() => setShake(false), 600); return; }
    if (!email.trim() || !pass.trim()) { setShake(true); setTimeout(() => setShake(false), 600); return; }
    
    setLoading(true);
    fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-PROCTR-Client": "web" },
      credentials: "include",
      body: JSON.stringify({ email: email.trim(), password: pass.trim(), user_type: selectedRole }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || "Invalid credentials or server error.");
        return data;
      })
      .then((data) => {
        setLoading(false);
        if (data.status === "success") {
          setRole(data.user.userType);
          setUser(data.user);
          const dest = {
            admin: "admin-students",
            student: "student",
            teacher: "teacher",
            hod: "hod",
            director: "dir-timetable",
            coordinator: "coordinator",
            dec: "dec",
          };
          const targetPage = dest[selectedRole] || "student";
          localStorage.setItem("proctr_user", JSON.stringify(data.user));
          localStorage.setItem("proctr_role", data.user.userType);
          localStorage.setItem("proctr_page", targetPage);
          setPage(targetPage);
        } else {
          setShake(true);
          setTimeout(() => setShake(false), 600);
          alert(data.message || "Failed to log in.");
        }
      })
      .catch((err) => {
        setLoading(false);
        setShake(true);
        setTimeout(() => setShake(false), 600);
        alert(err.message || "Network error. Make sure your backend server is running.");
      });
  }

  function submitOnEnter(event) {
    if (event.key === "Enter" && !loading) handleLogin();
  }

  return (
    <>
      <style>{loginStyles}</style>
      <div className="login-bg">
        {/* Decorative floating dots */}
        <div className="login-dot" style={{ top: "30%", left: "8%", width: 8, height: 8, opacity: 0.5, animation: "floatDot 3.2s ease-in-out infinite" }} />
        <div className="login-dot" style={{ top: "60%", right: "10%", width: 5, height: 5, opacity: 0.4, animation: "floatDot 2.5s ease-in-out infinite 0.8s" }} />
        <div className="login-dot" style={{ top: "15%", right: "22%", width: 6, height: 6, opacity: 0.35, animation: "floatDot 4s ease-in-out infinite 1.4s" }} />

        <section className="login-hero" aria-label="About PROCTR">
          <div className="login-hero-logo">
            <div className="login-hero-logo-mark">{Icon.shield}</div>
            <div><div className="login-hero-logo-name">PROCTR</div><div className="login-hero-logo-sub">Secure Lab Exams</div></div>
          </div>
          <div className="login-hero-main">
            <div className="login-hero-copy">
              <h1>Secure,<br />Smarter,<br />Exams.</h1>
              <p>Set up exams, monitor live sessions, and manage submissions securely.</p>
            </div>
            <img className="login-illustration" src={loginIllustration} alt="Pixel art exam workspace" />
          </div>
          <div className="login-hero-features" aria-label="Platform benefits">
            <div>
              <div className="login-hero-feature-icon">{Icon.shield}</div>
              <div className="login-hero-feature-title">Secure</div>
              <div className="login-hero-feature-copy">Protected &amp; reliable</div>
            </div>
            <div>
              <div className="login-hero-feature-icon">{Icon.users}</div>
              <div className="login-hero-feature-title">Easy Setup</div>
              <div className="login-hero-feature-copy">Create &amp; manage exams</div>
            </div>
            <div>
              <div className="login-hero-feature-icon">{Icon.chart}</div>
              <div className="login-hero-feature-title">Real-time</div>
              <div className="login-hero-feature-copy">Live monitoring &amp; reports</div>
            </div>
          </div>
        </section>

        <main className="login-panel">
          <div className="login-card" onKeyDown={submitOnEnter}>
            {/* Logo: shown inside the card on small screens, where the brand panel is hidden */}
            <div className="login-logo-container">
              <div style={{ position: "relative", width: 42, height: 42 }}>
                <div style={{ position: "absolute", inset: 0, borderRadius: 11, background: C.teal, animation: "pulse-ring 2s ease-out infinite" }} />
                <div style={{ position: "relative", width: 42, height: 42, borderRadius: 11, background: "#416c82", display: "flex", alignItems: "center", justifyContent: "center", color: C.white }}>
                  {Icon.shield}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 22, fontWeight: 900, color: "#557987", letterSpacing: -0.5, lineHeight: 1 }}>PROCTR</div>
                <div style={{ fontSize: 11, color: "#557987", fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", marginTop: 2 }}>Secure Lab Exams</div>
              </div>
            </div>

            <h2 style={{ fontSize: 22, fontWeight: 800, color: "#557987", margin: "0 0 4px", letterSpacing: -0.3 }}>Welcome back</h2>
            <p style={{ color: "#637c88", fontSize: 14, margin: "0 0 24px" }}>Sign in to continue to your workspace</p>

            {/* Role selector */}
            <div style={{ fontSize: 12, fontWeight: 700, color: "#637c88", marginBottom: 10, letterSpacing: 0.6, textTransform: "uppercase" }}>Choose your role</div>
            <div className={`login-role-grid${shake ? " shake" : ""}`} role="group" aria-label="Choose your role">
              {roles.map((r) => {
                const active = selectedRole === r.id;
                return (
                  <button key={r.id} type="button" className="role-btn" aria-pressed={active}
                    onClick={() => setSelectedRole(r.id)}
                    style={{
                      border: `1px solid ${active ? "rgba(255,255,255,.54)" : "rgba(255,255,255,.82)"}`,
                      background: active ? "linear-gradient(140deg, rgba(64,111,133,.94), rgba(78,149,170,.84))" : "rgba(255,255,255,.42)",
                      color: active ? C.white : "#557987",
                    }}>
                    <div style={{ display: "flex", justifyContent: "center", marginBottom: 6, color: active ? "#f1eee8" : "#557987" }}>{r.icon}</div>
                    {r.label}
                  </button>
                );
              })}
            </div>

            <Input label="Email address" type="email" placeholder="you@university.edu" iconEl={Icon.mail} value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input label="Password" type="password" placeholder="••••••••" iconEl={Icon.lock} value={pass} onChange={(e) => setPass(e.target.value)} />

            <button type="button" onClick={() => setPage("forgot-password")} style={{ display: "block", margin: "-8px 0 16px auto", border: 0, background: "transparent", color: "#557987", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
              Forgot password?
            </button>

            <button type="button" className="sign-btn" disabled={loading}
              onClick={handleLogin}
              style={{ width: "100%", padding: "13px", border: "none", background: loading ? C.grey200 : "linear-gradient(135deg, #557987 0%, #7899a6 100%)", color: loading ? C.grey400 : C.white, fontSize: 15, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", marginTop: 6, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, letterSpacing: 0.2 }}>
              {loading
                ? <><span style={{ width: 16, height: 16, border: `2px solid ${C.grey300}`, borderTopColor: C.teal, borderRadius: "50%", display: "inline-block", animation: "spin .7s linear infinite" }} /> Signing in…</>
                : "Sign in to PROCTR"
              }
            </button>

            <p style={{ marginTop: 20, textAlign: "center", fontSize: 12, color: "#637c88" }}>
              Need access? Contact your department administrator
            </p>
          </div>
        </main>
      </div>
    </>
  );
}
