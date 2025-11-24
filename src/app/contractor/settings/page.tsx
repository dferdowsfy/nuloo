"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, updatePassword } from "firebase/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { auth, db, storage } from "@/lib/firebase";
import SidebarLayout from "@/components/SidebarLayout";
import Image from "next/image";
import styles from "../dashboard/page.module.css";

export default function SettingsPage() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [contractor, setContractor] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string>("");

    const [formData, setFormData] = useState({
        companyName: "",
        specialty: "",
        description: "",
        yearsExperience: 0,
    });

    const [passwordData, setPasswordData] = useState({
        newPassword: "",
        confirmPassword: "",
    });

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (!currentUser) {
                router.push("/login");
                return;
            }

            setUser(currentUser);

            const contractorDoc = await getDoc(doc(db, "contractors", currentUser.uid));
            if (contractorDoc.exists()) {
                const data = contractorDoc.data();
                setContractor(data);
                setFormData({
                    companyName: data.companyName || "",
                    specialty: data.specialty || "",
                    description: data.description || "",
                    yearsExperience: data.stats?.years || 0,
                });
                if (data.profileImage) {
                    setImagePreview(data.profileImage);
                }
            }
        });

        return () => unsubscribe();
    }, [router]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            let imageUrl = contractor?.profileImage || "";

            if (imageFile) {
                const storageRef = ref(storage, `contractors/${user.uid}/profile.jpg`);
                await uploadBytes(storageRef, imageFile);
                imageUrl = await getDownloadURL(storageRef);
            }

            await updateDoc(doc(db, "contractors", user.uid), {
                companyName: formData.companyName,
                specialty: formData.specialty,
                description: formData.description,
                profileImage: imageUrl,
                "stats.years": formData.yearsExperience,
            });

            alert("Profile updated successfully!");
            setLoading(false);
        } catch (error) {
            console.error("Error updating profile:", error);
            alert("Failed to update profile");
            setLoading(false);
        }
    };

    const handlePasswordUpdate = async (e: React.FormEvent) => {
        e.preventDefault();

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            alert("Passwords don't match!");
            return;
        }

        if (passwordData.newPassword.length < 6) {
            alert("Password must be at least 6 characters");
            return;
        }

        try {
            if (user) {
                await updatePassword(user, passwordData.newPassword);
                alert("Password updated successfully!");
                setPasswordData({ newPassword: "", confirmPassword: "" });
            }
        } catch (error) {
            console.error("Error updating password:", error);
            alert("Failed to update password. You may need to log out and log back in.");
        }
    };

    if (!user || !contractor) return <div>Loading...</div>;

    return (
        <SidebarLayout>
            <div className={styles.header}>
                <h1 className={styles.pageTitle}>Settings</h1>
                <p style={{ color: 'var(--muted)', marginTop: '0.5rem' }}>
                    Manage your profile and account settings
                </p>
            </div>

            {/* Profile Settings */}
            <div className={styles.section}>
                <h2 className={styles.sectionTitle}>Profile Information</h2>
                <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                            Profile Image
                        </label>
                        {imagePreview && (
                            <div style={{ marginBottom: '1rem' }}>
                                <Image src={imagePreview} alt="Profile" width={120} height={120} style={{ borderRadius: '50%', objectFit: 'cover' }} />
                            </div>
                        )}
                        <label style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: '0.75rem 1.5rem',
                            background: '#E07A5F',
                            color: 'white',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontWeight: '500'
                        }}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <rect x="3" y="3" width="18" height="18" rx="2" />
                                <circle cx="8.5" cy="8.5" r="1.5" />
                                <path d="M21 15l-5-5L5 21" />
                            </svg>
                            Change Photo
                            <input type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
                        </label>
                    </div>

                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                            Company Name
                        </label>
                        <input
                            type="text"
                            name="companyName"
                            value={formData.companyName}
                            onChange={handleChange}
                            required
                            style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px' }}
                        />
                    </div>

                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                            Specialty
                        </label>
                        <select
                            name="specialty"
                            value={formData.specialty}
                            onChange={handleChange}
                            style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px' }}
                        >
                            <option>General Contractor</option>
                            <option>Plumbing</option>
                            <option>Electrical</option>
                            <option>Landscaping</option>
                            <option>Kitchens</option>
                            <option>Bathrooms</option>
                            <option>GC</option>
                            <option>Plumbing</option>
                            <option>Cleaning</option>
                            <option>Staging</option>
                            <option>Well</option>
                            <option>Septic</option>
                            <option>Roofer</option>
                            <option>Electric</option>
                            <option>Radon Test / Remediation</option>
                            <option>Termite</option>
                            <option>Concrete</option>
                            <option>Landscapers</option>
                            <option>Siding</option>
                            <option>Stone</option>
                            <option>Hardscape</option>
                            <option>Decks / Patios</option>
                            <option>Bathrooms</option>
                            <option>Kitchens</option>
                            <option>Floors</option>
                            <option>Paint</option>
                            <option>Windows</option>
                            <option>Powerwashing</option>
                            <option>Gutters</option>
                            <option>HVAC</option>
                            <option>Hot Water Heater</option>
                            <option>Foundation</option>
                            <option>Moving Companies</option>
                            <option>Junk Removal</option>
                            <option>Photography</option>
                        </select>
                    </div>

                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                            Years of Experience: {formData.yearsExperience}
                        </label>
                        <input
                            type="range"
                            name="yearsExperience"
                            min="0"
                            max="50"
                            value={formData.yearsExperience}
                            onChange={handleChange}
                            style={{
                                width: '100%',
                                height: '8px',
                                borderRadius: '5px',
                                background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${(Number(formData.yearsExperience) / 50) * 100}%, #ddd ${(Number(formData.yearsExperience) / 50) * 100}%, #ddd 100%)`,
                                outline: 'none',
                                WebkitAppearance: 'none'
                            }}
                        />
                    </div>

                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                            Description
                        </label>
                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            required
                            rows={4}
                            style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px', fontFamily: 'inherit' }}
                        />
                    </div>

                    <button type="submit" className="btn btn-primary" disabled={loading}>
                        {loading ? "Saving..." : "Save Changes"}
                    </button>
                </form>
            </div>

            {/* Password Settings */}
            <div className={styles.section}>
                <h2 className={styles.sectionTitle}>Change Password</h2>
                <form onSubmit={handlePasswordUpdate}>
                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                            New Password
                        </label>
                        <input
                            type="password"
                            name="newPassword"
                            value={passwordData.newPassword}
                            onChange={handlePasswordChange}
                            required
                            minLength={6}
                            style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px' }}
                        />
                    </div>

                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                            Confirm Password
                        </label>
                        <input
                            type="password"
                            name="confirmPassword"
                            value={passwordData.confirmPassword}
                            onChange={handlePasswordChange}
                            required
                            minLength={6}
                            style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px' }}
                        />
                    </div>

                    <button type="submit" className="btn btn-outline">
                        Update Password
                    </button>
                </form>
            </div>
        </SidebarLayout>
    );
}
