"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import SidebarLayout from "@/components/SidebarLayout";
import styles from "./page.module.css";

interface Message {
    id: string;
    type: 'booking' | 'message';
    fromName: string;
    fromEmail: string;
    fromPhone: string;
    content: string;
    bookingDate?: string;
    bookingTime?: string;
    address?: string;
    status: 'unread' | 'read';
    createdAt: any;
}

export default function InboxPage() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (!currentUser) {
                router.push("/login");
                return;
            }
            setUser(currentUser);

            try {
                const q = query(
                    collection(db, "messages"),
                    where("contractorId", "==", currentUser.uid),
                    orderBy("createdAt", "desc")
                );

                const querySnapshot = await getDocs(q);
                const msgs: Message[] = [];
                querySnapshot.forEach((doc) => {
                    msgs.push({ id: doc.id, ...doc.data() } as Message);
                });
                setMessages(msgs);
            } catch (error) {
                console.error("Error fetching messages:", error);
            } finally {
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, [router]);

    if (loading) return <div>Loading...</div>;

    return (
        <SidebarLayout>
            <div className={styles.container}>
                <div className={styles.messageList}>
                    <h1 className={styles.title}>Inbox</h1>
                    {messages.length === 0 ? (
                        <div className={styles.emptyState}>No messages yet.</div>
                    ) : (
                        messages.map(msg => (
                            <div
                                key={msg.id}
                                className={`${styles.messageItem} ${selectedMessage?.id === msg.id ? styles.selected : ''}`}
                                onClick={() => setSelectedMessage(msg)}
                            >
                                <div className={styles.messageHeader}>
                                    <span className={styles.senderName}>{msg.fromName}</span>
                                    <span className={styles.messageDate}>
                                        {msg.createdAt?.toDate().toLocaleDateString()}
                                    </span>
                                </div>
                                <div className={styles.messageSubject}>
                                    {msg.type === 'booking' ? '📅 Booking Request' : '✉️ Message'}
                                </div>
                                <div className={styles.messagePreview}>
                                    {msg.content.substring(0, 50)}...
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className={styles.messageDetail}>
                    {selectedMessage ? (
                        <div className={styles.detailContent}>
                            <div className={styles.detailHeader}>
                                <h2>{selectedMessage.type === 'booking' ? 'Booking Request' : 'Message'}</h2>
                                <div className={styles.senderInfo}>
                                    <p><strong>From:</strong> {selectedMessage.fromName}</p>
                                    <p><strong>Email:</strong> {selectedMessage.fromEmail}</p>
                                    <p><strong>Phone:</strong> {selectedMessage.fromPhone}</p>
                                </div>
                            </div>

                            {selectedMessage.type === 'booking' && (
                                <div className={styles.bookingDetails}>
                                    <h3>Requested Appointment</h3>
                                    <p><strong>Date:</strong> {selectedMessage.bookingDate}</p>
                                    <p><strong>Time:</strong> {selectedMessage.bookingTime}</p>
                                    <p><strong>Address:</strong> {selectedMessage.address}</p>
                                </div>
                            )}

                            <div className={styles.messageBody}>
                                <h3>Message</h3>
                                <p>{selectedMessage.content}</p>
                            </div>

                            <div className={styles.actions}>
                                <a
                                    href={`mailto:${selectedMessage.fromEmail}?subject=Re: ${selectedMessage.type === 'booking' ? 'Booking Request' : 'Your Message'}`}
                                    className="btn btn-primary"
                                >
                                    Reply via Email
                                </a>
                            </div>
                        </div>
                    ) : (
                        <div className={styles.emptyDetail}>
                            Select a message to view details
                        </div>
                    )}
                </div>
            </div>
        </SidebarLayout>
    );
}
