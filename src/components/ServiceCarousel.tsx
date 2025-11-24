import Link from "next/link";
import styles from "./ServiceCarousel.module.css";

const SERVICES = [
    { name: "General Contractor", icon: "🏗️" },
    { name: "Plumbing", icon: "🔧" },
    { name: "Cleaning", icon: "✨" },
    { name: "Staging", icon: "🛋️" },
    { name: "Well Services", icon: "💧" },
    { name: "Septic", icon: "🚽" },
    { name: "Roofing", icon: "🏠" },
    { name: "Electric", icon: "⚡" },
    { name: "Radon", icon: "☢️" },
    { name: "Termite", icon: "🐜" },
    { name: "Concrete", icon: "🧱" },
    { name: "Landscaping", icon: "🌳" },
    { name: "Siding", icon: "🛖" },
    { name: "Stone", icon: "🪨" },
    { name: "Hardscape", icon: "🏛️" },
    { name: "Decks & Patios", icon: "🪵" },
    { name: "Bathrooms", icon: "🛁" },
    { name: "Kitchens", icon: "🍳" },
    { name: "Flooring", icon: "🪜" },
    { name: "Painting", icon: "🎨" },
    { name: "Windows", icon: "🪟" },
    { name: "Power Washing", icon: "💦" },
    { name: "Gutters", icon: "🌧️" },
    { name: "HVAC", icon: "❄️" },
    { name: "Water Heater", icon: "🔥" },
    { name: "Foundation", icon: "🏗️" },
    { name: "Moving", icon: "📦" },
    { name: "Junk Removal", icon: "🗑️" },
    { name: "Photography", icon: "📸" },
];

// Duplicate the list to create a seamless loop
const CAROUSEL_ITEMS = [...SERVICES, ...SERVICES];

export default function ServiceCarousel() {
    return (
        <div className={styles.carouselContainer}>
            <div className={`${styles.gradientOverlay} ${styles.leftOverlay}`} />
            <div className={`${styles.gradientOverlay} ${styles.rightOverlay}`} />

            <div className={styles.carouselTrack}>
                {CAROUSEL_ITEMS.map((service, index) => (
                    <Link
                        href={`/search?q=${encodeURIComponent(service.name)}`}
                        key={`${service.name}-${index}`}
                        className={styles.serviceItem}
                    >
                        <div className={styles.iconContainer}>
                            <span style={{ fontSize: "1.5rem" }}>{service.icon}</span>
                        </div>
                        <span className={styles.serviceName}>{service.name}</span>
                    </Link>
                ))}
            </div>
        </div>
    );
}
