"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import SidebarLayout from "@/components/SidebarLayout";
import styles from "./page.module.css";

export default function ContractorDashboard() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [contractor, setContractor] = useState<any>(null);
    const [stats, setStats] = useState({
        totalProjects: 0,
        activeClients: 0,
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (!currentUser) {
                router.push("/login");
                return;
            }

            setUser(currentUser);

            const contractorDoc = await getDoc(doc(db, "contractors", currentUser.uid));
            if (contractorDoc.exists()) {
                setContractor(contractorDoc.data());
            }

            const projectsQuery = query(collection(db, "projects"), where("contractorId", "==", currentUser.uid));
            const projectsSnap = await getDocs(projectsQuery);

            const clientProjectsQuery = query(collection(db, "clientProjects"), where("contractorId", "==", currentUser.uid));
            const clientProjectsSnap = await getDocs(clientProjectsQuery);

            setStats({
                totalProjects: projectsSnap.size,
                activeClients: clientProjectsSnap.size,
            });

            setLoading(false);
        });

        return () => unsubscribe();
    }, [router]);

    if (loading) {
        return <div style={{ padding: '4rem', textAlign: 'center' }}>Loading...</div>;
    }

    return (
        <SidebarLayout>
            <div className={styles.header}>
                <div className={styles.headerTop}>
                    <h1 className={styles.pageTitle}>Welcome back, {contractor?.companyName}!</h1>
                    <Link href={`/profile?id=${user?.uid}`} className="btn btn-outline" target="_blank">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '0.5rem' }}>
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                        </svg>
                        View Public Profile
                    </Link>
                </div>
            </div>

            <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <div className={styles.statValue}>{stats.totalProjects}</div>
                    <div className={styles.statLabel}>Portfolio Projects</div>
                </div>
                <div className={styles.statCard}>
                    <div className={styles.statValue}>{stats.activeClients}</div>
                    <div className={styles.statLabel}>Active Clients</div>
                </div>
                <div className={styles.statCard}>
                    <div className={styles.statValue}>{contractor?.stats?.rating || 5.0}</div>
                    <div className={styles.statLabel}>Average Rating</div>
                </div>
                <div className={styles.statCard}>
                    <div className={styles.statValue}>{contractor?.stats?.years || 0}</div>
                    <div className={styles.statLabel}>Years Experience</div>
                </div>
            </div>

            <div className={styles.section}>
                <h2 className={styles.sectionTitle}>Quick Actions</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                    <Link href="/contractor/projects" className="btn btn-primary">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '0.5rem' }}>
                            <line x1="12" y1="5" x2="12" y2="19" />
                            <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                        Add Project
                    </Link>
                    <Link href="/contractor/documents" className="btn btn-outline">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '0.5rem' }}>
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                        </svg>
                        Create Document
                    </Link>
                    <Link href={`/profile?id=${user?.uid}`} className="btn btn-outline" target="_blank">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '0.5rem' }}>
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                        </svg>
                        Preview Profile
                    </Link>
                </div>
            </div>

            <div className={styles.section}>
                <h2 className={styles.sectionTitle}>Recent Activity</h2>
                <div className={styles.emptyState}>
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ margin: '0 auto 1rem', opacity: 0.3 }}>
                        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                    </svg>
                    <div className={styles.emptyStateText}>No recent activity</div>
                    <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                        Your recent projects and client interactions will appear here.
                    </p>
                </div>
            </div>
        </SidebarLayout>
    );
}
