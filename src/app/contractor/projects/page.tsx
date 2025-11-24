"use client";

import SidebarLayout from "@/components/SidebarLayout";
import BeforeAfterSection from "@/components/BeforeAfterSection";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import styles from "../dashboard/page.module.css";

export default function ProjectsPage() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            if (!currentUser) {
                router.push("/login");
            } else {
                setUser(currentUser);
            }
        });
        return () => unsubscribe();
    }, [router]);

    if (!user) return <div>Loading...</div>;

    return (
        <SidebarLayout>
            <div className={styles.header}>
                <h1 className={styles.pageTitle}>Previous Projects</h1>
                <p style={{ color: 'var(--muted)', marginTop: '0.5rem' }}>
                    Manage your before and after project portfolio
                </p>
            </div>

            <div className={styles.section}>
                <BeforeAfterSection contractorId={user.uid} isOwner={true} />
            </div>
        </SidebarLayout>
    );
}
