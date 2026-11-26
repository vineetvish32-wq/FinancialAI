import { useState } from "react";
import { saveAuth } from "../utils/auth";
import "./Auth.css";

const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

function Auth({ onLogin }) {
    const [mode, setMode] = useState("login");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setMessage("");
        setLoading(true);

        try {
            const endpoint =
                mode === "login" ? "/auth/login" : "/auth/register";

            const body =
                mode === "login"
                    ? { email, password }
                    : { name, email, password };

            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(body),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Authentication failed.");
            }

            if (mode === "register") {
                setMessage("Registration successful. Please log in.");
                setMode("login");
                setName("");
                setPassword("");
                return;
            }

            const { token, user } = result.data;

            saveAuth(token, user);
            onLogin(user);
        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <form className="auth-card" onSubmit={handleSubmit}>
                <h1>FinancialAI</h1>
                <p>Market Intelligence</p>

                <h2>
                    {mode === "login" ? "Welcome Back" : "Create Account"}
                </h2>

                {mode === "register" && (
                    <input
                        type="text"
                        placeholder="Full name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        required
                    />
                )}

                <input
                    type="email"
                    placeholder="Email address"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                />

                <input
                    type="password"
                    placeholder="Password (minimum 8 characters)"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    minLength={mode === "register" ? 8 : undefined}
                    required
                />

                {error && <p className="auth-error">{error}</p>}
                {message && <p className="auth-message">{message}</p>}

                <button type="submit" disabled={loading}>
                    {loading
                        ? "Please wait..."
                        : mode === "login"
                          ? "Log In"
                          : "Register"}
                </button>

                <p className="auth-switch">
                    {mode === "login"
                        ? "Don't have an account?"
                        : "Already have an account?"}

                    <button
                        type="button"
                        onClick={() => {
                            setMode(mode === "login" ? "register" : "login");
                            setError("");
                            setMessage("");
                        }}
                    >
                        {mode === "login" ? "Register" : "Log In"}
                    </button>
                </p>
            </form>
        </div>
    );
}

export default Auth;
