// src/lib/mockContractors.ts
export interface MockContractor {
    uid: string;
    companyName: string;
    description: string;
    specialty: string;
    profileImage?: string; // path relative to public folder
    stats?: {
        projects: number;
        rating: number;
        years: number;
    };
}

const mockContractors: MockContractor[] = [
    {
        uid: "mock-001",
        companyName: "Sunrise Builders",
        description:
            "We specialize in high‑end residential renovations, from modern kitchens to luxurious bathrooms.",
        specialty: "General Contractor",
        profileImage: "/mock/contractor1.jpg",
        stats: { projects: 27, rating: 4.9, years: 12 },
    },
    {
        uid: "mock-002",
        companyName: "Aqua Plumbing Co.",
        description:
            "24/7 emergency plumbing, pipe replacements, water‑heater installations and more.",
        specialty: "Plumbing",
        profileImage: "/mock/contractor2.jpg",
        stats: { projects: 43, rating: 4.8, years: 9 },
    },
    // Add more mock entries as needed
];

export default mockContractors;
