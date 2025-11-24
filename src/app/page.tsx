import Image from "next/image";
import Link from "next/link";
import SearchComponent from "@/components/SearchComponent";
import ServiceCarousel from "@/components/ServiceCarousel";
import styles from "./page.module.css";

import Header from "@/components/Header";

export default function Home() {
  return (
    <div className="container">
      <main className={styles.main}>
        <Header />

        <section className={styles.hero}>
          <h1 className={styles.title}>Your home, perfected.</h1>
          <p className={styles.subtitle}>
            Find trusted contractors for any project. Just describe what you need.
          </p>

          <SearchComponent />
        </section>

        <ServiceCarousel />

        <section className={styles.contractorSection}>
          <div className="container">
            <div className={styles.contractorContent}>
              <div className={styles.contractorText}>
                <h3>Are you a contractor?</h3>
                <p className="mb-4">
                  Join our exclusive network. Invitation required.
                </p>
                <Link href="/contractors/join" className="btn btn-outline">
                  Contractor Access
                </Link>
              </div>
              <div className={styles.animationContainer}>
                {/* Placeholder for construction animation */}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
