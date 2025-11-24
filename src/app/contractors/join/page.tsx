"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, collection, addDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { auth, db, storage } from "@/lib/firebase";
import Link from "next/link";
import Image from "next/image";
import styles from "./page.module.css";

export default function ContractorJoin() {
    const router = useRouter();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [formData, setFormData] = useState({
        inviteCode: "",
        email: "",
        password: "",
        companyName: "",
        description: "",
        specialty: "General Contractor (GC)",
        yearsExperience: 5,
    });

    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string>("");

    const [projects, setProjects] = useState<Array<{
        title: string;
        beforeImage: File | null;
        afterImage: File | null;
        beforePreview: string;
        afterPreview: string;
        caption: string;
    }>>([{
        title: "",
        beforeImage: null,
        afterImage: null,
        beforePreview: "",
        afterPreview: "",
        caption: "",
    }]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleProjectFileChange = (index: number, field: 'beforeImage' | 'afterImage', file: File | null) => {
        const newProjects = [...projects];
        newProjects[index] = {
            ...newProjects[index],
            [field]: file,
            [field === 'beforeImage' ? 'beforePreview' : 'afterPreview']: file ? URL.createObjectURL(file) : ""
        };
        setProjects(newProjects);
    };

    const handleProjectChange = (index: number, field: string, value: any) => {
        const newProjects = [...projects];
        newProjects[index] = { ...newProjects[index], [field]: value };
        setProjects(newProjects);
    };

    const addProject = () => {
        setProjects([...projects, {
            title: "",
            beforeImage: null,
            afterImage: null,
            beforePreview: "",
            afterPreview: "",
            caption: ""
        }]);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (step === 2) {
            setStep(3);
            return;
        }

        setError("");
        setLoading(true);

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
            const user = userCredential.user;

            let imageUrl = "";
            if (imageFile) {
                const storageRef = ref(storage, `contractors/${user.uid}/profile.jpg`);
                await uploadBytes(storageRef, imageFile);
                imageUrl = await getDownloadURL(storageRef);
            }

            await setDoc(doc(db, "contractors", user.uid), {
                uid: user.uid,
                email: formData.email,
                companyName: formData.companyName,
                description: formData.description,
                specialty: formData.specialty,
                inviteCode: formData.inviteCode,
                profileImage: imageUrl,
                stats: {
                    projects: 0,
                    rating: 5.0,
                    years: formData.yearsExperience,
                },
                createdAt: new Date().toISOString(),
                role: "contractor",
            });

            for (const project of projects) {
                if (project.beforeImage && project.afterImage && project.title) {
                    const beforeRef = ref(storage, `projects/${user.uid}/${Date.now()}_before.jpg`);
                    const afterRef = ref(storage, `projects/${user.uid}/${Date.now()}_after.jpg`);

                    await uploadBytes(beforeRef, project.beforeImage);
                    await uploadBytes(afterRef, project.afterImage);

                    const beforeUrl = await getDownloadURL(beforeRef);
                    const afterUrl = await getDownloadURL(afterRef);

                    await addDoc(collection(db, "projects"), {
                        title: project.title,
                        beforeImage: beforeUrl,
                        afterImage: afterUrl,
                        caption: project.caption,
                        contractorId: user.uid,
                        createdAt: serverTimestamp(),
                    });
                }
            }

            router.push(`/contractor/dashboard`);
        } catch (err: any) {
            console.error(err);
            setError(err.message || "Failed to create account");
            setLoading(false);
        }
    };

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Join Nuloo</h1>
            <p className={styles.subtitle}>
                {step === 1 && "Enter your invitation code to start."}
                {step === 2 && "Create your contractor profile."}
                {step === 3 && "Add your previous projects (optional)."}
            </p>

            {error && <div style={{ color: "red", marginBottom: "1rem", textAlign: "center" }}>{error}</div>}

            <form onSubmit={step === 1 ? (e) => { e.preventDefault(); setStep(2); } : handleSubmit}>
                {step === 1 && (
                    <>
                        <div className={styles.formGroup}>
                            <label htmlFor="inviteCode" className={styles.label}>Invitation Code</label>
                            <input
                                type="text"
                                id="inviteCode"
                                name="inviteCode"
                                className={styles.input}
                                placeholder="e.g. INV-1234-XYZ"
                                required
                                value={formData.inviteCode}
                                onChange={handleChange}
                            />
                        </div>
                        <button type="submit" className={`btn btn-primary ${styles.submitBtn}`}>
                            Verify & Continue
                        </button>
                    </>
                )}

                {step === 2 && (
                    <>
                        <div className={styles.formGroup}>
                            <label className={styles.label}>Company Name</label>
                            <input
                                type="text"
                                name="companyName"
                                className={styles.input}
                                required
                                value={formData.companyName}
                                onChange={handleChange}
                            />
                        </div>

                        <div className={styles.formGroup}>
                            <label className={styles.label}>Specialty</label>
                            <select
                                name="specialty"
                                className={styles.input}
                                value={formData.specialty}
                                onChange={handleChange}
                            >
                                <option>General Contractor (GC)</option>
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

                        <div className={styles.formGroup}>
                            <label className={styles.label}>Years of Experience</label>
                            <div className={styles.rangeSlider}>
                                <span className={styles.rangeValue}>{formData.yearsExperience} years</span>
                                <input
                                    type="range"
                                    name="yearsExperience"
                                    className={styles.rangeInput}
                                    min="0"
                                    max="50"
                                    value={formData.yearsExperience}
                                    onChange={handleChange}
                                    style={{
                                        background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${(formData.yearsExperience / 50) * 100}%, #ddd ${(formData.yearsExperience / 50) * 100}%, #ddd 100%)`
                                    }}
                                />
                            </div>
                        </div>

                        <div className={styles.formGroup}>
                            <label className={styles.label}>Description</label>
                            <textarea
                                name="description"
                                className={styles.input}
                                rows={4}
                                required
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Tell us about your company and expertise..."
                            />
                        </div>

                        <div className={styles.formGroup}>
                            <label className={styles.label}>Profile Image</label>
                            <div className={styles.fileInputWrapper}>
                                <label className={styles.fileInputLabel}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                                        <circle cx="12" cy="13" r="4" />
                                    </svg>
                                    Choose Profile Image
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleFileChange}
                                    />
                                </label>
                            </div>
                            {imagePreview && (
                                <div className={styles.filePreview}>
                                    <Image src={imagePreview} alt="Preview" width={80} height={80} className={styles.filePreviewImage} />
                                    <span className={styles.filePreviewName}>{imageFile?.name}</span>
                                </div>
                            )}
                        </div>

                        <div className={styles.formGroup}>
                            <label className={styles.label}>Email</label>
                            <input
                                type="email"
                                name="email"
                                className={styles.input}
                                required
                                value={formData.email}
                                onChange={handleChange}
                            />
                        </div>

                        <div className={styles.formGroup}>
                            <label className={styles.label}>Password</label>
                            <input
                                type="password"
                                name="password"
                                className={styles.input}
                                required
                                minLength={6}
                                value={formData.password}
                                onChange={handleChange}
                            />
                        </div>

                        <button type="submit" className={`btn btn-primary ${styles.submitBtn}`}>
                            Continue to Projects
                        </button>
                    </>
                )}

                {step === 3 && (
                    <>
                        <div style={{ marginBottom: '2rem' }}>
                            <h3 style={{ marginBottom: '1rem' }}>Showcase Your Work</h3>
                            <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                                Add before and after photos of your best projects.
                            </p>
                        </div>

                        {projects.map((project, index) => (
                            <div key={index} style={{
                                marginBottom: '2rem',
                                padding: '1.5rem',
                                background: 'var(--secondary)',
                                borderRadius: '8px'
                            }}>
                                <h4 style={{ marginBottom: '1rem' }}>Project {index + 1}</h4>

                                <div className={styles.formGroup}>
                                    <label className={styles.label}>Project Title</label>
                                    <input
                                        type="text"
                                        className={styles.input}
                                        value={project.title}
                                        onChange={(e) => handleProjectChange(index, 'title', e.target.value)}
                                        placeholder="e.g., Modern Kitchen Renovation"
                                    />
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    <div className={styles.formGroup}>
                                        <label className={styles.label}>Before Photo</label>
                                        <div className={styles.fileInputWrapper}>
                                            <label className={styles.fileInputLabel}>
                                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                                                    <circle cx="12" cy="13" r="4" />
                                                </svg>
                                                Before Photo
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={(e) => handleProjectFileChange(index, 'beforeImage', e.target.files?.[0] || null)}
                                                />
                                            </label>
                                        </div>
                                        {project.beforePreview && (
                                            <div className={styles.filePreview}>
                                                <Image src={project.beforePreview} alt="Before" width={80} height={80} className={styles.filePreviewImage} />
                                            </div>
                                        )}
                                    </div>

                                    <div className={styles.formGroup}>
                                        <label className={styles.label}>After Photo</label>
                                        <div className={styles.fileInputWrapper}>
                                            <label className={styles.fileInputLabel}>
                                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                                                    <circle cx="12" cy="13" r="4" />
                                                </svg>
                                                After Photo
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={(e) => handleProjectFileChange(index, 'afterImage', e.target.files?.[0] || null)}
                                                />
                                            </label>
                                        </div>
                                        {project.afterPreview && (
                                            <div className={styles.filePreview}>
                                                <Image src={project.afterPreview} alt="After" width={80} height={80} className={styles.filePreviewImage} />
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className={styles.formGroup}>
                                    <label className={styles.label}>Caption</label>
                                    <textarea
                                        className={styles.input}
                                        rows={2}
                                        value={project.caption}
                                        onChange={(e) => handleProjectChange(index, 'caption', e.target.value)}
                                        placeholder="Describe the transformation..."
                                    />
                                </div>
                            </div>
                        ))}

                        <button
                            type="button"
                            className="btn btn-outline"
                            onClick={addProject}
                            style={{ marginBottom: '1rem' }}
                        >
                            + Add Another Project
                        </button>

                        <button
                            type="submit"
                            className={`btn btn-primary ${styles.submitBtn}`}
                            disabled={loading}
                        >
                            {loading ? "Creating Profile..." : "Complete Sign Up"}
                        </button>

                        <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => handleSubmit(new Event('submit') as any)}
                            style={{ marginTop: '0.5rem' }}
                        >
                            Skip for Now
                        </button>
                    </>
                )}
            </form>

            <div className={styles.loginLink}>
                Already have an account? <Link href="/login">Log in</Link>
            </div>
        </div>
    );
}
