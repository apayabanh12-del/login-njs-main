import { useState } from "react";
import ProfileComplete from "./ProfileComplete";


// GANTI ini sesuai domain Laragon lu (localhost/nama-folder atau namafolder.test)
const API_URL = "http://localhost/Login-njs-main-dito/api.php";

async function callApi(payload) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include", // WAJIB "include" (bukan "same-origin") karena beda origin: :3000 vs Laragon
    body: JSON.stringify(payload),
  });
  return res.json();
}

const SSOButtons = () => (
  <div className="sso">
    <a className="fa-brands fa-facebook">f</a>
    <a className="fa-brands fa-twitter">t</a>
    <a className="fa-brands fa-linkedin">in</a>
  </div>
);

const Hero = ({ type, active, title, text, buttonText, onClick }) => (
  <div className={`hero ${type} ${active ? "active" : ""}`}>
    <h2>{title}</h2>
    <p>{text}</p>
    <button type="button" onClick={onClick}>{buttonText}</button>
  </div>
);

const AuthForm = ({ type, active, title, children, onSubmit }) => (
  <form className={`form ${type} ${active ? "active" : ""}`} onSubmit={onSubmit}>
    <h2>{title}</h2>
    <SSOButtons />
    <p>Or use your email address</p>
    {children}
  </form>
);

// MODIFIKASI: Menambahkan 'message' di parameter agar pop-up bisa tampil di halaman dashboard
const HomeWelcome = ({ username, onLogout, setMessage, message }) => (
  <div className="home">
    {/* POP-UP NOTIFIKASI DI HALAMAN DASHBOARD */}
    {message && <div className={`msg ${message.type}`}>{message.text}</div>}

    <h1>Selamat Datang, {username}! 👋</h1>
    <p>Kamu berhasil login/daftar dan datanya tersimpan di database MySQL (Laragon).</p>
    
    {/* 1. Tampilkan form edit profil di sini (di atas tombol logout) */}
    <hr style={{ margin: "20px 0" }} />
    <ProfileComplete setMessage={setMessage} />
    <hr style={{ margin: "20px 0" }} />

    {/* 2. Tombol logout sekarang berada di paling bawah */}
    <button type="button" onClick={onLogout}>Logout</button>
  </div>
);


export default function Login() {
  const [view, setView] = useState("signup");
  const isSignup = view === "signup";
  const toggleView = () => setView(isSignup ? "signin" : "signup");

  const [user, setUser] = useState(null);
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  const [signupData, setSignupData] = useState({ username: "", email: "", password: "" });
  const [signinData, setSigninData] = useState({ identifier: "", password: "" });

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    const result = await callApi({ action: "register", ...signupData });
    setLoading(false);
    
    if (result.success) {
      // 1. Tampilkan pesan sukses daftar jika diperlukan
      setMessage({ type: "success", text: "Pendaftaran berhasil! Silakan masuk." });
      
      // 2. Geser tampilan otomatis ke menu Sign In
      setView("signin");
      
      // 3. (Opsional) Kosongkan form signup setelah sukses
      setSignupData({ username: "", email: "", password: "" });
    } else {
      setMessage({ type: "error", text: result.error });
    }
  };

  const handleSignin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    const result = await callApi({ action: "login", ...signinData });
    setLoading(false);
    if (result.success) {
      setUser({ username: result.username });
    } else {
      setMessage({ type: "error", text: result.error });
    }
  };

  const handleLogout = async () => {
    await callApi({ action: "logout" });
    setUser(null);
    setSignupData({ username: "", email: "", password: "" });
    setSigninData({ identifier: "", password: "" });
  };

  if (user) {
    // MODIFIKASI: Menambahkan parameter message={message} di sini
    return <HomeWelcome username={user.username} onLogout={handleLogout} setMessage={setMessage} message={message} />;
  }

  return (
    <div className="page">
      {/* POP-UP NOTIFIKASI DI HALAMAN LOGIN / REGISTER */}
      {message && <div className={`msg ${message.type}`}>{message.text}</div>}

      <div className="card">
        <div className={`card-bg ${!isSignup ? "signin" : ""}`} />

        <Hero
          type="signup"
          active={isSignup}
          title="Welcome Back!"
          text="Sign in to track your most recent investment gains."
          buttonText="SIGN IN"
          onClick={toggleView}
        />
        <AuthForm type="signup" active={isSignup} title="Create Account" onSubmit={handleSignup}>
          <input
            type="text"
            placeholder="Username"
            value={signupData.username}
            onChange={(e) => setSignupData({ ...signupData, username: e.target.value })}
            required
          />
          <input
            type="email"
            placeholder="Email"
            value={signupData.email}
            onChange={(e) => setSignupData({ ...signupData, email: e.target.value })}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={signupData.password}
            onChange={(e) => setSignupData({ ...signupData, password: e.target.value })}
            required
            minLength={6}
          />
          <button type="submit" disabled={loading}>{loading ? "..." : "SIGN UP"}</button>
        </AuthForm>

        <Hero
          type="signin"
          active={!isSignup}
          title="Hey There!"
          text="Start your journey here and begin earning now."
          buttonText="SIGN UP"
          onClick={toggleView}
        />
        <AuthForm type="signin" active={!isSignup} title="Sign In" onSubmit={handleSignin}>
          <input
            type="text"
            placeholder="Email / Username"
            value={signinData.identifier}
            onChange={(e) => setSigninData({ ...signinData, identifier: e.target.value })}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={signinData.password}
            onChange={(e) => setSigninData({ ...signinData, password: e.target.value })}
            required
          />
          <a href="#">Forgot password?</a>
          <button type="submit" disabled={loading}>{loading ? "..." : "SIGN IN"}</button>
        </AuthForm>
      </div>
    </div>
  );
}
