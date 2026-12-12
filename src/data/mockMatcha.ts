import img1 from "@/assets/matcha_images/1.jpg";
import img2 from "@/assets/matcha_images/2.jpg";
import img3 from "@/assets/matcha_images/3.jpg";
import img4 from "@/assets/matcha_images/4.jpg";
import img5 from "@/assets/matcha_images/5.jpg";
import img6 from "@/assets/matcha_images/6.jpg";
import img7 from "@/assets/matcha_images/7.jpg";
import img8 from "@/assets/matcha_images/8.jpg";
import img9 from "@/assets/matcha_images/9.jpg";
import img10 from "@/assets/matcha_images/10.jpg";

export interface MatchaPlace {
  id: string;
  name: string;
  rating: number;
  priceRange: "$" | "$$" | "$$$" | "$$$$";
  distance: number; // in miles
  matchScore: number; // 0-100
  address: string;
  lat: number;
  lng: number;
  image: string;
  website?: string;
  tags: string[];
  heartsCount?: number; // NEW: Number of hearts for this place
  isHearted?: boolean; // NEW: Whether current user has hearted this place
}

import sydneyCafes from "./sydneyCafes.json";

const images = [img1, img2, img3, img4, img5, img6, img7, img8, img9, img10];

export const mockMatchaPlaces: MatchaPlace[] = sydneyCafes.map(({ imageId, ...place }) => ({
  ...place,
  priceRange: place.priceRange as MatchaPlace["priceRange"],
  image: images[Number(imageId) - 1],
}));
