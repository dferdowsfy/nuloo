"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { collection, addDoc, query, where, onSnapshot, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage, auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import styles from "./BeforeAfterSection.module.css";

interface Project {
    id: string;
    title: string;
    beforeImage: string;
    afterImage: string;
    caption: string;
    contractorId: string;
    createdAt: any;
}

interface BeforeAfterSectionProps {
    contractorId: string;
    isOwner?: boolean;
}

export default function BeforeAfterSection({ contractorId, isOwner = false }: BeforeAfterSectionProps) {
    const [projects, setProjects] = useState<Project[]>([]);
    const [user, setUser] = useState<any>(null);
    const [uploading, setUploading] = useState(false);

    const [newProject, setNewProject] = useState({
        title: "",
        beforeImage: null as File | null,
        afterImage: null as File | null,
        caption: "",
    });

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
        });
        return () => unsubscribeAuth();
    }, []);

    useEffect(() => {
        const q = query(
            collection(db, "projects"),
            where("contractorId", "==", contractorId)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const projectsData: Project[] = [];
            snapshot.forEach((doc) => {
                projectsData.push({ id: doc.id, ...doc.data() } as Project);
            });
            setProjects(projectsData.sort((a, b) => b.createdAt?.seconds - a.createdAt?.seconds));
        });

        return () => unsubscribe();
    }, [contractorId]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'before' | 'after') => {
        if (e.target.files && e.target.files[0]) {
            setNewProject({
                ...newProject,
                [type === 'before' ? 'beforeImage' : 'afterImage']: e.target.files[0]
            });
        }
    };

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newProject.beforeImage || !newProject.afterImage || !user) return;

        setUploading(true);
        try {
            // Upload images
            const beforeRef = ref(storage, `projects/${contractorId}/${Date.now()}_before.jpg`);
            const afterRef = ref(storage, `projects/${contractorId}/${Date.now()}_after.jpg`);

            await uploadBytes(beforeRef, newProject.beforeImage);
            await uploadBytes(afterRef, newProject.afterImage);

            const beforeUrl = await getDownloadURL(beforeRef);
            const afterUrl = await getDownloadURL(afterRef);

            // Save to Firestore
            await addDoc(collection(db, "projects"), {
                title: newProject.title,
                beforeImage: beforeUrl,
                afterImage: afterUrl,
                caption: newProject.caption,
                contractorId: contractorId,
                createdAt: serverTimestamp(),
            });

            // Reset form
            setNewProject({
                title: "",
                beforeImage: null,
                afterImage: null,
                caption: "",
            });

            setUploading(false);
            alert("Project uploaded successfully!");
        } catch (error) {
            console.error("Error uploading project:", error);
            setUploading(false);
            alert("Failed to upload project");
        }
    };

    return (
        <section className={styles.beforeAfterSection}>
            <h2 className={styles.sectionTitle}>Previous Projects</h2>

            <div className={styles.projectsGrid}>
                {projects.map((project) => (
                    <div key={project.id} className={styles.projectCard}>
                        <h3 className={styles.projectTitle}>{project.title}</h3>

                        <div className={styles.beforeAfterContainer}>
                            <div className={styles.imageBox}>
                                <div className={styles.imageLabel}>Before</div>
                                <div className={styles.imageWrapper}>
                                    <Image
                                        src={project.beforeImage}
                                        alt="Before"
                                        fill
                                        className={styles.projectImage}
                                    />
                                </div>
                            </div>

                            <div className={styles.imageBox}>
                                <div className={styles.imageLabel}>After</div>
                                <div className={styles.imageWrapper}>
                                    <Image
                                        src={project.afterImage}
                                        alt="After"
                                        fill
                                        className={styles.projectImage}
                                    />
                                </div>
                            </div>
                        </div>

                        {project.caption && (
                            <div className={styles.caption}>{project.caption}</div>
                        )}
                    </div>
                ))}
            </div>

            {isOwner && user && user.uid === contractorId && (
                <div className={styles.uploadSection}>
                    <h3 className={styles.uploadTitle}>Add New Project</h3>
                    <form onSubmit={handleUpload}>
                        <div style={{ marginBottom: '1rem' }}>
                            <label className={styles.uploadLabel}>Project Title</label>
                            <input
                                type="text"
                                className={styles.captionInput}
                                value={newProject.title}
                                onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
                                required
                                placeholder="e.g., Modern Kitchen Renovation"
                            />
                        </div>

                        <div className={styles.uploadGrid}>
                            <div className={styles.uploadBox}>
                                <label className={styles.uploadLabel}>Before Photo</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <label className="btn btn-outline" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                            <polyline points="17 8 12 3 7 8" />
                                            <line x1="12" y1="3" x2="12" y2="15" />
                                        </svg>
                                        Choose File
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className={styles.fileInput}
                                            onChange={(e) => handleFileChange(e, 'before')}
                                            required
                                            style={{ display: 'none' }}
                                        />
                                    </label>
                                    <span style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                                        {newProject.beforeImage ? newProject.beforeImage.name : "No file chosen"}
                                    </span>
                                </div>
                            </div>

                            <div className={styles.uploadBox}>
                                <label className={styles.uploadLabel}>After Photo</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <label className="btn btn-outline" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                            <polyline points="17 8 12 3 7 8" />
                                            <line x1="12" y1="3" x2="12" y2="15" />
                                        </svg>
                                        Choose File
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className={styles.fileInput}
                                            onChange={(e) => handleFileChange(e, 'after')}
                                            required
                                            style={{ display: 'none' }}
                                        />
                                    </label>
                                    <span style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                                        {newProject.afterImage ? newProject.afterImage.name : "No file chosen"}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div style={{ marginTop: '1rem' }}>
                            <label className={styles.uploadLabel}>Caption</label>
                            <textarea
                                className={styles.captionInput}
                                value={newProject.caption}
                                onChange={(e) => setNewProject({ ...newProject, caption: e.target.value })}
                                placeholder="Describe the project transformation..."
                                rows={3}
                            />
                        </div>

                        <button
                            type="submit"
                            className={`btn btn-primary ${styles.uploadBtn}`}
                            disabled={uploading}
                        >
                            {uploading ? "Uploading..." : "Add Project"}
                        </button>
                    </form>
                </div>
            )}
        </section>
    );
}
