"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "../app/page.module.css";

export default function SearchComponent() {
    const [query, setQuery] = useState("");
    const [service, setService] = useState('');
    const router = useRouter();

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (query.trim() || service) {
            const combined = `${query.trim()} ${service}`.trim();
            router.push(`/search?q=${encodeURIComponent(combined)}`);
        }
    };

    return (
        <form onSubmit={handleSearch} className={styles.searchContainer}>
            {/* Service dropdown – modern, sleek, above the input */}
            <select
                value={service}
                onChange={(e) => setService(e.target.value)}
                className={styles.serviceSelect}
                aria-label="Select service"
            >
                <option value="">All Services</option>
                <option value="Plumbing">Plumbing</option>
                <option value="Electrical">Electrical</option>
                <option value="Landscaping">Landscaping</option>
                <option value="Kitchens">Kitchens</option>
                <option value="Bathrooms">Bathrooms</option>
                <option value="General Contractor">General Contractor</option>
            </select>
            {/* Input wrapper to position the magnify icon */}
            <div className={styles.inputWrapper}>
                {/* Text input with hint */}
                <input
                    type="text"
                    className={styles.searchInput}
                    placeholder="Or describe your request"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                />
                <button type="submit" className={styles.searchIcon} style={{ background: 'none', border: 'none', padding: 0 }}>
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                </button>
            </div>
        </form>
    );
}
