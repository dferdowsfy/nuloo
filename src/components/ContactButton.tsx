"use client";

import { useState } from "react";

export default function ContactButton() {
    const [isOpen, setIsOpen] = useState(false);
    const [message, setMessage] = useState("");
    const [sent, setSent] = useState(false);

    if (sent) {
        return (
            <div className="p-4 bg-green-50 text-green-700 rounded-lg">
                Message sent! The contractor will reply shortly.
            </div>
        );
    }

    if (isOpen) {
        return (
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    setSent(true);
                }}
                style={{
                    textAlign: "left",
                    maxWidth: "400px",
                    margin: "0 auto",
                }}
            >
                <div style={{ marginBottom: "1rem" }}>
                    <label
                        style={{
                            display: "block",
                            marginBottom: "0.5rem",
                            fontWeight: 500,
                        }}
                    >
                        Message
                    </label>
                    <textarea
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Hi, I'm interested in a quote for..."
                        style={{
                            width: "100%",
                            padding: "0.75rem",
                            borderRadius: "8px",
                            border: "1px solid var(--border)",
                            minHeight: "100px",
                            fontFamily: "inherit",
                        }}
                    />
                </div>
                <div style={{ display: "flex", gap: "1rem" }}>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                        Send Message
                    </button>
                    <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => setIsOpen(false)}
                    >
                        Cancel
                    </button>
                </div>
            </form>
        );
    }

    return (
        <button className="btn btn-primary" onClick={() => setIsOpen(true)}>
            Contact Contractor
        </button>
    );
}
