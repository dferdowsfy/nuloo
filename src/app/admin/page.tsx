"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { auth, db, storage } from "@/lib/firebase";
import Header from "@/components/Header";
import styles from "./page.module.css";

interface Contractor {
    id: string;
    companyName: string;
    email: string;
    specialty: string;
    description: string;
    profileImage?: string;
    stats?: {
        projects: number;
        rating: number;
        years: number;
    };
}

export default function AdminPanel() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [contractors, setContractors] = useState<Contractor[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingContractor, setEditingContractor] = useState<Contractor | null>(null);

    const [formData, setFormData] = useState({
        companyName: "",
        email: "",
        specialty: "General Contractor",
        description: "",
        yearsExperience: 0,
    });
    const [imageFile, setImageFile] = useState<File | null>(null);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            if (!currentUser) {
                router.push("/login");
            } else {
                setUser(currentUser);
                fetchContractors();
            }
        });
        return () => unsubscribe();
    }, [router]);

    const fetchContractors = async () => {
        try {
            const querySnapshot = await getDocs(collection(db, "contractors"));
            const contractorsData = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as Contractor[];
            setContractors(contractorsData);
            setLoading(false);
        } catch (error) {
            console.error("Error fetching contractors:", error);
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            let imageUrl = editingContractor?.profileImage || "";

            if (imageFile) {
                const contractorId = editingContractor?.id || `temp_${Date.now()}`;
                const storageRef = ref(storage, `contractors/${contractorId}/profile.jpg`);
                await uploadBytes(storageRef, imageFile);
                imageUrl = await getDownloadURL(storageRef);
            }

            const contractorData = {
                companyName: formData.companyName,
                email: formData.email,
                specialty: formData.specialty,
                description: formData.description,
                profileImage: imageUrl,
                stats: {
                    projects: 0,
                    rating: 5.0,
                    years: formData.yearsExperience,
                },
                updatedAt: serverTimestamp(),
            };

            if (editingContractor) {
                await updateDoc(doc(db, "contractors", editingContractor.id), contractorData);
                alert("Contractor updated successfully!");
            } else {
                await addDoc(collection(db, "contractors"), {
                    ...contractorData,
                    createdAt: serverTimestamp(),
                    role: "contractor",
                });
                alert("Contractor added successfully!");
            }

            setShowModal(false);
            resetForm();
            fetchContractors();
        } catch (error) {
            console.error("Error saving contractor:", error);
            alert("Failed to save contractor");
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (contractor: Contractor) => {
        setEditingContractor(contractor);
        setFormData({
            companyName: contractor.companyName,
            email: contractor.email,
            specialty: contractor.specialty,
            description: contractor.description,
            yearsExperience: contractor.stats?.years || 0,
        });
        setShowModal(true);
    };

    const handleDelete = async (contractorId: string) => {
        if (!confirm("Are you sure you want to delete this contractor?")) return;

        try {
            await deleteDoc(doc(db, "contractors", contractorId));
            alert("Contractor deleted successfully!");
            fetchContractors();
        } catch (error) {
            console.error("Error deleting contractor:", error);
            alert("Failed to delete contractor");
        }
    };

    const resetForm = () => {
        setFormData({
            companyName: "",
            email: "",
            specialty: "General Contractor",
            description: "",
            yearsExperience: 0,
        });
        setImageFile(null);
        setEditingContractor(null);
    };

    if (loading && !user) {
        return <div style={{ padding: '4rem', textAlign: 'center' }}>Loading...</div>;
    }

    return (
        <div className={styles.adminContainer}>
            <Header />

            <div className={styles.adminHeader}>
                <h1 className={styles.adminTitle}>Admin Panel</h1>
            </div>

            <div className={styles.adminContent}>
                {/* Stats */}
                <div className={styles.statsGrid}>
                    <div className={styles.statCard}>
                        <div className={styles.statValue}>{contractors.length}</div>
                        <div className={styles.statLabel}>Total Contractors</div>
                    </div>
                    <div className={styles.statCard}>
                        <div className={styles.statValue}>
                            {contractors.filter(c => c.stats?.rating && c.stats.rating >= 4.5).length}
                        </div>
                        <div className={styles.statLabel}>Top Rated (4.5+)</div>
                    </div>
                    <div className={styles.statCard}>
                        <div className={styles.statValue}>
                            {contractors.reduce((sum, c) => sum + (c.stats?.projects || 0), 0)}
                        </div>
                        <div className={styles.statLabel}>Total Projects</div>
                    </div>
                </div>

                {/* Contractors Table */}
                <div className={styles.section}>
                    <div className={styles.sectionHeader}>
                        <h2 className={styles.sectionTitle}>Contractors</h2>
                        <button
                            className="btn btn-primary"
                            onClick={() => {
                                resetForm();
                                setShowModal(true);
                            }}
                        >
                            + Add Contractor
                        </button>
                    </div>

                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Company Name</th>
                                <th>Email</th>
                                <th>Specialty</th>
                                <th>Rating</th>
                                <th>Years</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {contractors.map((contractor) => (
                                <tr key={contractor.id}>
                                    <td>{contractor.companyName}</td>
                                    <td>{contractor.email}</td>
                                    <td>{contractor.specialty}</td>
                                    <td>{contractor.stats?.rating || 5.0}</td>
                                    <td>{contractor.stats?.years || 0}</td>
                                    <td>
                                        <div className={styles.actionButtons}>
                                            <button
                                                className={`${styles.actionButton} ${styles.editButton}`}
                                                onClick={() => handleEdit(contractor)}
                                            >
                                                Edit
                                            </button>
                                            <button
                                                className={`${styles.actionButton} ${styles.deleteButton}`}
                                                onClick={() => handleDelete(contractor.id)}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add/Edit Modal */}
            {showModal && (
                <div className={styles.modal}>
                    <div className={styles.modalContent}>
                        <h2 className={styles.modalTitle}>
                            {editingContractor ? "Edit Contractor" : "Add New Contractor"}
                        </h2>

                        <form onSubmit={handleSubmit}>
                            <div className={styles.formGroup}>
                                <label className={styles.label}>Company Name</label>
                                <input
                                    type="text"
                                    className={styles.input}
                                    value={formData.companyName}
                                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                                    required
                                />
                            </div>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>Email</label>
                                <input
                                    type="email"
                                    className={styles.input}
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    required
                                />
                            </div>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>Specialty</label>
                                <select
                                    className={styles.input}
                                    value={formData.specialty}
                                    onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                                >
                                    <option>General Contractor</option>
                                    <option>Plumbing</option>
                                    <option>Electrical</option>
                                    <option>Landscaping</option>
                                    <option>Kitchens</option>
                                    <option>Bathrooms</option>
                                </select>
                            </div>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>Years of Experience (0-50)</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <input
                                        type="range"
                                        min="0"
                                        max="50"
                                        value={formData.yearsExperience}
                                        onChange={(e) => setFormData({ ...formData, yearsExperience: parseInt(e.target.value) })}
                                        className={styles.input}
                                        required
                                    />
                                    <span>{formData.yearsExperience}</span>
                                </div>
                            </div>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>Description</label>
                                <textarea
                                    className={styles.textarea}
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    required
                                />
                            </div>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>Profile Image</label>
                                <input
                                    type="file"
                                    accept="image/*"
                                    className={styles.input}
                                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                                />
                            </div>

                            <div className={styles.modalActions}>
                                <button type="submit" className="btn btn-primary" disabled={loading}>
                                    {loading ? "Saving..." : editingContractor ? "Update" : "Add"} Contractor
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-outline"
                                    onClick={() => {
                                        setShowModal(false);
                                        resetForm();
                                    }}
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
