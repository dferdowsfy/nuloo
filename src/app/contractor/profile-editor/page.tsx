"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { auth, db, storage } from "@/lib/firebase";
import Link from "next/link";
import styles from "./page.module.css";

interface ProfileData {
    companyName: string;
    description: string;
    specialty: string;
    location: string;
    profileImage?: string;
    stats?: {
        rating: number;
        reviewCount: number;
        projects: number;
        years: number;
    };
    services?: { name: string; price: string }[];
    faqs?: { question: string; answer: string }[];
    colors?: {
        primary: string;
        accent: string;
        background: string;
    };
}

export default function ProfileEditorPage() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [menuHidden, setMenuHidden] = useState(false);
    const [profileData, setProfileData] = useState<ProfileData>({
        companyName: "",
        description: "",
        specialty: "",
        location: "",
        stats: { rating: 4.8, reviewCount: 24, projects: 0, years: 0 },
        services: [
            { name: "General Consultation", price: "$50/hr" },
            { name: "Project Planning", price: "$150 flat" }
        ],
        faqs: [
            { question: "What do I need to bring?", answer: "Valid ID and relevant documents." }
        ],
        colors: {
            primary: "#111F37",
            accent: "#D4AF37",
            background: "#FFFFFF"
        }
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [activeTab, setActiveTab] = useState<'colors' | 'text'>('colors');

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (!currentUser) {
                router.push("/login");
                return;
            }

            setUser(currentUser);

            try {
                const docRef = doc(db, "contractors", currentUser.uid);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    const data = docSnap.data() as ProfileData;
                    setProfileData({
                        ...profileData,
                        ...data,
                        colors: data.colors || profileData.colors,
                        services: data.services || profileData.services,
                        faqs: data.faqs || profileData.faqs
                    });
                }
            } catch (error) {
                console.error("Error fetching profile:", error);
            } finally {
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, [router]);

    const handleSave = async () => {
        if (!user) return;
        setSaving(true);

        try {
            const docRef = doc(db, "contractors", user.uid);
            await updateDoc(docRef, {
                ...profileData,
                updatedAt: new Date()
            });
            alert("Profile updated successfully!");
        } catch (error) {
            console.error("Error saving profile:", error);
            alert("Failed to save profile");
        } finally {
            setSaving(false);
        }
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || !e.target.files[0] || !user) return;

        const file = e.target.files[0];
        const storageRef = ref(storage, `profiles/${user.uid}/avatar.jpg`);

        try {
            await uploadBytes(storageRef, file);
            const url = await getDownloadURL(storageRef);
            setProfileData({ ...profileData, profileImage: url });
        } catch (error) {
            console.error("Error uploading image:", error);
            alert("Failed to upload image");
        }
    };

    const updateService = (index: number, field: 'name' | 'price', value: string) => {
        const newServices = [...(profileData.services || [])];
        newServices[index] = { ...newServices[index], [field]: value };
        setProfileData({ ...profileData, services: newServices });
    };

    const addService = () => {
        setProfileData({
            ...profileData,
            services: [...(profileData.services || []), { name: "", price: "" }]
        });
    };

    const removeService = (index: number) => {
        const newServices = (profileData.services || []).filter((_, i) => i !== index);
        setProfileData({ ...profileData, services: newServices });
    };

    if (loading) return <div>Loading...</div>;

    return (
        <div className={styles.pageContainer}>
            {/* Fixed Sidebar */}
            <aside className={`${styles.fixedSidebar} ${menuHidden ? styles.hidden : ''}`}>
                <div className={styles.sidebarHeader}>
                    <Link href="/contractor/dashboard" className={styles.backButton}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        Nuloo
                    </Link>
                    <div className={styles.companyName}>{profileData.companyName || "Your Company"}</div>
                </div>

                <nav className={styles.sidebarNav}>
                    <Link href="/contractor/dashboard" className={styles.navLink}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="3" y="3" width="7" height="7" />
                            <rect x="14" y="3" width="7" height="7" />
                            <rect x="14" y="14" width="7" height="7" />
                            <rect x="3" y="14" width="7" height="7" />
                        </svg>
                        Dashboard
                    </Link>
                    <Link href="/contractor/inbox" className={styles.navLink}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                            <polyline points="22,6 12,13 2,6" />
                        </svg>
                        Inbox
                    </Link>
                    <Link href="/contractor/profile-editor" className={`${styles.navLink} ${styles.active}`}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                            <circle cx="12" cy="7" r="4" />
                        </svg>
                        Profile Editor
                    </Link>
                    <Link href="/contractor/projects" className={styles.navLink}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="3" y="3" width="18" height="18" rx="2" />
                            <circle cx="8.5" cy="8.5" r="1.5" />
                            <path d="M21 15l-5-5L5 21" />
                        </svg>
                        Previous Projects
                    </Link>
                    <Link href="/contractor/documents" className={styles.navLink}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                        </svg>
                        Documents
                    </Link>
                    <Link href="/contractor/settings" className={styles.navLink}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.72v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                            <circle cx="12" cy="12" r="3" />
                        </svg>
                        Settings
                    </Link>
                </nav>
            </aside>

            {/* Toggle Menu Button */}
            <button
                className={styles.menuToggle}
                onClick={() => setMenuHidden(!menuHidden)}
                style={{ left: menuHidden ? '1rem' : '270px' }}
            >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    {menuHidden ? (
                        <path d="M3 12h18M3 6h18M3 18h18" />
                    ) : (
                        <path d="M18 6L6 18M6 6l12 12" />
                    )}
                </svg>
            </button>

            {/* Main Content */}
            <div className={`${styles.mainContent} ${menuHidden ? styles.fullWidth : ''}`}>
                <div className={styles.editorContainer}>
                    <div className={styles.editorSidebar}>
                        <h2 className={styles.sidebarTitle}>Customize Your Page</h2>
                        <p className={styles.sidebarSubtitle}>Design your public profile</p>

                        <div className={styles.tabs}>
                            <button
                                className={`${styles.tab} ${activeTab === 'colors' ? styles.activeTab : ''}`}
                                onClick={() => setActiveTab('colors')}
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <circle cx="12" cy="12" r="10" />
                                    <path d="M12 2a7 7 0 0 0 0 14" />
                                </svg>
                                Colors
                            </button>
                            <button
                                className={`${styles.tab} ${activeTab === 'text' ? styles.activeTab : ''}`}
                                onClick={() => setActiveTab('text')}
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <polyline points="4 7 4 4 20 4 20 7" />
                                    <line x1="9" y1="20" x2="15" y2="20" />
                                    <line x1="12" y1="4" x2="12" y2="20" />
                                </svg>
                                Text
                            </button>
                        </div>

                        {activeTab === 'colors' && (
                            <div className={styles.colorSettings}>
                                <div className={styles.colorField}>
                                    <label>Primary Color</label>
                                    <div className={styles.colorInputGroup}>
                                        <input
                                            type="color"
                                            value={profileData.colors?.primary || "#111F37"}
                                            onChange={(e) => setProfileData({
                                                ...profileData,
                                                colors: { ...profileData.colors!, primary: e.target.value }
                                            })}
                                            className={styles.colorPicker}
                                        />
                                        <input
                                            type="text"
                                            value={profileData.colors?.primary || "#111F37"}
                                            onChange={(e) => setProfileData({
                                                ...profileData,
                                                colors: { ...profileData.colors!, primary: e.target.value }
                                            })}
                                            className={styles.colorInput}
                                        />
                                    </div>
                                </div>

                                <div className={styles.colorField}>
                                    <label>Accent Color</label>
                                    <div className={styles.colorInputGroup}>
                                        <input
                                            type="color"
                                            value={profileData.colors?.accent || "#D4AF37"}
                                            onChange={(e) => setProfileData({
                                                ...profileData,
                                                colors: { ...profileData.colors!, accent: e.target.value }
                                            })}
                                            className={styles.colorPicker}
                                        />
                                        <input
                                            type="text"
                                            value={profileData.colors?.accent || "#D4AF37"}
                                            onChange={(e) => setProfileData({
                                                ...profileData,
                                                colors: { ...profileData.colors!, accent: e.target.value }
                                            })}
                                            className={styles.colorInput}
                                        />
                                    </div>
                                </div>

                                <div className={styles.colorField}>
                                    <label>Background Color</label>
                                    <div className={styles.colorInputGroup}>
                                        <input
                                            type="color"
                                            value={profileData.colors?.background || "#FFFFFF"}
                                            onChange={(e) => setProfileData({
                                                ...profileData,
                                                colors: { ...profileData.colors!, background: e.target.value }
                                            })}
                                            className={styles.colorPicker}
                                        />
                                        <input
                                            type="text"
                                            value={profileData.colors?.background || "#FFFFFF"}
                                            onChange={(e) => setProfileData({
                                                ...profileData,
                                                colors: { ...profileData.colors!, background: e.target.value }
                                            })}
                                            className={styles.colorInput}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'text' && (
                            <div className={styles.textSettings}>
                                <div className={styles.formGroup}>
                                    <label>Company Name</label>
                                    <input
                                        type="text"
                                        value={profileData.companyName}
                                        onChange={(e) => setProfileData({ ...profileData, companyName: e.target.value })}
                                        className={styles.input}
                                    />
                                </div>

                                <div className={styles.formGroup}>
                                    <label>Specialty</label>
                                    <input
                                        type="text"
                                        value={profileData.specialty}
                                        onChange={(e) => setProfileData({ ...profileData, specialty: e.target.value })}
                                        className={styles.input}
                                    />
                                </div>

                                <div className={styles.formGroup}>
                                    <label>Location</label>
                                    <input
                                        type="text"
                                        value={profileData.location}
                                        onChange={(e) => setProfileData({ ...profileData, location: e.target.value })}
                                        className={styles.input}
                                    />
                                </div>

                                <div className={styles.formGroup}>
                                    <label>Description</label>
                                    <textarea
                                        value={profileData.description}
                                        onChange={(e) => setProfileData({ ...profileData, description: e.target.value })}
                                        className={styles.textarea}
                                        rows={4}
                                    />
                                </div>

                                <div className={styles.formGroup}>
                                    <label>Services</label>
                                    {profileData.services?.map((service, index) => (
                                        <div key={index} className={styles.serviceRow}>
                                            <input
                                                type="text"
                                                value={service.name}
                                                onChange={(e) => updateService(index, 'name', e.target.value)}
                                                placeholder="Service name"
                                                className={styles.input}
                                            />
                                            <input
                                                type="text"
                                                value={service.price}
                                                onChange={(e) => updateService(index, 'price', e.target.value)}
                                                placeholder="Price"
                                                className={styles.input}
                                                style={{ width: '120px' }}
                                            />
                                            <button
                                                onClick={() => removeService(index)}
                                                className={styles.removeBtn}
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ))}
                                    <button onClick={addService} className="btn btn-outline" style={{ marginTop: '0.5rem' }}>
                                        + Add Service
                                    </button>
                                </div>
                            </div>
                        )}

                        <button
                            onClick={handleSave}
                            className="btn btn-primary"
                            disabled={saving}
                            style={{ width: '100%', marginTop: '2rem' }}
                        >
                            {saving ? "Saving..." : "Save Changes"}
                        </button>
                    </div>

                    <div className={styles.previewPanel}>
                        <div className={styles.previewHeader}>
                            <h3>Live Preview <span className={styles.autoUpdate}>● Auto-updating</span></h3>
                            <p style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>Click text to edit</p>
                        </div>

                        <div
                            className={styles.preview}
                            style={{
                                backgroundColor: profileData.colors?.background || '#FFFFFF'
                            }}
                        >
                            {/* Profile Card */}
                            <div
                                className={styles.previewCard}
                                style={{ backgroundColor: profileData.colors?.primary || '#0F172A' }}
                            >
                                <div className={styles.previewAvatar}>
                                    {profileData.profileImage ? (
                                        <img src={profileData.profileImage} alt="Profile" />
                                    ) : (
                                        <div className={styles.avatarPlaceholder}>
                                            {profileData.companyName?.[0] || 'U'}
                                        </div>
                                    )}
                                    <label className={styles.uploadAvatarBtn}>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                                            <circle cx="12" cy="13" r="4" />
                                        </svg>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleImageUpload}
                                            style={{ display: 'none' }}
                                        />
                                    </label>
                                </div>

                                <h2
                                    className={styles.previewName}
                                    contentEditable
                                    suppressContentEditableWarning
                                    onBlur={(e) => setProfileData({ ...profileData, companyName: e.currentTarget.textContent || '' })}
                                >
                                    {profileData.companyName || "Your Company Name"}
                                </h2>

                                <div className={styles.previewLocation} style={{ color: 'rgba(255,255,255,0.7)' }}>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                                        <circle cx="12" cy="10" r="3" />
                                    </svg>
                                    <span
                                        contentEditable
                                        suppressContentEditableWarning
                                        onBlur={(e) => setProfileData({ ...profileData, location: e.currentTarget.textContent || '' })}
                                    >
                                        {profileData.location || "Location"}
                                    </span>
                                </div>

                                <div className={styles.previewRating}>
                                    <span style={{ color: profileData.colors?.accent || '#FBBF24' }}>
                                        ★ {profileData.stats?.rating || 4.8}
                                    </span>
                                    <span style={{ color: 'rgba(255,255,255,0.7)' }}>
                                        ({profileData.stats?.reviewCount || 0} reviews)
                                    </span>
                                </div>

                                <button
                                    className={styles.previewBookBtn}
                                    style={{ backgroundColor: profileData.colors?.accent || '#FBBF24' }}
                                >
                                    Book Appointment
                                </button>
                            </div>

                            {/* Overview Section */}
                            <div className={styles.previewSection}>
                                <h3 className={styles.previewSectionTitle}>Overview</h3>
                                <p
                                    className={styles.previewText}
                                    contentEditable
                                    suppressContentEditableWarning
                                    onBlur={(e) => setProfileData({ ...profileData, description: e.currentTarget.textContent || '' })}
                                >
                                    {profileData.description || "Click to add your description..."}
                                </p>

                                <div className={styles.previewStats}>
                                    <div>
                                        <strong style={{ color: profileData.colors?.accent }}>
                                            {profileData.stats?.projects || 0}
                                        </strong>
                                        <span>Projects</span>
                                    </div>
                                    <div>
                                        <strong style={{ color: profileData.colors?.accent }}>
                                            {profileData.stats?.years || 0}
                                        </strong>
                                        <span>Years</span>
                                    </div>
                                </div>
                            </div>

                            {/* Services Section */}
                            {profileData.services && profileData.services.length > 0 && (
                                <div className={styles.previewSection}>
                                    <h3 className={styles.previewSectionTitle}>Services & Fees</h3>
                                    <div className={styles.previewServices}>
                                        {profileData.services.map((service, index) => (
                                            <div key={index} className={styles.previewServiceItem}>
                                                <span>{service.name}</span>
                                                <span style={{ color: 'var(--muted)' }}>{service.price}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
