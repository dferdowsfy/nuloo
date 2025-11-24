"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth";
import { auth } from "@/lib/firebase";
import Link from "next/link";
import styles from "../join/page.module.css"; // Reuse styles

function ResetPasswordContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const mode = searchParams.get('mode');
    const oobCode = searchParams.get('oobCode');

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);
    const [email, setEmail] = useState("");
    const [verifying, setVerifying] = useState(true);

    useEffect(() => {
        if (mode === 'resetPassword' && oobCode) {
            // Verify the code
            verifyPasswordResetCode(auth, oobCode)
                .then((email) => {
                    setEmail(email);
                    setVerifying(false);
                })
                .catch((error) => {
                    console.error("Invalid or expired action code", error);
                    setError("This link is invalid or has expired. Please request a new password reset link.");
                    setVerifying(false);
                });
        } else {
            setVerifying(false);
        }
    }, [mode, oobCode]);

    const handleReset = async (e: React.FormEvent) => {
        e.preventDefault();
        if (password !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }
        if (!oobCode) {
            setError("Missing reset code");
            return;
        }

        setLoading(true);
        setError("");

        try {
            await confirmPasswordReset(auth, oobCode, password);
            setSuccess(true);
            setLoading(false);
            // Redirect after a few seconds
            setTimeout(() => {
                router.push("/login");
            }, 3000);
        } catch (err: any) {
            console.error(err);
            setError(err.message || "Failed to reset password");
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className={styles.container}>
                <h1 className={styles.title}>Password Reset Successful</h1>
                <p className={styles.subtitle}>
                    Your password has been updated. You will be redirected to the login page shortly.
                </p>
                <Link href="/login" className="btn btn-primary" style={{ display: 'block', textAlign: 'center', marginTop: '1rem', textDecoration: 'none' }}>
                    Go to Login
                </Link>
            </div>
        );
    }

    if (verifying && mode === 'resetPassword') {
        return (
            <div className={styles.container}>
                <h1 className={styles.title}>Verifying Link...</h1>
            </div>
        );
    }

    if (error) {
        return (
            <div className={styles.container}>
                <h1 className={styles.title}>Invalid Link</h1>
                <p className={styles.subtitle} style={{ color: 'red' }}>{error}</p>
                <Link href="/login" className={styles.loginLink} style={{ display: 'block', textAlign: 'center', marginTop: '1rem' }}>Back to Login</Link>
            </div>
        );
    }

    // If no mode/code, assume testing or wrong url
    if (!mode && !oobCode) {
        return (
            <div className={styles.container}>
                <h1 className={styles.title}>Reset Password</h1>
                <p className={styles.subtitle}>This page is used to reset your password. Please use the link sent to your email.</p>
                <Link href="/login" className={styles.loginLink} style={{ display: 'block', textAlign: 'center', marginTop: '1rem' }}>Back to Login</Link>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Reset Password</h1>
            <p className={styles.subtitle}>
                Enter a new password for <strong>{email}</strong>
            </p>

            {error && <div style={{ color: "red", marginBottom: "1rem", textAlign: "center" }}>{error}</div>}

            <form onSubmit={handleReset}>
                <div className={styles.formGroup}>
                    <label className={styles.label}>New Password</label>
                    <input
                        type="password"
                        className={styles.input}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        minLength={6}
                        placeholder="Enter new password"
                    />
                </div>
                <div className={styles.formGroup}>
                    <label className={styles.label}>Confirm New Password</label>
                    <input
                        type="password"
                        className={styles.input}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        minLength={6}
                        placeholder="Confirm new password"
                    />
                </div>

                <button type="submit" className={`btn btn-primary ${styles.submitBtn}`} disabled={loading}>
                    {loading ? "Resetting..." : "Reset Password"}
                </button>
            </form>
        </div>
    );
}

export default function ResetPasswordPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <ResetPasswordContent />
        </Suspense>
    );
}
