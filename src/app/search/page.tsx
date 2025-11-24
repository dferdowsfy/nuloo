"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import styles from "./page.module.css";

interface Contractor {
    id: string;
    name: string;
    specialty: string;
    description: string;
    rating: number;
}

function SearchResults() {
    const searchParams = useSearchParams();
    const query = searchParams.get("q");
    const [results, setResults] = useState<Contractor[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchContractors = async () => {
            if (!query) {
                setLoading(false);
                return;
            }

            setLoading(true);
            try {
                const querySnapshot = await getDocs(collection(db, "contractors"));
                const contractors = querySnapshot.docs.map((doc: any) => ({
                    id: doc.id,
                    name: doc.data().companyName,
                    specialty: doc.data().specialty,
                    description: doc.data().description,
                    rating: doc.data().stats?.rating || 0,
                    // Add other fields as needed for filtering
                    ...doc.data()
                }));

                const lowerQuery = query.toLowerCase();
                const filteredResults = contractors.filter((contractor: any) => {
                    const searchableText = [
                        contractor.name,
                        contractor.specialty,
                        contractor.description,
                        ...(contractor.keywords || [])
                    ].join(" ").toLowerCase();

                    return searchableText.includes(lowerQuery);
                });

                setResults(filteredResults);
            } catch (error) {
                console.error("Error fetching contractors:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchContractors();
    }, [query]);

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <Link href="/" className="btn btn-outline mb-4" style={{ display: 'inline-flex', marginBottom: '1rem' }}>
                    ← Back to Home
                </Link>
                <h1 className={styles.title}>
                    {loading
                        ? "Searching..."
                        : results.length > 0
                            ? `Results for "${query}"`
                            : `No results found for "${query}"`}
                </h1>
            </header>

            {loading ? (
                <div className={styles.grid}>
                    {[1, 2, 3].map((i) => (
                        <div
                            key={i}
                            className={styles.card}
                            style={{ height: "200px", background: "#f0f0f0" }}
                        />
                    ))}
                </div>
            ) : (
                <div className={styles.grid}>
                    {results.map((contractor) => (
                        <Link
                            href={`/profile?id=${contractor.id}`}
                            key={contractor.id}
                            className={styles.card}
                        >
                            <div className={styles.cardHeader}>
                                <h2 className={styles.name}>{contractor.name}</h2>
                                <span className={styles.rating}>★ {contractor.rating}</span>
                            </div>
                            <div className={styles.specialty}>{contractor.specialty}</div>
                            <p className={styles.description}>{contractor.description}</p>
                            <div className={styles.footer}>
                                <span className="btn btn-outline" style={{ width: "100%" }}>
                                    View Profile
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}

export default function SearchPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <SearchResults />
        </Suspense>
    );
}
