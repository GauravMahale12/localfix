export type Address = {
    id: string;
    label: string;
    line1: string;
    city: string;
    state: string;
    pincode: string;
    latitude: number;
    longitude: number;
  };
  
  export type ProviderResult = {
    providerId: string;
    name: string;
    bio: string | null;
    experienceYears: number;
    city: string;
    avgRating: number;
    reviewCount: number;
    startingPrice: number;
    durationMinutes: number;
    distanceKm: number;
    nextSlot: string;
    score: number;
  };
  
  export type SortKey = "best" | "distance" | "price" | "rating";