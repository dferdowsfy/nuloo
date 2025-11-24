"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import SidebarLayout from "@/components/SidebarLayout";
import { jsPDF } from "jspdf";
import styles from "../dashboard/page.module.css";
import { sendEmail } from "@/lib/email";

type DocumentType = 'quote' | 'contract' | 'invoice';

interface LineItem {
    description: string;
    quantity: number;
    rate: number;
    amount: number;
}

const DEFAULT_CONTRACT_TEMPLATE = `INDEPENDENT CONTRACTOR AGREEMENT

This Agreement is made between:

Client: [CLIENT_NAME]
Email: [CLIENT_EMAIL]

AND

Contractor: [CONTRACTOR_NAME]
Date: [DATE]

1. SERVICES TO BE PERFORMED
The Contractor agrees to perform the following services:
[PROJECT_DESCRIPTION]

2. PAYMENT
The Client agrees to pay the Contractor a total of $[TOTAL_AMOUNT] for the services.
Payment terms: [PAYMENT_TERMS]

3. TIMELINE
The services will be completed by: [VALID_UNTIL]

4. INDEPENDENT CONTRACTOR STATUS
The Contractor is an independent contractor, not an employee of the Client.

5. TERMINATION
Either party may terminate this Agreement with reasonable notice.

________________________
Client Signature

________________________
Contractor Signature`;

export default function DocumentsPage() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [contractorData, setContractorData] = useState<any>(null);
    const [documentType, setDocumentType] = useState<DocumentType>('quote');
    const [loading, setLoading] = useState(false);
    const [sendEmailToClient, setSendEmailToClient] = useState(false);
    const [submitAction, setSubmitAction] = useState<'download' | 'email'>('download');

    const [formData, setFormData] = useState({
        clientName: "",
        clientEmail: "",
        projectDescription: "",
        validUntil: "",
        paymentTerms: "",
    });

    const [lineItems, setLineItems] = useState<LineItem[]>([
        { description: "", quantity: 1, rate: 0, amount: 0 }
    ]);

    const [contractContent, setContractContent] = useState(DEFAULT_CONTRACT_TEMPLATE);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (!currentUser) {
                router.push("/login");
            } else {
                setUser(currentUser);
                // Fetch contractor data for the name
                // For now we'll just use the user's display name or email
            }
        });
        return () => unsubscribe();
    }, [router]);

    const calculateTotal = () => {
        return lineItems.reduce((sum, item) => sum + item.amount, 0);
    };

    // Update contract content when form data changes
    useEffect(() => {
        if (documentType === 'contract') {
            let content = DEFAULT_CONTRACT_TEMPLATE;
            content = content.replace('[CLIENT_NAME]', formData.clientName || '[CLIENT_NAME]');
            content = content.replace('[CLIENT_EMAIL]', formData.clientEmail || '[CLIENT_EMAIL]');
            content = content.replace('[CONTRACTOR_NAME]', user?.displayName || user?.email || 'Contractor');
            content = content.replace('[DATE]', new Date().toLocaleDateString());
            content = content.replace('[PROJECT_DESCRIPTION]', formData.projectDescription || '[PROJECT_DESCRIPTION]');
            content = content.replace('[TOTAL_AMOUNT]', calculateTotal().toFixed(2));
            content = content.replace('[PAYMENT_TERMS]', formData.paymentTerms || '[PAYMENT_TERMS]');
            content = content.replace('[VALID_UNTIL]', formData.validUntil || '[VALID_UNTIL]');
            setContractContent(content);
        }
    }, [formData, lineItems, user, documentType]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const updateLineItem = (index: number, field: keyof LineItem, value: any) => {
        const newItems = [...lineItems];
        newItems[index] = { ...newItems[index], [field]: value };

        if (field === 'quantity' || field === 'rate') {
            newItems[index].amount = newItems[index].quantity * newItems[index].rate;
        }

        setLineItems(newItems);
    };

    const addLineItem = () => {
        setLineItems([...lineItems, { description: "", quantity: 1, rate: 0, amount: 0 }]);
    };

    const generatePDF = () => {
        const doc = new jsPDF();
        const total = calculateTotal();

        if (documentType === 'contract') {
            doc.setFontSize(12);
            const splitText = doc.splitTextToSize(contractContent, 170);
            doc.text(splitText, 20, 20);
        } else {
            // Quote or Invoice
            // Header
            doc.setFontSize(24);
            doc.text(documentType.toUpperCase(), 20, 20);

            // Document Info
            doc.setFontSize(10);
            doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, 35);
            doc.text(`Client: ${formData.clientName}`, 20, 42);
            doc.text(`Email: ${formData.clientEmail}`, 20, 49);

            // Project Description
            doc.setFontSize(12);
            doc.text("Project Description:", 20, 65);
            doc.setFontSize(10);
            const splitDescription = doc.splitTextToSize(formData.projectDescription, 170);
            doc.text(splitDescription, 20, 72);

            // Line Items
            let yPos = 95;
            doc.setFontSize(12);
            doc.text("Items:", 20, yPos);
            yPos += 10;

            doc.setFontSize(10);
            doc.text("Description", 20, yPos);
            doc.text("Qty", 120, yPos);
            doc.text("Rate", 145, yPos);
            doc.text("Amount", 170, yPos);
            yPos += 7;

            lineItems.forEach((item) => {
                doc.text(item.description, 20, yPos);
                doc.text(item.quantity.toString(), 120, yPos);
                doc.text(`$${item.rate.toFixed(2)}`, 145, yPos);
                doc.text(`$${item.amount.toFixed(2)}`, 170, yPos);
                yPos += 7;
            });

            // Total
            yPos += 10;
            doc.setFontSize(14);
            doc.text(`TOTAL: $${total.toFixed(2)}`, 145, yPos);

            // Footer
            if (formData.validUntil) {
                doc.setFontSize(10);
                doc.text(`Valid Until: ${formData.validUntil}`, 20, yPos + 20);
            }

            if (formData.paymentTerms) {
                doc.text(`Payment Terms: ${formData.paymentTerms}`, 20, yPos + 27);
            }
        }

        // Save
        doc.save(`${documentType}_${formData.clientName.replace(/\s+/g, '_')}_${Date.now()}.pdf`);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            // Save to Firestore
            await addDoc(collection(db, "documents"), {
                type: documentType,
                contractorId: user.uid,
                clientName: formData.clientName,
                clientEmail: formData.clientEmail,
                projectDescription: formData.projectDescription,
                lineItems: lineItems,
                total: calculateTotal(),
                validUntil: formData.validUntil,
                paymentTerms: formData.paymentTerms,
                content: documentType === 'contract' ? contractContent : null,
                createdAt: serverTimestamp(),
            });

            if (submitAction === 'download') {
                generatePDF();
                alert("Document created and downloaded!");
            } else if (submitAction === 'email') {
                if (!formData.clientEmail) {
                    throw new Error("Client email is required to send email.");
                }

                const subject = `New ${documentType.charAt(0).toUpperCase() + documentType.slice(1)} from ${user.displayName || 'Contractor'}`;
                const html = `
                    <h2>${subject}</h2>
                    <p>Dear ${formData.clientName},</p>
                    <p>Please find the details of your ${documentType} below:</p>
                    <hr/>
                    <h3>Project Description</h3>
                    <p>${formData.projectDescription}</p>
                    
                    <h3>Items</h3>
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: #f3f4f6;">
                                <th style="padding: 8px; text-align: left;">Description</th>
                                <th style="padding: 8px; text-align: right;">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${lineItems.map(item => `
                                <tr>
                                    <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${item.description} (x${item.quantity})</td>
                                    <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; text-align: right;">$${item.amount.toFixed(2)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                        <tfoot>
                            <tr>
                                <td style="padding: 8px; font-weight: bold;">Total</td>
                                <td style="padding: 8px; font-weight: bold; text-align: right;">$${calculateTotal().toFixed(2)}</td>
                            </tr>
                        </tfoot>
                    </table>
                    
                    ${documentType === 'contract' ? `
                        <h3>Contract Terms</h3>
                        <pre style="white-space: pre-wrap; font-family: sans-serif;">${contractContent}</pre>
                    ` : ''}
                    
                    <br/>
                    <p>Thank you for your business!</p>
                `;

                await sendEmail({
                    to: formData.clientEmail,
                    subject,
                    html
                });
                alert("Document created and emailed to client!");
            }

            // Reset form
            setFormData({
                clientName: "",
                clientEmail: "",
                projectDescription: "",
                validUntil: "",
                paymentTerms: "",
            });
            setLineItems([{ description: "", quantity: 1, rate: 0, amount: 0 }]);
            setContractContent(DEFAULT_CONTRACT_TEMPLATE);
            setLoading(false);
        } catch (error: any) {
            console.error("Error creating document:", error);
            alert(error.message || "Failed to create document");
            setLoading(false);
        }
    };

    if (!user) return <div>Loading...</div>;

    return (
        <SidebarLayout>
            <div className={styles.header}>
                <h1 className={styles.pageTitle}>Documents</h1>
                <p style={{ color: 'var(--muted)', marginTop: '0.5rem' }}>
                    Create quotes, contracts, and invoices
                </p>
            </div>

            <div className={styles.section}>
                <h2 className={styles.sectionTitle}>Create New Document</h2>

                <form onSubmit={handleSubmit}>
                    {/* Document Type */}
                    <div style={{ marginBottom: '2rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                            Document Type
                        </label>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            {(['quote', 'contract', 'invoice'] as DocumentType[]).map((type) => (
                                <button
                                    key={type}
                                    type="button"
                                    onClick={() => setDocumentType(type)}
                                    className={documentType === type ? 'btn btn-primary' : 'btn btn-outline'}
                                    style={{ textTransform: 'capitalize' }}
                                >
                                    {type}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Client Info */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                        <div>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                                Client Name
                            </label>
                            <input
                                type="text"
                                name="clientName"
                                value={formData.clientName}
                                onChange={handleChange}
                                required
                                style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px' }}
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                                Client Email
                            </label>
                            <input
                                type="email"
                                name="clientEmail"
                                value={formData.clientEmail}
                                onChange={handleChange}
                                required
                                style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px' }}
                            />
                        </div>
                    </div>

                    {/* Project Description */}
                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                            Project Description
                        </label>
                        <textarea
                            name="projectDescription"
                            value={formData.projectDescription}
                            onChange={handleChange}
                            required
                            rows={4}
                            style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px', fontFamily: 'inherit' }}
                        />
                    </div>

                    {/* Line Items - Only show for Quote and Invoice, or if needed for Contract calculation */}
                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                            Line Items {documentType === 'contract' && '(Used for Total Amount)'}
                        </label>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ borderBottom: '2px solid var(--border)' }}>
                                    <th style={{ textAlign: 'left', padding: '0.75rem' }}>Description</th>
                                    <th style={{ textAlign: 'left', padding: '0.75rem', width: '100px' }}>Qty</th>
                                    <th style={{ textAlign: 'left', padding: '0.75rem', width: '120px' }}>Rate</th>
                                    <th style={{ textAlign: 'left', padding: '0.75rem', width: '120px' }}>Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {lineItems.map((item, index) => (
                                    <tr key={index} style={{ borderBottom: '1px solid var(--border)' }}>
                                        <td style={{ padding: '0.75rem' }}>
                                            <input
                                                type="text"
                                                value={item.description}
                                                onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                                                style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--border)', borderRadius: '4px' }}
                                            />
                                        </td>
                                        <td style={{ padding: '0.75rem' }}>
                                            <input
                                                type="number"
                                                value={item.quantity}
                                                onChange={(e) => updateLineItem(index, 'quantity', parseFloat(e.target.value))}
                                                style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--border)', borderRadius: '4px' }}
                                            />
                                        </td>
                                        <td style={{ padding: '0.75rem' }}>
                                            <input
                                                type="number"
                                                value={item.rate}
                                                onChange={(e) => updateLineItem(index, 'rate', parseFloat(e.target.value))}
                                                style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--border)', borderRadius: '4px' }}
                                            />
                                        </td>
                                        <td style={{ padding: '0.75rem', fontWeight: '600' }}>
                                            ${item.amount.toFixed(2)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <button type="button" onClick={addLineItem} className="btn btn-outline" style={{ marginTop: '1rem' }}>
                            + Add Line Item
                        </button>
                    </div>

                    {/* Additional Fields */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
                        <div>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                                Valid Until / Completion Date
                            </label>
                            <input
                                type="date"
                                name="validUntil"
                                value={formData.validUntil}
                                onChange={handleChange}
                                style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px' }}
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                                Payment Terms
                            </label>
                            <input
                                type="text"
                                name="paymentTerms"
                                value={formData.paymentTerms}
                                onChange={handleChange}
                                placeholder="e.g., Net 30"
                                style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px' }}
                            />
                        </div>
                    </div>

                    {/* Contract Editor */}
                    {documentType === 'contract' && (
                        <div style={{ marginBottom: '2rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                                Contract Preview & Edit
                            </label>
                            <textarea
                                value={contractContent}
                                onChange={(e) => setContractContent(e.target.value)}
                                rows={20}
                                style={{
                                    width: '100%',
                                    padding: '1rem',
                                    border: '1px solid var(--border)',
                                    borderRadius: '8px',
                                    fontFamily: 'monospace',
                                    lineHeight: '1.5'
                                }}
                            />
                        </div>
                    )}

                    {/* Total */}
                    <div style={{ textAlign: 'right', fontSize: '1.5rem', fontWeight: '700', marginBottom: '1.5rem', color: 'var(--accent)' }}>
                        Total: ${calculateTotal().toFixed(2)}
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                        <button
                            type="submit"
                            className="btn btn-outline"
                            disabled={loading}
                            style={{ flex: 1 }}
                            onClick={() => setSubmitAction('download')}
                        >
                            {loading && submitAction === 'download' ? "Processing..." : "Download PDF"}
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={loading}
                            style={{ flex: 1 }}
                            onClick={() => setSubmitAction('email')}
                        >
                            {loading && submitAction === 'email' ? "Sending..." : "Send Email to Client"}
                        </button>
                    </div>
                </form>
            </div>
        </SidebarLayout>
    );
}
