"use client";

import { useState, useEffect, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import mockContractors from "@/lib/mockContractors";
import Header from "@/components/Header";
import Reviews from "@/components/Reviews";
import BookingModal from "@/components/BookingModal";
import styles from "./page.module.css";

interface ContractorData {
    uid: string;
    companyName: string;
    description: string;
    specialty: string;
    profileImage?: string;
    location?: string;
    stats?: {
        projects: number;
        rating: number;
        years: number;
        reviewCount?: number;
    };
    services?: { name: string; price: string }[];
    faqs?: { question: string; answer: string }[];
}

function ProfileContent() {
    const searchParams = useSearchParams();
    const id = searchParams.get("id");
    const [contractor, setContractor] = useState<ContractorData | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeSection, setActiveSection] = useState("overview");

    useEffect(() => {
        if (!id) {
            setLoading(false);
            return;
        }

        const fetchContractor = async () => {
            try {
                const docRef = doc(db, "contractors", id);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    setContractor(docSnap.data() as ContractorData);
                } else {
                    const mock = mockContractors.find((c: any) => c.uid === id);
                    if (mock) {
                        setContractor(mock);
                    }
                }
            } catch (error) {
                console.error("Error fetching contractor:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchContractor();
    }, [id]);

    const scrollToSection = (sectionId: string) => {
        setActiveSection(sectionId);
        const element = document.getElementById(sectionId);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth' });
        }
    };

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'booking' | 'message'>('booking');

    const handleBookClick = () => {
        setModalMode('booking');
        setIsModalOpen(true);
    };

    const handleMessageClick = () => {
        setModalMode('message');
        setIsModalOpen(true);
    };

    if (loading) return <div className={styles.container}>Loading...</div>;
    if (!contractor) return <div className={styles.container}>Contractor not found</div>;

    // Mock data if missing
    const location = contractor.location || "Potomac, Maryland";
    const rating = contractor.stats?.rating || 4.8;
    const reviewCount = contractor.stats?.reviewCount || 24;
    const services = contractor.services || [
        { name: "General Consultation", price: "$50/hr" },
        { name: "Project Planning", price: "$150 flat" },
        { name: "Site Inspection", price: "$100/visit" }
    ];
    const faqs = contractor.faqs || [
        { question: "What do I need to bring to the appointment?", answer: "You will need a valid government-issued photo ID and any relevant documents." },
        { question: "Do you offer same-day appointments?", answer: "Yes, I often have same-day availability. Please check the schedule or contact me directly." },
        { question: "Can you come to my location?", answer: "Yes, I travel to residential and commercial locations within my coverage area." }
    ];

    const navItems = [
        { id: "overview", label: "Overview", icon: "🛡️" },
        { id: "services", label: "Services & Fees", icon: "🏷️" },
        { id: "availability", label: "Availability", icon: "📅" },
        { id: "coverage", label: "Coverage Area", icon: "📍" },
        { id: "credentials", label: "Credentials", icon: "✓" },
        { id: "reviews", label: "Reviews", icon: "⭐" },
        { id: "faqs", label: "FAQs", icon: "💬" },
    ];

    return (
        <div className={styles.pageContainer}>
            <BookingModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                contractorId={contractor.uid}
                contractorName={contractor.companyName}
                // contractorEmail={contractor.email} // We need to fetch this or store it in public profile
                initialMode={modalMode}
            />

            {/* Fixed Sidebar */}
            <aside className={styles.fixedSidebar}>
                <div className={styles.sidebarHeader}>
                    <Link href="/" className={styles.nulooLink}>
                        Nuloo
                    </Link>
                </div>

                <div className={styles.sidebarContent}>
                    {/* Profile Info in Sidebar */}
                    <div className={styles.sidebarProfile}>
                        <div className={styles.profileImageContainer}>
                            {contractor.profileImage ? (
                                <Image
                                    src={contractor.profileImage}
                                    alt={contractor.companyName}
                                    fill
                                    className={styles.profileImage}
                                />
                            ) : (
                                <div className={styles.avatarPlaceholder}>
                                    {contractor.companyName[0]}
                                </div>
                            )}
                        </div>
                        <h1 className={styles.profileName}>{contractor.companyName}</h1>
                        <div className={styles.profileLocation}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                                <circle cx="12" cy="10" r="3" />
                            </svg>
                            {location}
                        </div>
                        <div className={styles.rating}>
                            <span className={styles.stars}>★ {rating}</span>
                            <span className={styles.reviewCount}>({reviewCount} reviews)</span>
                        </div>

                        <div className={styles.actionButtons}>
                            <button className={styles.bookBtn} onClick={handleBookClick}>Book Appointment</button>
                            <button className={styles.messageBtn} onClick={handleMessageClick}>Message</button>
                        </div>
                    </div>

                    {/* Navigation Links */}
                    <nav className={styles.sidebarNav}>
                        {navItems.map((item) => (
                            <button
                                key={item.id}
                                onClick={() => scrollToSection(item.id)}
                                className={`${styles.navLink} ${activeSection === item.id ? styles.active : ""}`}
                            >
                                <span className={styles.navIcon}>{item.icon}</span>
                                {item.label}
                            </button>
                        ))}
                    </nav>
                </div>
            </aside>

            {/* Main Content */}
            <main className={styles.mainContent}>
                {/* Overview Section */}
                <section id="overview" className={styles.section}>
                    <h2 className={styles.sectionTitle}>Overview</h2>
                    <p className={styles.description}>{contractor.description}</p>

                    <div className={styles.statsGrid}>
                        <div className={styles.statItem}>
                            <span className={styles.statValue}>{contractor.stats?.projects || 0}</span>
                            <span className={styles.statLabel}>Projects Completed</span>
                        </div>
                        <div className={styles.statItem}>
                            <span className={styles.statValue}>{contractor.stats?.years || 0}</span>
                            <span className={styles.statLabel}>Years in Business</span>
                        </div>
                    </div>
                </section>

                {/* Services Section */}
                <section id="services" className={styles.section}>
                    <h2 className={styles.sectionTitle}>Services & Fees</h2>
                    <div className={styles.serviceList}>
                        {services.map((service, index) => (
                            <div key={index} className={styles.serviceItem}>
                                <span className={styles.serviceName}>{service.name}</span>
                                <span className={styles.servicePrice}>{service.price}</span>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Availability Section */}
                <section id="availability" className={styles.section}>
                    <h2 className={styles.sectionTitle}>Availability</h2>
                    <div className={styles.availabilityCard}>
                        <div className={styles.availabilityStatus}>
                            <span className={styles.statusDot}></span>
                            Available for new projects
                        </div>
                        <p className={styles.availabilityText}>
                            Typically books 2-3 weeks in advance. Contact for urgent requests.
                        </p>
                    </div>
                </section>

                {/* Coverage Section */}
                <section id="coverage" className={styles.section}>
                    <h2 className={styles.sectionTitle}>Coverage Area</h2>
                    <div className={styles.mapPlaceholder}>
                        <span>Serving {location} and surrounding areas</span>
                    </div>
                </section>

                {/* Credentials Section */}
                <section id="credentials" className={styles.section}>
                    <h2 className={styles.sectionTitle}>Credentials</h2>
                    <div className={styles.credentialList}>
                        <div className={styles.credentialItem}>
                            <span className={styles.checkIcon}>✓</span>
                            Licensed & Insured
                        </div>
                        <div className={styles.credentialItem}>
                            <span className={styles.checkIcon}>✓</span>
                            Background Checked
                        </div>
                        <div className={styles.credentialItem}>
                            <span className={styles.checkIcon}>✓</span>
                            Verified Business
                        </div>
                    </div>
                </section>

                {/* Reviews Section */}
                <section id="reviews" className={styles.section}>
                    <h2 className={styles.sectionTitle}>Reviews</h2>
                    <Reviews contractorId={contractor.uid} />
                </section>

                {/* FAQs Section */}
                <section id="faqs" className={styles.section}>
                    <h2 className={styles.sectionTitle}>Frequently Asked Questions</h2>
                    <div className={styles.faqList}>
                        {faqs.map((faq, index) => (
                            <div key={index} className={styles.faqItem}>
                                <div className={styles.faqQuestion}>
                                    <span className={styles.faqIcon}>Q.</span>
                                    {faq.question}
                                </div>
                                <div className={styles.faqAnswer}>
                                    {faq.answer}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </main>
        </div>
    );
}

export default function ContractorProfile() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <ProfileContent />
        </Suspense>
    );
}
