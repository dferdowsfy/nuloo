"use client";

import { useState, useEffect } from "react";
import { collection, addDoc, query, where, getDocs, orderBy, serverTimestamp } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import styles from "./Reviews.module.css";

interface Review {
    id: string;
    contractorId: string;
    userId: string;
    userName: string;
    userEmail: string;
    rating: number;
    comment: string;
    createdAt: any;
}

interface ReviewsProps {
    contractorId: string;
}

export default function Reviews({ contractorId }: ReviewsProps) {
    const [user, setUser] = useState<any>(null);
    const [isContractor, setIsContractor] = useState(false);
    const [reviews, setReviews] = useState<Review[]>([]);
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            // Check if current user is the contractor viewing their own profile
            setIsContractor(currentUser?.uid === contractorId);
        });
        return () => unsubscribe();
    }, [contractorId]);

    useEffect(() => {
        fetchReviews();
    }, [contractorId]);

    const fetchReviews = async () => {
        try {
            const q = query(
                collection(db, "reviews"),
                where("contractorId", "==", contractorId),
                orderBy("createdAt", "desc")
            );
            const querySnapshot = await getDocs(q);
            const reviewsData = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as Review[];
            setReviews(reviewsData);
        } catch (error) {
            console.error("Error fetching reviews:", error);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!user) {
            alert("Please log in to leave a review");
            return;
        }

        if (isContractor) {
            alert("Contractors cannot review their own profile");
            return;
        }

        if (rating === 0) {
            alert("Please select a rating");
            return;
        }

        setLoading(true);

        try {
            await addDoc(collection(db, "reviews"), {
                contractorId,
                userId: user.uid,
                userName: user.displayName || user.email?.split('@')[0] || "Anonymous",
                userEmail: user.email,
                rating,
                comment,
                createdAt: serverTimestamp(),
            });

            alert("Review submitted successfully!");
            setRating(0);
            setComment("");
            fetchReviews();
        } catch (error) {
            console.error("Error submitting review:", error);
            alert("Failed to submit review");
        } finally {
            setLoading(false);
        }
    };

    const calculateAverageRating = (): number => {
        if (reviews.length === 0) return 0;
        const sum = reviews.reduce((acc, review) => acc + review.rating, 0);
        return parseFloat((sum / reviews.length).toFixed(1));
    };

    const renderStars = (rating: number, interactive: boolean = false) => {
        return [...Array(5)].map((_, index) => (
            <span
                key={index}
                className={`${styles.star} ${index < rating ? '' : styles.starEmpty}`}
            >
                ★
            </span>
        ));
    };

    return (
        <div className={styles.reviewsSection}>
            <div className={styles.reviewsHeader}>
                <h2 className={styles.sectionTitle}>Reviews & Ratings</h2>
            </div>

            {reviews.length > 0 && (
                <div className={styles.ratingOverview}>
                    <div className={styles.averageRating}>{calculateAverageRating()}</div>
                    <div className={styles.ratingDetails}>
                        <div className={styles.stars}>
                            {renderStars(Math.round(calculateAverageRating()))}
                        </div>
                        <div className={styles.reviewCount}>
                            Based on {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
                        </div>
                    </div>
                </div>
            )}

            {user && !isContractor && (
                <form onSubmit={handleSubmit} className={styles.reviewForm}>
                    <h3 className={styles.formTitle}>Leave a Review</h3>

                    <div className={styles.ratingInput}>
                        <label className={styles.ratingLabel}>Your Rating</label>
                        <div className={styles.starButtons}>
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    type="button"
                                    className={styles.starButton}
                                    onClick={() => setRating(star)}
                                >
                                    <span className={star <= rating ? styles.star : styles.starEmpty}>★</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label className={styles.ratingLabel}>Your Review</label>
                        <textarea
                            className={styles.textarea}
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="Share your experience working with this contractor..."
                            required
                        />
                    </div>

                    <button type="submit" className="btn btn-primary" disabled={loading}>
                        {loading ? "Submitting..." : "Submit Review"}
                    </button>
                </form>
            )}

            <div className={styles.reviewsList}>
                {reviews.length > 0 ? (
                    reviews.map((review) => (
                        <div key={review.id} className={styles.reviewCard}>
                            <div className={styles.reviewHeader}>
                                <div className={styles.reviewerInfo}>
                                    <div className={styles.reviewerAvatar}>
                                        {review.userName[0]?.toUpperCase()}
                                    </div>
                                    <div className={styles.reviewerDetails}>
                                        <div className={styles.reviewerName}>{review.userName}</div>
                                        <div className={styles.reviewDate}>
                                            {review.createdAt?.toDate?.()?.toLocaleDateString() || 'Recently'}
                                        </div>
                                    </div>
                                </div>
                                <div className={styles.reviewStars}>
                                    {renderStars(review.rating)}
                                </div>
                            </div>
                            <p className={styles.reviewText}>{review.comment}</p>
                        </div>
                    ))
                ) : (
                    <div className={styles.emptyState}>
                        <p className={styles.emptyStateText}>No reviews yet</p>
                        <p style={{ fontSize: '0.9rem' }}>Be the first to review this contractor!</p>
                    </div>
                )}
            </div>
        </div>
    );
}
