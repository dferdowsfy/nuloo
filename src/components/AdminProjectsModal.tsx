"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { collection, query, where, getDocs, addDoc, deleteDoc, doc, serverTimestamp } from "firebase/firestore";
import { db, storage } from "@/lib/firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import styles from "./AdminProjectsModal.module.css";

interface Project {
    id: string;
    contractorId: string;
    title: string;
    description: string;
    beforeUrl: string;
    afterUrl: string;
    createdAt: any;
}

interface Props {
    contractorId: string;
    onClose: () => void;
}

export default function AdminProjectsModal({ contractorId, onClose }: Props) {
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [beforeFile, setBeforeFile] = useState<File | null>(null);
    const [afterFile, setAfterFile] = useState<File | null>(null);

    // Fetch existing projects for this contractor
    useEffect(() => {
        const fetch = async () => {
            try {
                const q = query(collection(db, "projects"), where("contractorId", "==", contractorId));
                const snap = await getDocs(q);
                const data = snap.docs.map(d => ({ id: d.id, ...d.data() })) as Project[];
                setProjects(data);
            } catch (e) {
                console.error("Error loading projects", e);
            } finally {
                setLoading(false);
            }
        };
        fetch();
    }, [contractorId]);

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title || !beforeFile || !afterFile) {
            alert("Title and both images are required");
            return;
        }
        try {
            // upload before image
            const beforeRef = ref(storage, `projects/${contractorId}/${Date.now()}_before`);
            await uploadBytes(beforeRef, beforeFile);
            const beforeUrl = await getDownloadURL(beforeRef);

            // upload after image
            const afterRef = ref(storage, `projects/${contractorId}/${Date.now()}_after`);
            await uploadBytes(afterRef, afterFile);
            const afterUrl = await getDownloadURL(afterRef);

            const docRef = await addDoc(collection(db, "projects"), {
                contractorId,
                title,
                description,
                beforeUrl,
                afterUrl,
                createdAt: serverTimestamp(),
            });

            setProjects(prev => [...prev, { id: docRef.id, contractorId, title, description, beforeUrl, afterUrl, createdAt: null }]);
            setTitle("");
            setDescription("");
            setBeforeFile(null);
            setAfterFile(null);
        } catch (err) {
            console.error("Error adding project", err);
            alert("Failed to add project");
        }
    };

    const handleDelete = async (projectId: string) => {
        if (!confirm("Delete this project?")) return;
        try {
            await deleteDoc(doc(db, "projects", projectId));
            setProjects(prev => prev.filter(p => p.id !== projectId));
        } catch (e) {
            console.error("Delete error", e);
        }
    };

    return (
        <div className={styles.overlay}>
            <div className={styles.modal}>
                <h2>Projects for Contractor {contractorId}</h2>
                <button className={styles.closeBtn} onClick={onClose}>✕</button>

                {loading ? (
                    <p>Loading...</p>
                ) : (
                    <div className={styles.projectsList}>
                        {projects.map(p => (
                            <div key={p.id} className={styles.projectCard}>
                                <h3>{p.title}</h3>
                                <p>{p.description}</p>
                                <div className={styles.images}>
                                    <div>
                                        <span>Before</span>
                                        <Image src={p.beforeUrl} alt="before" width={200} height={150} className={styles.img} />
                                    </div>
                                    <div>
                                        <span>After</span>
                                        <Image src={p.afterUrl} alt="after" width={200} height={150} className={styles.img} />
                                    </div>
                                </div>
                                <button className={styles.deleteBtn} onClick={() => handleDelete(p.id)}>Delete</button>
                            </div>
                        ))}
                    </div>
                )}

                <hr />
                <h3>Add New Project</h3>
                <form onSubmit={handleAdd} className={styles.form}>
                    <input
                        type="text"
                        placeholder="Project title"
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                        required
                    />
                    <textarea
                        placeholder="Description (optional)"
                        value={description}
                        onChange={e => setDescription(e.target.value)}
                    />
                    <label>
                        Before Image
                        <input type="file" accept="image/*" onChange={e => setBeforeFile(e.target.files?.[0] || null)} required />
                    </label>
                    <label>
                        After Image
                        <input type="file" accept="image/*" onChange={e => setAfterFile(e.target.files?.[0] || null)} required />
                    </label>
                    <button type="submit" className="btn btn-primary">Add Project</button>
                </form>
            </div>
        </div>
    );
}
