"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import Link from "next/link";

export default function DebugPage() {
    const [user, setUser] = useState<any>(null);
    const [contractorData, setContractorData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            setUser(currentUser);

            if (currentUser) {
                try {
                    const contractorDoc = await getDoc(doc(db, "contractors", currentUser.uid));
                    if (contractorDoc.exists()) {
                        setContractorData(contractorDoc.data());
                    }
                } catch (error) {
                    console.error("Error fetching contractor:", error);
                }
            }

            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    if (loading) {
        return <div style={{ padding: '2rem' }}>Loading...</div>;
    }

    return (
        <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
            <h1>Debug Information</h1>

            <div style={{ marginTop: '2rem', padding: '1rem', background: '#f5f5f5', borderRadius: '8px' }}>
                <h2>Authentication Status</h2>
                {user ? (
                    <div>
                        <p>✅ Logged in</p>
                        <p><strong>Email:</strong> {user.email}</p>
                        <p><strong>UID:</strong> {user.uid}</p>
                    </div>
                ) : (
                    <p>❌ Not logged in</p>
                )}
            </div>

            <div style={{ marginTop: '2rem', padding: '1rem', background: '#f5f5f5', borderRadius: '8px' }}>
                <h2>Contractor Profile</h2>
                {contractorData ? (
                    <div>
                        <p>✅ Profile exists</p>
                        <p><strong>Company:</strong> {contractorData.companyName}</p>
                        <p><strong>Specialty:</strong> {contractorData.specialty}</p>
                        <p><strong>Email:</strong> {contractorData.email}</p>
                        <div style={{ marginTop: '1rem' }}>
                            <Link href={`/contractors/${user?.uid}`} className="btn btn-primary">
                                View Public Profile
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div>
                        <p>❌ No contractor profile found</p>
                        <p>You need to sign up as a contractor first.</p>
                        <div style={{ marginTop: '1rem' }}>
                            <Link href="/contractors/join" className="btn btn-primary">
                                Sign Up as Contractor
                            </Link>
                        </div>
                    </div>
                )}
            </div>

            <div style={{ marginTop: '2rem', padding: '1rem', background: '#f5f5f5', borderRadius: '8px' }}>
                <h2>Full Data (for debugging)</h2>
                <pre style={{ overflow: 'auto', fontSize: '0.85rem' }}>
                    {JSON.stringify({ user: user ? { email: user.email, uid: user.uid } : null, contractorData }, null, 2)}
                </pre>
            </div>

            <div style={{ marginTop: '2rem' }}>
                <Link href="/" className="btn btn-outline">← Back to Home</Link>
            </div>
        </div>
    );
}
