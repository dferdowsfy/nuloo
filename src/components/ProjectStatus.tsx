"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import {
    collection,
    addDoc,
    query,
    where,
    onSnapshot,
    serverTimestamp,
    updateDoc,
    doc
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage, auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import styles from "./ProjectStatus.module.css";

interface InvoiceItem {
    description: string;
    quantity: number;
    rate: number;
    amount: number;
}

interface ClientProject {
    id: string;
    title: string;
    clientId: string;
    clientName: string;
    contractorId: string;
    status: 'pending' | 'inProgress' | 'completed';
    quote?: string;
    contract?: string;
    statusPhotos: string[];
    invoice?: {
        items: InvoiceItem[];
        total: number;
    };
    createdAt: any;
}

interface ProjectStatusProps {
    contractorId: string;
    isOwner?: boolean;
}

export default function ProjectStatus({ contractorId, isOwner = false }: ProjectStatusProps) {
    const [user, setUser] = useState<any>(null);
    const [projects, setProjects] = useState<ClientProject[]>([]);
    const [uploading, setUploading] = useState(false);
    const [selectedProject, setSelectedProject] = useState<string | null>(null);

    const [newDocument, setNewDocument] = useState({
        type: 'quote' as 'quote' | 'contract' | 'photo',
        file: null as File | null,
    });

    const [invoiceItems, setInvoiceItems] = useState<InvoiceItem[]>([
        { description: '', quantity: 1, rate: 0, amount: 0 }
    ]);

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
        });
        return () => unsubscribeAuth();
    }, []);

    useEffect(() => {
        if (!user) return;

        let q;
        if (isOwner && user.uid === contractorId) {
            // Contractor sees all their projects
            q = query(
                collection(db, "clientProjects"),
                where("contractorId", "==", contractorId)
            );
        } else {
            // Client sees only their projects
            q = query(
                collection(db, "clientProjects"),
                where("clientId", "==", user.uid),
                where("contractorId", "==", contractorId)
            );
        }

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const projectsData: ClientProject[] = [];
            snapshot.forEach((doc) => {
                projectsData.push({ id: doc.id, ...doc.data() } as ClientProject);
            });
            setProjects(projectsData);
        });

        return () => unsubscribe();
    }, [user, contractorId, isOwner]);

    const handleDocumentUpload = async (projectId: string) => {
        if (!newDocument.file || !user) return;

        setUploading(true);
        try {
            const storageRef = ref(
                storage,
                `projects/${projectId}/${newDocument.type}_${Date.now()}.pdf`
            );
            await uploadBytes(storageRef, newDocument.file);
            const url = await getDownloadURL(storageRef);

            const projectRef = doc(db, "clientProjects", projectId);
            if (newDocument.type === 'photo') {
                const project = projects.find(p => p.id === projectId);
                await updateDoc(projectRef, {
                    statusPhotos: [...(project?.statusPhotos || []), url]
                });
            } else {
                await updateDoc(projectRef, {
                    [newDocument.type]: url
                });
            }

            setNewDocument({ type: 'quote', file: null });
            setUploading(false);
            alert("Document uploaded successfully!");
        } catch (error) {
            console.error("Error uploading:", error);
            setUploading(false);
            alert("Failed to upload document");
        }
    };

    const calculateInvoiceTotal = () => {
        return invoiceItems.reduce((sum, item) => sum + item.amount, 0);
    };

    const addInvoiceItem = () => {
        setInvoiceItems([...invoiceItems, { description: '', quantity: 1, rate: 0, amount: 0 }]);
    };

    const updateInvoiceItem = (index: number, field: keyof InvoiceItem, value: any) => {
        const newItems = [...invoiceItems];
        newItems[index] = { ...newItems[index], [field]: value };

        if (field === 'quantity' || field === 'rate') {
            newItems[index].amount = newItems[index].quantity * newItems[index].rate;
        }

        setInvoiceItems(newItems);
    };

    const saveInvoice = async (projectId: string) => {
        try {
            const projectRef = doc(db, "clientProjects", projectId);
            await updateDoc(projectRef, {
                invoice: {
                    items: invoiceItems,
                    total: calculateInvoiceTotal()
                }
            });
            alert("Invoice saved!");
        } catch (error) {
            console.error("Error saving invoice:", error);
            alert("Failed to save invoice");
        }
    };

    const downloadInvoice = (project: ClientProject) => {
        if (!project.invoice) return;

        const invoiceText = `
INVOICE
=======

Project: ${project.title}
Client: ${project.clientName}
Date: ${new Date().toLocaleDateString()}

ITEMS:
${project.invoice.items.map(item =>
            `${item.description} - Qty: ${item.quantity} x $${item.rate} = $${item.amount}`
        ).join('\n')}

TOTAL: $${project.invoice.total.toFixed(2)}
    `;

        const blob = new Blob([invoiceText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice_${project.title.replace(/\s+/g, '_')}.txt`;
        a.click();
    };

    if (!user) {
        return (
            <section className={styles.projectStatus}>
                <p>Please log in to view project status.</p>
            </section>
        );
    }

    return (
        <section className={styles.projectStatus}>
            <h2 className={styles.sectionTitle}>
                {isOwner ? "Client Projects" : "My Projects"}
            </h2>

            <div className={styles.clientProjectsGrid}>
                {projects.map((project) => (
                    <div key={project.id} className={styles.clientProject}>
                        <div className={styles.projectHeader}>
                            <div className={styles.projectInfo}>
                                <h3>{project.title}</h3>
                                <p className={styles.clientName}>Client: {project.clientName}</p>
                            </div>
                            <span className={`${styles.statusBadge} ${styles[project.status]}`}>
                                {project.status}
                            </span>
                        </div>

                        {/* Documents Section */}
                        <div className={styles.documentsSection}>
                            <h4>Documents</h4>
                            <div className={styles.documentsGrid}>
                                {project.quote && (
                                    <div className={styles.documentCard}>
                                        <div className={styles.documentIcon}>📄</div>
                                        <div className={styles.documentName}>Quote</div>
                                        <a href={project.quote} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                                            View
                                        </a>
                                    </div>
                                )}
                                {project.contract && (
                                    <div className={styles.documentCard}>
                                        <div className={styles.documentIcon}>📋</div>
                                        <div className={styles.documentName}>Contract</div>
                                        <a href={project.contract} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                                            View
                                        </a>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Status Photos */}
                        {project.statusPhotos && project.statusPhotos.length > 0 && (
                            <div className={styles.photosSection}>
                                <h4>Progress Photos</h4>
                                <div className={styles.photosGrid}>
                                    {project.statusPhotos.map((photo, idx) => (
                                        <div key={idx} className={styles.photoCard}>
                                            <Image src={photo} alt={`Progress ${idx + 1}`} fill className={styles.photoImage} />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Upload Form (Contractor Only) */}
                        {isOwner && user.uid === contractorId && (
                            <div className={styles.uploadForm}>
                                <h4>Upload Documents</h4>
                                <div className={styles.formGroup}>
                                    <label className={styles.label}>Document Type</label>
                                    <select
                                        className={styles.input}
                                        value={newDocument.type}
                                        onChange={(e) => setNewDocument({ ...newDocument, type: e.target.value as any })}
                                    >
                                        <option value="quote">Quote</option>
                                        <option value="contract">Contract</option>
                                        <option value="photo">Progress Photo</option>
                                    </select>
                                </div>
                                <div className={styles.formGroup}>
                                    <label className={styles.label}>File</label>
                                    <input
                                        type="file"
                                        className={`${styles.input} ${styles.fileInput}`}
                                        onChange={(e) => setNewDocument({ ...newDocument, file: e.target.files?.[0] || null })}
                                    />
                                </div>
                                <button
                                    className="btn btn-primary"
                                    onClick={() => handleDocumentUpload(project.id)}
                                    disabled={!newDocument.file || uploading}
                                >
                                    {uploading ? "Uploading..." : "Upload"}
                                </button>
                            </div>
                        )}

                        {/* Invoice Section */}
                        {isOwner && user.uid === contractorId && (
                            <div className={styles.invoiceSection}>
                                <div className={styles.invoiceHeader}>
                                    <h4 className={styles.invoiceTitle}>Invoice</h4>
                                    {project.invoice && (
                                        <button className="btn btn-outline" onClick={() => downloadInvoice(project)}>
                                            Download Invoice
                                        </button>
                                    )}
                                </div>

                                <table className={styles.invoiceTable}>
                                    <thead>
                                        <tr>
                                            <th>Description</th>
                                            <th>Qty</th>
                                            <th>Rate</th>
                                            <th>Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(project.invoice?.items || invoiceItems).map((item, idx) => (
                                            <tr key={idx}>
                                                <td>
                                                    {project.invoice ? (
                                                        item.description
                                                    ) : (
                                                        <input
                                                            type="text"
                                                            className={styles.input}
                                                            value={item.description}
                                                            onChange={(e) => updateInvoiceItem(idx, 'description', e.target.value)}
                                                            placeholder="Item description"
                                                        />
                                                    )}
                                                </td>
                                                <td>
                                                    {project.invoice ? (
                                                        item.quantity
                                                    ) : (
                                                        <input
                                                            type="number"
                                                            className={styles.input}
                                                            value={item.quantity}
                                                            onChange={(e) => updateInvoiceItem(idx, 'quantity', parseFloat(e.target.value))}
                                                            style={{ width: '80px' }}
                                                        />
                                                    )}
                                                </td>
                                                <td>
                                                    {project.invoice ? (
                                                        `$${item.rate}`
                                                    ) : (
                                                        <input
                                                            type="number"
                                                            className={styles.input}
                                                            value={item.rate}
                                                            onChange={(e) => updateInvoiceItem(idx, 'rate', parseFloat(e.target.value))}
                                                            style={{ width: '100px' }}
                                                        />
                                                    )}
                                                </td>
                                                <td>${item.amount.toFixed(2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>

                                <div className={styles.invoiceTotal}>
                                    Total: ${(project.invoice?.total || calculateInvoiceTotal()).toFixed(2)}
                                </div>

                                {!project.invoice && (
                                    <div className={styles.invoiceActions}>
                                        <button className="btn btn-outline" onClick={addInvoiceItem}>
                                            Add Item
                                        </button>
                                        <button className="btn btn-primary" onClick={() => saveInvoice(project.id)}>
                                            Save Invoice
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Client View of Invoice */}
                        {!isOwner && project.invoice && (
                            <div className={styles.invoiceSection}>
                                <div className={styles.invoiceHeader}>
                                    <h4 className={styles.invoiceTitle}>Invoice</h4>
                                    <button className="btn btn-outline" onClick={() => downloadInvoice(project)}>
                                        Download
                                    </button>
                                </div>

                                <table className={styles.invoiceTable}>
                                    <thead>
                                        <tr>
                                            <th>Description</th>
                                            <th>Qty</th>
                                            <th>Rate</th>
                                            <th>Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {project.invoice.items.map((item, idx) => (
                                            <tr key={idx}>
                                                <td>{item.description}</td>
                                                <td>{item.quantity}</td>
                                                <td>${item.rate}</td>
                                                <td>${item.amount.toFixed(2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>

                                <div className={styles.invoiceTotal}>
                                    Total: ${project.invoice.total.toFixed(2)}
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </section>
    );
}
