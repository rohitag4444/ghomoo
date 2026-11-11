export type DestinationCategory =
  | "heritage"
  | "nature"
  | "adventure"
  | "food"
  | "religious"
  | "shopping"
  | "entertainment"
  | "other";

export type TravelType =
  | "culture"
  | "nature"
  | "adventure"
  | "food"
  | "spiritual"
  | "beach"
  | "wellness"
  | "shopping";

export type PriceLevel = "free" | "budget" | "moderate" | "premium";

export interface GuidePreview {
  id: string;
  slug?: string;
  name: string;
  city: string;
  state?: string;
  languages: string[];
  specialties: string[];
  experienceYears: number;
  rating: number;
  reviewCount: number;
  image: string;
  verificationStatus?: "pending" | "approved" | "rejected" | "unverified";
  startingPrice?: number;
}

export interface NearbyAttraction {
  name: string;
  distance: string;
  description: string;
}

export interface Destination {
  id: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  region: string;
  country: string;
  shortDescription: string;
  description: string;
  category: DestinationCategory;
  travelTypes: TravelType[];
  priceLevel: PriceLevel;
  startingPrice: number;
  rating: number;
  reviewCount: number;
  popularityScore: number;
  image: string;
  gallery: string[];
  bestTimeToVisit: string[];
  estimatedVisitDuration: string;
  nearbyAttractions: NearbyAttraction[];
  availableExperiences: string[];
  guides: GuidePreview[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: "traveller" | "guide" | "owner" | "admin";
  profilePhotoUrl?: string;
  guideStatus?: "pending" | "approved" | "rejected" | null;
}

export type ExperienceCategory =
  | "adventure"
  | "culture"
  | "food"
  | "heritage"
  | "nature"
  | "spiritual"
  | "workshop";

export type ExperienceDifficulty = "easy" | "moderate" | "challenging";

export interface Experience {
  id: string;
  slug: string;
  title: string;
  category: ExperienceCategory;
  location: string;
  city: string;
  state: string;
  destinationId: string;
  guideId: string;
  image: string;
  gallery: string[];
  shortDescription: string;
  description: string;
  highlights: string[];
  durationMinutes: number;
  durationLabel: string;
  price: number;
  currency: string;
  rating: number;
  reviewCount: number;
  popularityScore: number;
  difficulty: ExperienceDifficulty;
  maxGroupSize: number;
  languages: string[];
  availableDates: string[];
  timeSlots: string[];
  included: string[];
  excluded: string[];
  cancellationPolicy: string;
}

export interface Guide extends GuidePreview {
  slug: string;
  state: string;
  country: string;
  bio: string;
  shortIntro: string;
  expertise: string[];
  startingPrice: number;
  hourlyRate: number;
  dailyRate: number;
  availability: string[];
  experienceIds: string[];
  profileHighlights: string[];
  verificationStatus: "pending" | "approved" | "rejected" | "unverified";
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Review {
  id: string;
  rating: number;
  title?: string;
  comment: string;
  authorName: string;
  createdAt: string;
  guideId?: string;
  experienceId?: string;
  experienceTitle?: string;
  verifiedBooking?: boolean;
  bookingId?: string;
}

export type DemoBookingStatus = "pending" | "confirmed-demo" | "completed" | "cancelled" | "declined";

export interface DemoBooking {
  id: string;
  reference: string;
  experienceId: string;
  guideId: string;
  date: string;
  time: string;
  travellers: number;
  specialRequirements: string;
  subtotal: number;
  serviceFee: number;
  taxes: number;
  total: number;
  currency: string;
  status: DemoBookingStatus;
  createdAt: string;
  travellerName: string;
  travellerEmail: string;
  demo: true;
}

export interface WishlistState {
  destinationIds: string[];
  experienceIds: string[];
}

export interface DemoSession {
  user: User;
  mode: "demo";
  signedInAt: string;
}

export interface GuideApplication {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  languages: string[];
  expertise: string[];
  experienceYears: number;
  bio: string;
  profileImageName?: string;
  supportingInformation: string;
  status: "submitted" | "under-review" | "approved" | "rejected";
  submittedAt: string;
}

export type PropertyType =
  | "homestay"
  | "pg"
  | "guest_house"
  | "private_room"
  | "budget_hotel"
  | "hostel"
  | "hotel"
  | "resort"
  | "villa"
  | "cottage"
  | "apartment"
  | "heritage"
  | "other";

export interface Property {
  _id: string;
  id?: string;
  ownerId:
    | {
        _id: string;
        name: string;
        email?: string;
        profilePhotoUrl?: string;
      }
    | string;
  name: string;
  propertyType: PropertyType;
  description: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  location?: {
    address?: string;
    city?: string;
    state?: string;
    country?: string;
    pincode?: string;
    latitude?: number | null;
    longitude?: number | null;
  };
  pricePerDay: number;
  maxGuests?: number;
  capacity?: {
    maxGuests: number;
    bedrooms: number;
    bathrooms: number;
  };
  amenities: string[];
  images?: string[];
  photos?: string[];
  contactPhone?: string;
  checkInTime?: string;
  checkOutTime?: string;
  policies?: {
    checkInTime?: string;
    checkOutTime?: string;
    cancellationPolicy?: string;
    houseRules?: string;
  };
  verificationStatus: "pending" | "approved" | "rejected";
  verificationNote?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PropertyBooking {
  _id: string;
  id?: string;
  bookingReference: string;
  travellerId:
    | {
        _id: string;
        name: string;
        email?: string;
        profilePhotoUrl?: string;
      }
    | string;
  propertyId: Property | string;
  checkIn: string;
  checkOut: string;
  guests: number;
  days: number;
  pricePerDay: number;
  totalPrice: number;
  currencyCode: string;
  status:
    | "pending"
    | "confirmed"
    | "rejected"
    | "cancelled"
    | "completed"
    | "expired";
  specialRequests?: string;
  expiresAt: string;
  respondedAt?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PropertyOwnerStats {
  totalProperties: number;
  approvedProperties: number;
  pendingProperties: number;
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  totalEarnings: number;
}
