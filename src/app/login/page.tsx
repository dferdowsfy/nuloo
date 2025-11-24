"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword, sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase";
import Link from "next/link";
import styles from "../join/page.module.css"; // Reuse styles

export default function Login() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            await signInWithEmailAndPassword(auth, formData.email, formData.password);
            router.push("/");
        } catch (err: any) {
            console.error(err);
            setError("Invalid email or password");
            setLoading(false);
        }
    };

    const [showReset, setShowReset] = useState(false);
    const [resetEmail, setResetEmail] = useState("");
    const [resetMessage, setResetMessage] = useState("");

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setResetMessage("");
        setError("");

        try {
            const actionCodeSettings = {
                url: `${window.location.origin}/login`, // Redirect to login after reset (handled by default handler if not custom)
                handleCodeInApp: false,
            };
            await sendPasswordResetEmail(auth, resetEmail, actionCodeSettings);
            setResetMessage("Password reset email sent! Check your inbox.");
            setLoading(false);
        } catch (err: any) {
            console.error(err);
            setError("Failed to send reset email. Please check the email address.");
            setLoading(false);
        }
    };

    if (showReset) {
        return (
            <div className={styles.container}>
                <h1 className={styles.title}>Reset Password</h1>
                <p className={styles.subtitle}>
                    Enter your email to receive a password reset link.
                </p>

                {error && <div style={{ color: "red", marginBottom: "1rem", textAlign: "center" }}>{error}</div>}
                {resetMessage && <div style={{ color: "green", marginBottom: "1rem", textAlign: "center" }}>{resetMessage}</div>}

                <form onSubmit={handleResetPassword}>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>Email Address</label>
                        <input
                            type="email"
                            className={styles.input}
                            required
                            value={resetEmail}
                            onChange={(e) => setResetEmail(e.target.value)}
                        />
                    </div>

                    <button type="submit" className={`btn btn-primary ${styles.submitBtn}`} disabled={loading}>
                        {loading ? "Sending..." : "Send Reset Link"}
                    </button>
                </form>

                <button
                    onClick={() => setShowReset(false)}
                    className={styles.loginLink}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', marginTop: '1rem' }}
                >
                    Back to Login
                </button>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Welcome Back</h1>
            <p className={styles.subtitle}>
                Log in to your Nuloo account.
            </p>

            {error && <div style={{ color: "red", marginBottom: "1rem", textAlign: "center" }}>{error}</div>}

            <form onSubmit={handleSubmit}>
                <div className={styles.formGroup}>
                    <label className={styles.label}>Email Address</label>
                    <input
                        type="email"
                        name="email"
                        className={styles.input}
                        required
                        value={formData.email}
                        onChange={handleChange}
                    />
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.label}>Password</label>
                    <input
                        type="password"
                        name="password"
                        className={styles.input}
                        required
                        value={formData.password}
                        onChange={handleChange}
                    />
                </div>

                <div style={{ textAlign: 'right', marginBottom: '1rem' }}>
                    <button
                        type="button"
                        onClick={() => setShowReset(true)}
                        style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.9rem' }}
                    >
                        Forgot Password?
                    </button>
                </div>

                <button type="submit" className={`btn btn-primary ${styles.submitBtn}`} disabled={loading}>
                    {loading ? "Logging in..." : "Log In"}
                </button>
            </form>

            <div className={styles.loginLink}>
                Don't have an account? <Link href="/join">Sign up</Link>
            </div>
        </div>
    );
}
