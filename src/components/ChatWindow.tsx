"use client";

import { useState, useEffect, useRef } from "react";
import {
    collection,
    addDoc,
    query,
    where,
    orderBy,
    onSnapshot,
    serverTimestamp
} from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import styles from "./ChatWindow.module.css";

interface Message {
    id: string;
    text: string;
    senderId: string;
    receiverId: string;
    createdAt: any;
}

interface ChatWindowProps {
    contractorId: string;
    contractorName: string;
}

export default function ChatWindow({ contractorId, contractorName }: ChatWindowProps) {
    const [user, setUser] = useState<any>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
        });
        return () => unsubscribeAuth();
    }, []);

    useEffect(() => {
        if (!user) return;

        // Query messages between current user and contractor
        // Note: In a real app, you'd want a more complex query or a separate 'conversations' collection
        // For this demo, we'll just filter client-side or use a simple compound query if indexes exist

        // Simplified for demo: Listen to all messages where I am sender OR receiver
        // AND the other party is the contractor

        const q = query(
            collection(db, "messages"),
            orderBy("createdAt", "asc")
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const msgs: Message[] = [];
            snapshot.forEach((doc) => {
                const data = doc.data();
                // Filter manually for this conversation
                if (
                    (data.senderId === user.uid && data.receiverId === contractorId) ||
                    (data.senderId === contractorId && data.receiverId === user.uid)
                ) {
                    msgs.push({ id: doc.id, ...data } as Message);
                }
            });
            setMessages(msgs);
            scrollToBottom();
        });

        return () => unsubscribe();
    }, [user, contractorId]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !user) return;

        try {
            await addDoc(collection(db, "messages"), {
                text: newMessage,
                senderId: user.uid,
                receiverId: contractorId,
                createdAt: serverTimestamp(),
            });
            setNewMessage("");
        } catch (error) {
            console.error("Error sending message:", error);
        }
    };

    if (!user) {
        return (
            <div className={styles.chatContainer} style={{ alignItems: 'center', justifyContent: 'center' }}>
                <p>Please <a href="/login" style={{ color: 'var(--accent)', textDecoration: 'underline' }}>log in</a> to message this contractor.</p>
            </div>
        );
    }

    return (
        <div className={styles.chatContainer}>
            <div className={styles.header}>
                <span>Chat with {contractorName}</span>
            </div>

            <div className={styles.messagesArea}>
                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        className={`${styles.message} ${msg.senderId === user.uid ? styles.sent : styles.received
                            }`}
                    >
                        {msg.text}
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSend} className={styles.inputArea}>
                <input
                    type="text"
                    className={styles.input}
                    placeholder="Type a message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                />
                <button type="submit" className={`btn btn-primary ${styles.sendBtn}`}>
                    Send
                </button>
            </form>
        </div>
    );
}
