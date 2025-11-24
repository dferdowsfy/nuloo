"use client";

import { useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { sendEmail } from "@/lib/email";
import styles from "./BookingModal.module.css";

interface BookingModalProps {
    isOpen: boolean;
    onClose: () => void;
    contractorId: string;
    contractorName: string;
    contractorEmail?: string; // Optional, if we have it
    initialMode?: 'booking' | 'message';
}

export default function BookingModal({ isOpen, onClose, contractorId, contractorName, contractorEmail, initialMode = 'booking' }: BookingModalProps) {
    const [mode, setMode] = useState<'booking' | 'message'>(initialMode);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: "",
        date: "",
        time: "",
        message: "",
        address: ""
    });

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            // 1. Save to Firestore
            await addDoc(collection(db, "messages"), {
                contractorId,
                type: mode,
                fromName: formData.name,
                fromEmail: formData.email,
                fromPhone: formData.phone,
                content: formData.message,
                bookingDate: mode === 'booking' ? formData.date : null,
                bookingTime: mode === 'booking' ? formData.time : null,
                address: mode === 'booking' ? formData.address : null,
                status: 'unread',
                createdAt: serverTimestamp()
            });

            // 2. Send Email Notification (if contractor email is known)
            if (contractorEmail) {
                const subject = mode === 'booking'
                    ? `New Booking Request from ${formData.name}`
                    : `New Message from ${formData.name}`;

                const html = `
                    <h2>${subject}</h2>
                    <p><strong>Name:</strong> ${formData.name}</p>
                    <p><strong>Email:</strong> ${formData.email}</p>
                    <p><strong>Phone:</strong> ${formData.phone}</p>
                    ${mode === 'booking' ? `
                        <p><strong>Requested Date:</strong> ${formData.date}</p>
                        <p><strong>Requested Time:</strong> ${formData.time}</p>
                        <p><strong>Address:</strong> ${formData.address}</p>
                    ` : ''}
                    <p><strong>Message:</strong></p>
                    <p>${formData.message}</p>
                    <br/>
                    <p>Log in to Nuloo to reply.</p>
                `;

                await sendEmail({
                    to: contractorEmail,
                    subject,
                    html
                });
            }

            setSuccess(true);
            setTimeout(() => {
                onClose();
                setSuccess(false);
                setFormData({ name: "", email: "", phone: "", date: "", time: "", message: "", address: "" });
            }, 2000);

        } catch (error) {
            console.error("Error sending request:", error);
            alert("Failed to send request. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={styles.overlay}>
            <div className={styles.modal}>
                <button className={styles.closeBtn} onClick={onClose}>×</button>

                {success ? (
                    <div className={styles.successMessage}>
                        <div className={styles.checkIcon}>✓</div>
                        <h3>Request Sent!</h3>
                        <p>Your {mode === 'booking' ? 'booking request' : 'message'} has been sent to {contractorName}.</p>
                    </div>
                ) : (
                    <>
                        <div className={styles.header}>
                            <h2>{mode === 'booking' ? 'Book Appointment' : 'Send Message'}</h2>
                            <div className={styles.tabs}>
                                <button
                                    className={`${styles.tab} ${mode === 'booking' ? styles.activeTab : ''}`}
                                    onClick={() => setMode('booking')}
                                >
                                    Book Appointment
                                </button>
                                <button
                                    className={`${styles.tab} ${mode === 'message' ? styles.activeTab : ''}`}
                                    onClick={() => setMode('message')}
                                >
                                    Send Message
                                </button>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className={styles.form}>
                            <div className={styles.row}>
                                <div className={styles.field}>
                                    <label>Your Name</label>
                                    <input
                                        required
                                        type="text"
                                        value={formData.name}
                                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    />
                                </div>
                                <div className={styles.field}>
                                    <label>Email</label>
                                    <input
                                        required
                                        type="email"
                                        value={formData.email}
                                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className={styles.field}>
                                <label>Phone Number</label>
                                <input
                                    required
                                    type="tel"
                                    value={formData.phone}
                                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                                />
                            </div>

                            {mode === 'booking' && (
                                <>
                                    <div className={styles.row}>
                                        <div className={styles.field}>
                                            <label>Preferred Date</label>
                                            <input
                                                required
                                                type="date"
                                                value={formData.date}
                                                onChange={e => setFormData({ ...formData, date: e.target.value })}
                                            />
                                        </div>
                                        <div className={styles.field}>
                                            <label>Preferred Time</label>
                                            <input
                                                required
                                                type="time"
                                                value={formData.time}
                                                onChange={e => setFormData({ ...formData, time: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <div className={styles.field}>
                                        <label>Service Address</label>
                                        <input
                                            required
                                            type="text"
                                            value={formData.address}
                                            onChange={e => setFormData({ ...formData, address: e.target.value })}
                                            placeholder="123 Main St, City, State"
                                        />
                                    </div>
                                </>
                            )}

                            <div className={styles.field}>
                                <label>Message</label>
                                <textarea
                                    required
                                    rows={4}
                                    value={formData.message}
                                    onChange={e => setFormData({ ...formData, message: e.target.value })}
                                    placeholder={mode === 'booking' ? "Describe the work you need done..." : "Type your message here..."}
                                />
                            </div>

                            <button type="submit" className={styles.submitBtn} disabled={loading}>
                                {loading ? "Sending..." : (mode === 'booking' ? "Request Appointment" : "Send Message")}
                            </button>
                        </form>
                    </>
                )}
            </div>
        </div>
    );
}
