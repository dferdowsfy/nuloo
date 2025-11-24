"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import Link from "next/link";
import styles from "./page.module.css";

export default function HomeownerJoin() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [formData, setFormData] = useState({
        fullName: "",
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
            // 1. Create User
            const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
            const user = userCredential.user;

            // 2. Save Profile to Firestore
            await setDoc(doc(db, "users", user.uid), {
                uid: user.uid,
                fullName: formData.fullName,
                email: formData.email,
                createdAt: new Date().toISOString(),
                role: "homeowner",
            });

            // 3. Redirect to Home
            router.push("/");
        } catch (err: any) {
            console.error(err);
            setError(err.message || "Failed to create account");
            setLoading(false);
        }
    };

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Sign Up</h1>
            <p className={styles.subtitle}>
                Find the perfect contractor for your home.
            </p>

            {error && <div style={{ color: "red", marginBottom: "1rem", textAlign: "center" }}>{error}</div>}

            <form onSubmit={handleSubmit}>
                <div className={styles.formGroup}>
                    <label className={styles.label}>Full Name</label>
                    <input
                        type="text"
                        name="fullName"
                        className={styles.input}
                        placeholder="John Doe"
                        required
                        value={formData.fullName}
                        onChange={handleChange}
                    />
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.label}>Email Address</label>
                    <input
                        type="email"
                        name="email"
                        className={styles.input}
                        placeholder="you@example.com"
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
                        minLength={6}
                        value={formData.password}
                        onChange={handleChange}
                    />
                </div>

                <button type="submit" className={`btn btn-primary ${styles.submitBtn}`} disabled={loading}>
                    {loading ? "Creating Account..." : "Create Account"}
                </button>
            </form>

            <div className={styles.loginLink}>
                Already have an account? <Link href="/login">Log in</Link>
            </div>
        </div>
    );
}
