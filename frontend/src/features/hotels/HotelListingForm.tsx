"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/src/context/AuthContext";
import {
  propertyService,
  type CreatePropertyInput,
} from "@/src/services/property.service";
import type {
  PropertyBedDetail,
  PropertyCategory,
  PropertyRoom,
  PropertyType,
  PropertyVideo,
  PropertyLegalDocument,
} from "@/src/types/models";
import { ApiError } from "@/src/services/api/client";
import { extractValidPersonName } from "@/src/features/guides/BecomeGuideForm";
import { resolveMediaUrl, DEFAULT_HOTEL_COVER } from "@/src/utils/image";

const DRAFT_KEY = "ghomoo_property_listing_draft_v2";

const HOTEL_SUBTYPES = [
  { value: "resort", label: "Resort", desc: "Destination retreat with recreation & leisure" },
  { value: "lodge", label: "Lodge", desc: "Nature, wilderness, or safari accommodation" },
  { value: "hotel", label: "Hotel", desc: "Full-service stay with private rooms & dining" },
  { value: "guest_house", label: "Guest House", desc: "Cozy independent traveler lodge" },
  { value: "palace", label: "Palace / Haveli", desc: "Heritage royal architecture with storied luxury" },
  { value: "houseboat", label: "Houseboat", desc: "Floating stay on scenic lakes or backwaters" },
  { value: "motel", label: "Motel", desc: "Convenient roadside or transit lodging" },
];

const HOMESTAY_SUBTYPES = [
  { value: "homestay", label: "Homestay", desc: "Local family stay with authentic hospitality" },
  { value: "villa", label: "Villa", desc: "Private luxurious estate with dedicated amenities" },
  { value: "cottage", label: "Cottage", desc: "Quaint rustic hideaway in scenic surroundings" },
  { value: "apartment", label: "Apartment", desc: "Self-contained urban residence" },
  { value: "heritage", label: "Heritage Home", desc: "Historic home preserved with local charm" },
  { value: "private_room", label: "Private Room", desc: "Dedicated room within a residence" },
  { value: "pg", label: "Paying Guest", desc: "Comfortable extended stays" },
];

const AMENITY_OPTIONS = [
  "Free Wi-Fi",
  "Air conditioning",
  "Complimentary breakfast",
  "Swimming pool",
  "Parking on premises",
  "Restaurant & dining",
  "Room service",
  "Fitness center / Gym",
  "Airport transfer",
  "Family friendly",
  "Pet friendly",
  "Power backup",
  "24/7 Front desk",
  "Daily housekeeping",
  "Hot water",
  "CCTV Security",
  "Elevator / Lift",
  "Electric Vehicle Charger",
];

const ROOM_AMENITY_OPTIONS = [
  "Air conditioning",
  "Attached bathroom",
  "Television (Smart TV)",
  "Balcony / Terrace view",
  "Electric kettle / Coffee maker",
  "Mini bar / Refrigerator",
  "Work desk & chair",
  "Wardrobe & hangers",
  "Hair dryer",
  "Free toiletries",
  "Iron & ironing board",
  "Room heater",
];

const BED_TYPES: { value: "single" | "twin" | "double" | "queen" | "king" | "bunk" | "sofa_bed" | "other"; label: string }[] = [
  { value: "king", label: "King Bed" },
  { value: "queen", label: "Queen Bed" },
  { value: "double", label: "Double Bed" },
  { value: "twin", label: "Twin Beds (2 Singles)" },
  { value: "single", label: "Single Bed" },
  { value: "bunk", label: "Bunk Bed" },
  { value: "sofa_bed", label: "Sofa Bed" },
  { value: "other", label: "Other Bed Type" },
];

const DEFAULT_COVER =
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=85";

const initialRoom: PropertyRoom = {
  name: "Deluxe Room",
  pricePerNight: 3500,
  totalRooms: 5,
  availableRooms: 5,
  maxGuests: 2,
  bedDetails: [{ bedType: "king", count: 1 }],
  roomSize: { value: 320, unit: "sqft" },
  description: "Spacious deluxe room featuring heritage accents, premium bedding, and garden views.",
  amenities: ["Air conditioning", "Attached bathroom", "Television (Smart TV)", "Free toiletries"],
  images: [],
};

const initialForm: CreatePropertyInput = {
  name: "",
  propertyCategory: "hotel",
  propertySubtype: "hotel",
  propertyType: "hotel",
  legalOwnerName: "",
  propertyManagerName: "",
  contactEmail: "",
  contactPhone: "+91 ",
  description: "",
  address: "",
  locality: "",
  city: "",
  state: "",
  country: "India",
  postalCode: "",
  location: {
    latitude: null,
    longitude: null,
    address: "",
    locality: "",
    city: "",
    state: "",
    country: "India",
    postalCode: "",
  },
  pricePerDay: 3500,
  maxGuests: 2,
  rooms: [initialRoom],
  amenities: ["Free Wi-Fi", "Air conditioning", "Complimentary breakfast"],
  images: [DEFAULT_COVER],
  categorizedPhotos: {
    exterior: [DEFAULT_COVER],
    lobby: [],
    common: [],
    dining: [],
    facilities: [],
    roomBedroom: [],
    roomBathroom: [],
    roomBeds: [],
    roomViews: [],
    roomOther: [],
  },
  videos: [],
  checkInTime: "14:00",
  checkOutTime: "11:00",
  policies: {
    checkInTime: "14:00",
    checkOutTime: "11:00",
    cancellationPolicy: "flexible",
    cancellationDetails: "Full refund if cancelled up to 24 hours prior to check-in.",
    houseRules: {
      petsAllowed: false,
      smokingAllowed: false,
      partiesAllowed: false,
      alcoholPolicy: "not_allowed",
      additionalRules: ["Quiet hours after 10:00 PM", "Valid photo ID required at check-in"],
    },
    childAndExtraBedPolicy: {
      childrenAllowed: true,
      childPolicyDetails: "Children of all ages are welcome. Free stay for children below 6 sharing parent bed.",
      extraBedAvailable: true,
      extraBedPrice: 800,
      maxExtraBeds: 1,
    },
  },
  finance: {
    accountHolderName: "",
    accountNumber: "",
    bankName: "",
    ifscCode: "",
    verificationStatus: "submitted",
  },
  legal: {
    panNumber: "",
    gstRegistered: false,
    gstin: "",
    documents: [],
  },
};

export default function HotelListingForm() {
  const { session } = useAuth();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<CreatePropertyInput>(initialForm);
  const [draftNotice, setDraftNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successPropertyId, setSuccessPropertyId] = useState<string | null>(null);

  // Location detection state
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState<string | null>(null);

  // Upload states
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [uploadProgressMsg, setUploadProgressMsg] = useState<string | null>(null);

  // Custom house rule input
  const [newRuleInput, setNewRuleInput] = useState("");

  // Restore draft from localStorage
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(DRAFT_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          setFormData((prev) => ({
            ...prev,
            ...parsed,
            // Ensure rooms array has at least one room
            rooms: parsed.rooms && parsed.rooms.length > 0 ? parsed.rooms : prev.rooms,
          }));
          setDraftNotice(true);
        }
      } catch {
        // ignore JSON parse error
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Prefill authenticated owner information if fields are empty
  useEffect(() => {
    if (!session) return;
    const authName = extractValidPersonName(session.user?.name, session.firebaseUser?.displayName);
    const authEmail = session.user?.email || session.firebaseUser?.email || "";

    const timer = window.setTimeout(() => {
      setFormData((prev) => {
        let changed = false;
        const next = { ...prev };

        if (!next.legalOwnerName && authName) {
          next.legalOwnerName = authName;
          changed = true;
        }
        if (!next.contactEmail && authEmail) {
          next.contactEmail = authEmail;
          changed = true;
        }
        if (!next.finance?.accountHolderName && authName) {
          next.finance = {
            ...next.finance,
            accountHolderName: authName,
          };
          changed = true;
        }

        return changed ? next : prev;
      });
    }, 0);

    return () => window.clearTimeout(timer);
  }, [session]);

  const updateField = <K extends keyof CreatePropertyInput>(
    key: K,
    value: CreatePropertyInput[K]
  ) => {
    setFormData((prev) => {
      const updated = { ...prev, [key]: value };
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(updated));
      } catch {
        // storage quota exceeded
      }
      return updated;
    });
    // Clear specific field error
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const clearDraft = () => {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
    setFormData(initialForm);
    setDraftNotice(false);
    setStep(1);
    setError(null);
    setFieldErrors({});
  };

  // Automatic Geolocation with OpenStreetMap Reverse Geocoding
  const handleUseCurrentLocation = async () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser. Please enter your address manually.");
      return;
    }

    setLocating(true);
    setError(null);
    setLocationMessage("Requesting device location coordinates…");

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setLocationMessage("Coordinates found! Reverse-geocoding street address…");

        try {
          const res = await propertyService.reverseGeocode(latitude, longitude);
          const addr = res.address;

          setFormData((prev) => {
            const next = {
              ...prev,
              address: addr.street || prev.address,
              locality: addr.locality || prev.locality,
              city: addr.city || prev.city,
              state: addr.state || prev.state,
              country: addr.country || prev.country || "India",
              postalCode: addr.postalCode || prev.postalCode,
              location: {
                latitude,
                longitude,
                address: addr.street || prev.address,
                locality: addr.locality || prev.locality,
                city: addr.city || prev.city,
                state: addr.state || prev.state,
                country: addr.country || "India",
                postalCode: addr.postalCode || prev.postalCode,
              },
            };
            try {
              localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
            } catch {
              // quota
            }
            return next;
          });

          setLocationMessage(
            `Location detected (${latitude.toFixed(4)}, ${longitude.toFixed(4)}). Please review and edit the address fields below.`
          );
        } catch {
          // Fallback: save coordinates even if reverse geocoder fails
          setFormData((prev) => ({
            ...prev,
            location: {
              ...(prev.location || {}),
              latitude,
              longitude,
            },
          }));
          setLocationMessage(
            `Coordinates detected (${latitude.toFixed(4)}, ${longitude.toFixed(4)}). Please type your street address and city manually.`
          );
        } finally {
          setLocating(false);
        }
      },
      (geoErr) => {
        setLocating(false);
        setLocationMessage(null);
        switch (geoErr.code) {
          case geoErr.PERMISSION_DENIED:
            setError("Location access was denied. You can enter your address details manually.");
            break;
          case geoErr.POSITION_UNAVAILABLE:
            setError("Your device location is currently unavailable. Please enter your address manually.");
            break;
          case geoErr.TIMEOUT:
            setError("Location request timed out. Please enter your address manually.");
            break;
          default:
            setError("Unable to retrieve location. Please enter your address manually.");
            break;
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  // Rooms Management
  const addRoom = () => {
    const newRoom: PropertyRoom = {
      name: `Room Type ${formData.rooms ? formData.rooms.length + 1 : 1}`,
      pricePerNight: formData.pricePerDay || 3000,
      totalRooms: 2,
      availableRooms: 2,
      maxGuests: 2,
      bedDetails: [{ bedType: "double", count: 1 }],
      roomSize: { value: 280, unit: "sqft" },
      description: "",
      amenities: ["Air conditioning", "Attached bathroom"],
      images: [],
    };
    const nextRooms = [...(formData.rooms || []), newRoom];
    updateField("rooms", nextRooms);
  };

  const updateRoom = (index: number, updates: Partial<PropertyRoom>) => {
    const rooms = [...(formData.rooms || [])];
    rooms[index] = { ...rooms[index], ...updates };
    updateField("rooms", rooms);
  };

  const removeRoom = (index: number) => {
    if ((formData.rooms || []).length <= 1) {
      setError("At least one room type is required for your property.");
      return;
    }
    const rooms = (formData.rooms || []).filter((_, i) => i !== index);
    updateField("rooms", rooms);
  };

  // File Upload Helper
  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "categorizedPhoto" | "video" | "document" | "roomPhoto" | "roomVideo",
    options?: { categoryKey?: string; roomIndex?: number; docType?: "ownership_proof" | "identity_proof" | "registration_cert" }
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];

    setError(null);

    // Photo validation
    if (target === "roomPhoto" || target === "categorizedPhoto") {
      const validPhotoMimes = ["image/jpeg", "image/png", "image/webp"];
      if (!validPhotoMimes.includes(file.type)) {
        setError(`Unsupported photo format: ${file.type || "unknown"}. Please select a JPEG, PNG, or WebP image.`);
        e.target.value = "";
        return;
      }
      if (file.size > 15728640) {
        setError(`Image "${file.name}" exceeds the 15 MB maximum size limit.`);
        e.target.value = "";
        return;
      }
    }

    // Strict 50 MB Video validation (Property level & Room level)
    if (target === "video" || target === "roomVideo") {
      if (target === "video") {
        const currentVideos = formData.videos || [];
        if (currentVideos.length >= 2) {
          setError("You can upload a maximum of 2 property videos per listing. Please remove an existing video first.");
          e.target.value = "";
          return;
        }
      } else if (target === "roomVideo" && options?.roomIndex !== undefined) {
        const r = (formData.rooms || [])[options.roomIndex];
        const currentRoomVideos = r?.videos || [];
        if (currentRoomVideos.length >= 2) {
          setError(`Room "${r?.name || options.roomIndex + 1}" already has 2 videos. Please remove an existing video before uploading a new one.`);
          e.target.value = "";
          return;
        }
      }

      if (file.size > 52428800) {
        setError(`Video "${file.name}" exceeds the strict 50 MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB). Please select a compressed video under 50 MB.`);
        e.target.value = "";
        return;
      }

      const validMimes = ["video/mp4", "video/webm", "video/quicktime"];
      if (!validMimes.includes(file.type)) {
        setError(`Unsupported video format: ${file.type || "unknown"}. Please upload MP4, WebM, or QuickTime (.mov).`);
        e.target.value = "";
        return;
      }
    }

    // Immediate local preview URL for instant visual feedback
    let localBlobUrl: string | null = null;
    if (target === "roomPhoto" && options?.roomIndex !== undefined) {
      localBlobUrl = URL.createObjectURL(file);
      const rooms = [...(formData.rooms || [])];
      const r = rooms[options.roomIndex];
      if (r) {
        r.images = [...(r.images || []), localBlobUrl];
        updateField("rooms", rooms);
      }
    } else if (target === "categorizedPhoto" && options?.categoryKey) {
      localBlobUrl = URL.createObjectURL(file);
      const catKey = options.categoryKey as keyof NonNullable<CreatePropertyInput["categorizedPhotos"]>;
      const currentCat = formData.categorizedPhotos || {};
      const list = currentCat[catKey] || [];
      updateField("categorizedPhotos", { ...currentCat, [catKey]: [...list, localBlobUrl] });
    }

    setUploadingTarget(`${target}-${options?.categoryKey || (options?.roomIndex !== undefined ? options.roomIndex : "") || options?.docType || "default"}`);
    setUploadProgressMsg(`Uploading ${file.name}…`);

    try {
      const res = await propertyService.uploadMedia(file);
      const fileUrl = res.url;

      if (target === "video") {
        const nextVideo: PropertyVideo = {
          url: fileUrl,
          title: file.name.replace(/\.[^/.]+$/, ""),
          sizeBytes: file.size,
          mimeType: file.type,
        };
        const nextVideos = [...(formData.videos || []), nextVideo];
        updateField("videos", nextVideos);
      } else if (target === "roomVideo" && options?.roomIndex !== undefined) {
        const rooms = [...(formData.rooms || [])];
        const r = rooms[options.roomIndex];
        if (r) {
          const nextVideo: PropertyVideo = {
            url: fileUrl,
            title: file.name.replace(/\.[^/.]+$/, ""),
            sizeBytes: file.size,
            mimeType: file.type,
          };
          r.videos = [...(r.videos || []), nextVideo];
          updateField("rooms", rooms);
        }
      } else if (target === "categorizedPhoto" && options?.categoryKey) {
        const catKey = options.categoryKey as keyof NonNullable<CreatePropertyInput["categorizedPhotos"]>;
        const currentCat = formData.categorizedPhotos || {};
        const list = currentCat[catKey] || [];
        const nextList = localBlobUrl
          ? list.map((item) => (item === localBlobUrl ? fileUrl : item))
          : [...list, fileUrl];
        if (localBlobUrl) URL.revokeObjectURL(localBlobUrl);
        updateField("categorizedPhotos", { ...currentCat, [catKey]: nextList });
        // Also sync with top-level images
        updateField("images", Array.from(new Set([...formData.images.filter((img) => img !== localBlobUrl), fileUrl])));
      } else if (target === "roomPhoto" && options?.roomIndex !== undefined) {
        const rooms = [...(formData.rooms || [])];
        const r = rooms[options.roomIndex];
        if (r) {
          const nextRoomImages = localBlobUrl
            ? (r.images || []).map((img) => (img === localBlobUrl ? fileUrl : img))
            : [...(r.images || []), fileUrl];
          if (localBlobUrl) URL.revokeObjectURL(localBlobUrl);
          r.images = nextRoomImages;
          updateField("rooms", rooms);
          // Also sync with top-level images
          updateField("images", Array.from(new Set([...formData.images.filter((img) => img !== localBlobUrl), fileUrl])));
        }
      } else if (target === "document" && options?.docType) {
        const docRecord: PropertyLegalDocument = {
          documentType: options.docType,
          name: file.name,
          url: fileUrl,
          uploadedAt: new Date().toISOString(),
        };
        const legal = formData.legal || { documents: [] };
        // Replace existing document of same type or append
        const filtered = (legal.documents || []).filter((d) => d.documentType !== options.docType);
        updateField("legal", {
          ...legal,
          documents: [...filtered, docRecord],
        });
      }
    } catch (uploadErr) {
      // Revert temporary local blob preview on failure
      if (localBlobUrl) {
        URL.revokeObjectURL(localBlobUrl);
        if (target === "roomPhoto" && options?.roomIndex !== undefined) {
          const rooms = [...(formData.rooms || [])];
          const r = rooms[options.roomIndex];
          if (r) {
            r.images = (r.images || []).filter((img) => img !== localBlobUrl);
            updateField("rooms", rooms);
          }
        } else if (target === "categorizedPhoto" && options?.categoryKey) {
          const catKey = options.categoryKey as keyof NonNullable<CreatePropertyInput["categorizedPhotos"]>;
          const currentCat = formData.categorizedPhotos || {};
          const list = (currentCat[catKey] || []).filter((img) => img !== localBlobUrl);
          updateField("categorizedPhotos", { ...currentCat, [catKey]: list });
        }
      }
      setError(uploadErr instanceof ApiError ? uploadErr.message : "Upload failed. Please check the file and try again.");
    } finally {
      setUploadingTarget(null);
      setUploadProgressMsg(null);
      e.target.value = "";
    }
  };

  const removeVideo = (index: number) => {
    const nextVideos = (formData.videos || []).filter((_, i) => i !== index);
    updateField("videos", nextVideos);
  };

  const removeRoomVideo = (roomIndex: number, videoIndex: number) => {
    const rooms = [...(formData.rooms || [])];
    const r = rooms[roomIndex];
    if (r && r.videos) {
      r.videos = r.videos.filter((_, i) => i !== videoIndex);
      updateField("rooms", rooms);
    }
  };

  const removeRoomPhoto = (roomIndex: number, photoIndex: number) => {
    const rooms = [...(formData.rooms || [])];
    const r = rooms[roomIndex];
    if (r && r.images) {
      const removedUrl = r.images[photoIndex];
      r.images = r.images.filter((_, i) => i !== photoIndex);
      updateField("rooms", rooms);
      if (removedUrl) {
        updateField("images", formData.images.filter((img) => img !== removedUrl));
      }
    }
  };

  const removeCategorizedPhoto = (catKey: keyof NonNullable<CreatePropertyInput["categorizedPhotos"]>, index: number) => {
    const currentCat = formData.categorizedPhotos || {};
    const list = [...(currentCat[catKey] || [])];
    const removedUrl = list[index];
    list.splice(index, 1);
    updateField("categorizedPhotos", { ...currentCat, [catKey]: list });

    // Keep primary images array synchronized
    if (removedUrl) {
      updateField("images", formData.images.filter((img) => img !== removedUrl));
    }
  };

  const removeLegalDocument = (docType: string) => {
    const legal = formData.legal || { documents: [] };
    const filtered = (legal.documents || []).filter((d) => d.documentType !== docType);
    updateField("legal", { ...legal, documents: filtered });
  };

  // Step Validation
  const validateStep = (currentStep: number): boolean => {
    setError(null);
    const errors: Record<string, string> = {};

    if (currentStep === 1) {
      if (!formData.name.trim() || formData.name.trim().length < 2) {
        errors.name = "Property Name must be at least 2 characters.";
      }
      if (!formData.legalOwnerName || formData.legalOwnerName.trim().length < 2) {
        errors.legalOwnerName = "Property Owner / Legal Owner Name is required.";
      }
      if (!formData.description.trim() || formData.description.trim().length < 30) {
        errors.description = "Please provide a description of at least 30 characters.";
      }
    } else if (currentStep === 2) {
      if (!formData.address.trim()) {
        errors.address = "Street address is required.";
      }
      if (!formData.city.trim()) {
        errors.city = "City / Destination is required.";
      }
      if (!formData.state.trim()) {
        errors.state = "State or Region is required.";
      }
    } else if (currentStep === 3) {
      if (!formData.rooms || formData.rooms.length === 0) {
        errors.rooms = "At least one room type must be added.";
      } else {
        for (const [idx, r] of formData.rooms.entries()) {
          if (!r.name.trim()) {
            errors[`room_${idx}_name`] = `Room #${idx + 1} name is required.`;
          }
          if (r.pricePerNight <= 0) {
            errors[`room_${idx}_price`] = `Room "${r.name}" must have a nightly rate greater than 0.`;
          }
          if (r.totalRooms < 1) {
            errors[`room_${idx}_total`] = `Room "${r.name}" total room count must be at least 1.`;
          }
        }
      }
    } else if (currentStep === 4) {
      if (!formData.amenities || formData.amenities.length === 0) {
        errors.amenities = "Please select at least one property amenity.";
      }
    } else if (currentStep === 5) {
      if (!formData.images || formData.images.length === 0) {
        errors.images = "Please provide at least one photo for your property listing.";
      }
      if (formData.videos && formData.videos.length > 2) {
        errors.videos = "A maximum of 2 property videos is permitted.";
      }
    } else if (currentStep === 6) {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(formData.checkInTime)) {
        errors.checkInTime = "Check-in time must use HH:mm format (e.g. 14:00).";
      }
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(formData.checkOutTime)) {
        errors.checkOutTime = "Check-out time must use HH:mm format (e.g. 11:00).";
      }
    } else if (currentStep === 7) {
      // Finance & Legal validation
      const fin = formData.finance;
      if (!fin?.accountHolderName?.trim()) {
        errors.accountHolderName = "Bank Account Holder Name is required.";
      }
      if (!fin?.accountNumber?.trim() || !/^\d{8,25}$/.test(fin.accountNumber.trim())) {
        errors.accountNumber = "Valid Bank Account Number (8 to 25 digits) is required.";
      }
      if (!fin?.ifscCode?.trim() || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(fin.ifscCode.trim().toUpperCase())) {
        errors.ifscCode = "Valid 11-character Indian IFSC Code (e.g., HDFC0001234) is required.";
      }

      const leg = formData.legal;
      if (!leg?.panNumber?.trim() || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(leg.panNumber.trim().toUpperCase())) {
        errors.panNumber = "Valid 10-character Indian PAN Number (e.g., ABCDE1234F) is required.";
      }
      if (leg?.gstRegistered && leg?.gstin?.trim()) {
        if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(leg.gstin.trim().toUpperCase())) {
          errors.gstin = "Invalid 15-character GSTIN format. Example: 07AAAAA0000A1Z5";
        }
      }
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setError(Object.values(errors)[0]);
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(s + 1, 8));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleBack = () => {
    setError(null);
    setFieldErrors({});
    setStep((s) => Math.max(s - 1, 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    for (let s = 1; s <= 7; s++) {
      if (!validateStep(s)) {
        setStep(s);
        return;
      }
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await propertyService.createProperty(formData);
      localStorage.removeItem(DRAFT_KEY);
      setSuccessPropertyId(res.property._id);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Failed to submit property listing.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Mask sensitive financial & legal values for secure UI display
  const maskNumber = (val?: string, visibleEndCount = 4) => {
    if (!val) return "—";
    const clean = val.replace(/\s+/g, "");
    if (clean.length <= visibleEndCount) return clean;
    return `•••• •••• ${clean.slice(-visibleEndCount)}`;
  };

  const maskPan = (pan?: string) => {
    if (!pan) return "—";
    const clean = pan.trim().toUpperCase();
    if (clean.length < 5) return clean;
    return `•••••${clean.slice(-4)}`;
  };

  if (successPropertyId) {
    return (
      <div className="dashboard-panel" style={{ padding: "48px 32px", textAlign: "center", maxWidth: "680px", margin: "0 auto" }}>
        <div style={{ width: "64px", height: "64px", background: "#f2faf4", color: "#275e46", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "32px", margin: "0 auto 20px" }}>
          ✓
        </div>
        <span className="platform-eyebrow">Listing Submitted for Review</span>
        <h2 style={{ margin: "8px 0 16px", fontFamily: '"Playfair Display", Georgia, serif' }}>
          {formData.name} has been submitted.
        </h2>
        <p style={{ color: "var(--platform-muted, #666)", lineHeight: "1.7", marginBottom: "28px" }}>
          Our hospitality and compliance review team verifies legal ownership, room rates, and location details before publishing on the Ghomoo marketplace. You can track status and manage inventory from your dashboard.
        </p>
        <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/hotel-dashboard" className="platform-button platform-button-primary">
            Go to Property Dashboard <span aria-hidden="true">↗</span>
          </Link>
          <button
            type="button"
            className="platform-button platform-button-secondary"
            onClick={() => {
              setSuccessPropertyId(null);
              setFormData(initialForm);
              setStep(1);
            }}
          >
            Add another property
          </button>
        </div>
      </div>
    );
  }

  const activeSubtypes =
    formData.propertyCategory === "homestays_villas" ? HOMESTAY_SUBTYPES : HOTEL_SUBTYPES;

  return (
    <div className="dashboard-panel" style={{ maxWidth: "900px", margin: "0 auto" }}>
      {draftNotice ? (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 16px", background: "#fbf8f2", border: "1px solid #ebd9c3", borderRadius: "4px", marginBottom: "20px", fontSize: "13px", color: "#664d27" }}>
          <span>📝 Restored an unsaved listing draft from your browser.</span>
          <button type="button" onClick={clearDraft} style={{ background: "none", border: "none", textDecoration: "underline", color: "#664d27", cursor: "pointer", fontWeight: 600 }}>
            Discard draft
          </button>
        </div>
      ) : null}

      {/* Progress Steps Header (8 Steps) */}
      <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f0ede4", paddingBottom: "18px", marginBottom: "28px", overflowX: "auto" }}>
        {[
          { num: 1, label: "Basic Info" },
          { num: 2, label: "Location" },
          { num: 3, label: "Rooms & Rates" },
          { num: 4, label: "Amenities" },
          { num: 5, label: "Photos & Videos" },
          { num: 6, label: "Policies" },
          { num: 7, label: "Finance & Legal" },
          { num: 8, label: "Review" },
        ].map((item) => (
          <div
            key={item.num}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              opacity: step === item.num ? 1 : step > item.num ? 0.85 : 0.45,
              fontWeight: step === item.num ? 700 : 500,
              color: step === item.num ? "var(--platform-accent, #e86227)" : "inherit",
              fontSize: "12px",
              whiteSpace: "nowrap",
              padding: "0 6px",
            }}
          >
            <span
              style={{
                width: "22px",
                height: "22px",
                borderRadius: "50%",
                background: step === item.num ? "var(--platform-accent, #e86227)" : step > item.num ? "#275e46" : "#eee",
                color: step >= item.num ? "#fff" : "#777",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "11px",
              }}
            >
              {step > item.num ? "✓" : item.num}
            </span>
            <span>{item.label}</span>
          </div>
        ))}
      </div>

      {error ? (
        <div style={{ padding: "14px 18px", background: "#fdf2f0", border: "1px solid #f3c7c3", color: "#b8483b", borderRadius: "4px", marginBottom: "24px", fontSize: "14px" }} role="alert">
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit}>
        {/* STEP 1: Property Type & Basic Information */}
        {step === 1 && (
          <div>
            <span className="platform-eyebrow">Step 1 of 8</span>
            <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', margin: "6px 0 20px" }}>
              Property type &amp; basic information
            </h2>

            {/* Category selection: Hotel vs Homestays & Villas */}
            <div style={{ marginBottom: "22px" }}>
              <span className="platform-field-label" style={{ display: "block", marginBottom: "8px" }}>
                Property Category *
              </span>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                {[
                  { key: "hotel", title: "Hotel", desc: "Resorts, boutique hotels, lodges, palaces, and commercial stays" },
                  { key: "homestays_villas", title: "Homestays & Villas", desc: "Villas, heritage homestays, cottages, and private rooms" },
                ].map((cat) => {
                  const isSelected = formData.propertyCategory === cat.key;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => {
                        const defaultSubtype = cat.key === "homestays_villas" ? "homestay" : "hotel";
                        updateField("propertyCategory", cat.key as PropertyCategory);
                        updateField("propertySubtype", defaultSubtype);
                        updateField("propertyType", defaultSubtype as PropertyType);
                      }}
                      style={{
                        textAlign: "left",
                        padding: "16px",
                        border: isSelected ? "2px solid var(--platform-accent, #e86227)" : "1px solid #e0ded8",
                        borderRadius: "8px",
                        background: isSelected ? "#fffaf5" : "#fff",
                        cursor: "pointer",
                      }}
                    >
                      <strong style={{ fontSize: "16px", display: "block", color: isSelected ? "#e86227" : "#1c221b" }}>
                        {cat.title}
                      </strong>
                      <small style={{ color: "#666", fontSize: "12px", marginTop: "4px", display: "block" }}>
                        {cat.desc}
                      </small>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Subtypes selection cards */}
            <div style={{ marginBottom: "24px" }}>
              <span className="platform-field-label" style={{ display: "block", marginBottom: "8px" }}>
                Property Subtype *
              </span>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px" }}>
                {activeSubtypes.map((sub) => {
                  const isSelected = formData.propertySubtype === sub.value;
                  return (
                    <button
                      key={sub.value}
                      type="button"
                      onClick={() => {
                        updateField("propertySubtype", sub.value);
                        updateField("propertyType", sub.value as PropertyType);
                      }}
                      style={{
                        textAlign: "left",
                        padding: "12px 14px",
                        border: isSelected ? "2px solid var(--platform-accent, #e86227)" : "1px solid #e0ded8",
                        borderRadius: "6px",
                        background: isSelected ? "#fffaf5" : "#fff",
                        cursor: "pointer",
                        transition: "all 150ms ease",
                      }}
                    >
                      <strong style={{ display: "block", color: "#1c221b", fontSize: "14px" }}>{sub.label}</strong>
                      <small style={{ color: "#777", fontSize: "12px" }}>{sub.desc}</small>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="platform-field-label" htmlFor="prop-name">
              Property Name (Public) *
              <input
                id="prop-name"
                placeholder="e.g. The Amber Haveli Heritage Retreat"
                value={formData.name}
                onChange={(e) => updateField("name", e.target.value)}
                required
              />
              {fieldErrors.name && <span style={{ color: "#b8483b", fontSize: "12px" }}>{fieldErrors.name}</span>}
            </label>

            <div className="form-grid-two">
              <label className="platform-field-label" htmlFor="prop-legal-owner">
                Property Owner / Legal Owner Name *
                <small>Full name of the individual or entity holding property legal rights (private &amp; verified).</small>
                <input
                  id="prop-legal-owner"
                  placeholder="e.g. Rajesh Kumar Sharma"
                  value={formData.legalOwnerName}
                  onChange={(e) => updateField("legalOwnerName", e.target.value)}
                  required
                />
                {fieldErrors.legalOwnerName && (
                  <span style={{ color: "#b8483b", fontSize: "12px" }}>{fieldErrors.legalOwnerName}</span>
                )}
              </label>

              <label className="platform-field-label" htmlFor="prop-manager-name">
                Property Manager Name
                <small>Name of the managing host if different from legal owner (optional).</small>
                <input
                  id="prop-manager-name"
                  placeholder="e.g. Vikram Singh"
                  value={formData.propertyManagerName || ""}
                  onChange={(e) => updateField("propertyManagerName", e.target.value)}
                />
              </label>
            </div>

            <div className="form-grid-two">
              <label className="platform-field-label" htmlFor="prop-email">
                Contact Email
                <small>Used for reservation notifications and owner communications.</small>
                <input
                  id="prop-email"
                  type="email"
                  placeholder="host@property.com"
                  value={formData.contactEmail || ""}
                  onChange={(e) => updateField("contactEmail", e.target.value)}
                />
              </label>

              <label className="platform-field-label" htmlFor="prop-phone">
                Property Contact Phone
                <small>Public stay reception or concierge phone number.</small>
                <input
                  id="prop-phone"
                  placeholder="+91 9876543210"
                  value={formData.contactPhone || ""}
                  onChange={(e) => updateField("contactPhone", e.target.value)}
                />
              </label>
            </div>

            <label className="platform-field-label" htmlFor="prop-desc">
              Description *
              <small>Detail your property story, heritage or modern highlights, courtyard ambiance, and hospitality experience.</small>
              <textarea
                id="prop-desc"
                rows={5}
                placeholder="Set against the backdrop of the Aravalli hills, our heritage property offers quiet courtyards, traditional Jharokhas, and authentic Rajasthani dining..."
                value={formData.description}
                onChange={(e) => updateField("description", e.target.value)}
                required
              />
              {fieldErrors.description && (
                <span style={{ color: "#b8483b", fontSize: "12px" }}>{fieldErrors.description}</span>
              )}
            </label>
          </div>
        )}

        {/* STEP 2: Location & Automatic Fetching */}
        {step === 2 && (
          <div>
            <span className="platform-eyebrow">Step 2 of 8</span>
            <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', margin: "6px 0 14px" }}>
              Where is your property located?
            </h2>
            <p style={{ color: "#666", fontSize: "14px", marginBottom: "20px" }}>
              Provide accurate location details so travellers can locate your property seamlessly. Use automatic location detection or type your address manually.
            </p>

            {/* Geolocation Trigger Button */}
            <div style={{ background: "#fbf9f5", border: "1px solid #ebd9c5", borderRadius: "8px", padding: "16px", marginBottom: "24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
              <div>
                <strong style={{ color: "#173D32", display: "block" }}>📍 Automatic Location Fetching</strong>
                <span style={{ fontSize: "13px", color: "#666" }}>
                  Detect your current GPS coordinates and auto-fill address details via secure reverse geocoding.
                </span>
              </div>
              <button
                type="button"
                className="platform-button"
                style={{ background: "#173D32", color: "#fff", border: "none", display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "13px" }}
                onClick={handleUseCurrentLocation}
                disabled={locating}
              >
                {locating ? "Detecting location…" : "🧭 Use my current location"}
              </button>
            </div>

            {locationMessage && (
              <div style={{ padding: "10px 14px", background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534", borderRadius: "6px", marginBottom: "20px", fontSize: "13px" }}>
                ✓ {locationMessage}
              </div>
            )}

            <label className="platform-field-label" htmlFor="prop-addr">
              Street Address *
              <input
                id="prop-addr"
                placeholder="e.g. 12, Chandpole Bazaar, Old City"
                value={formData.address}
                onChange={(e) => updateField("address", e.target.value)}
                required
              />
              {fieldErrors.address && <span style={{ color: "#b8483b", fontSize: "12px" }}>{fieldErrors.address}</span>}
            </label>

            <div className="form-grid-two">
              <label className="platform-field-label" htmlFor="prop-locality">
                Locality / Area
                <input
                  id="prop-locality"
                  placeholder="e.g. Civil Lines, Near Hawa Mahal"
                  value={formData.locality || ""}
                  onChange={(e) => updateField("locality", e.target.value)}
                />
              </label>

              <label className="platform-field-label" htmlFor="prop-city">
                City / Destination *
                <input
                  id="prop-city"
                  placeholder="e.g. Jaipur"
                  value={formData.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  required
                />
                {fieldErrors.city && <span style={{ color: "#b8483b", fontSize: "12px" }}>{fieldErrors.city}</span>}
              </label>
            </div>

            <div className="form-grid-two">
              <label className="platform-field-label" htmlFor="prop-state">
                State / Region *
                <input
                  id="prop-state"
                  placeholder="e.g. Rajasthan"
                  value={formData.state}
                  onChange={(e) => updateField("state", e.target.value)}
                  required
                />
                {fieldErrors.state && <span style={{ color: "#b8483b", fontSize: "12px" }}>{fieldErrors.state}</span>}
              </label>

              <label className="platform-field-label" htmlFor="prop-postal">
                Postal Code (PIN)
                <input
                  id="prop-postal"
                  placeholder="302001"
                  value={formData.postalCode || ""}
                  onChange={(e) => updateField("postalCode", e.target.value)}
                />
              </label>
            </div>

            <div className="form-grid-two">
              <label className="platform-field-label" htmlFor="prop-country">
                Country
                <input
                  id="prop-country"
                  value={formData.country || "India"}
                  onChange={(e) => updateField("country", e.target.value)}
                  required
                />
              </label>

              <div style={{ display: "flex", gap: "12px" }}>
                <label className="platform-field-label" htmlFor="prop-lat" style={{ flex: 1 }}>
                  Latitude
                  <input
                    id="prop-lat"
                    type="number"
                    step="0.000001"
                    placeholder="26.9124"
                    value={formData.location?.latitude ?? ""}
                    onChange={(e) =>
                      updateField("location", {
                        ...(formData.location || {}),
                        latitude: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  />
                </label>
                <label className="platform-field-label" htmlFor="prop-lng" style={{ flex: 1 }}>
                  Longitude
                  <input
                    id="prop-lng"
                    type="number"
                    step="0.000001"
                    placeholder="75.7873"
                    value={formData.location?.longitude ?? ""}
                    onChange={(e) =>
                      updateField("location", {
                        ...(formData.location || {}),
                        longitude: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Rooms & Pricing (Multi-room support) */}
        {step === 3 && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div>
                <span className="platform-eyebrow">Step 3 of 8</span>
                <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', margin: "4px 0" }}>
                  Rooms, inventory &amp; pricing
                </h2>
              </div>
              <button
                type="button"
                className="platform-button"
                style={{ background: "#E88A43", color: "#fff", border: "none", fontSize: "13px" }}
                onClick={addRoom}
              >
                + Add room type
              </button>
            </div>
            <p style={{ color: "#666", fontSize: "14px", marginBottom: "24px" }}>
              Configure each distinct room category available at your property (e.g. Deluxe, Suite, Family). You can set specific rates, bed configurations, room sizes, and inventory counts.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
              {(formData.rooms || []).map((room, rIdx) => (
                <div
                  key={rIdx}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    padding: "20px",
                    background: "#ffffff",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #f1f5f9", paddingBottom: "12px", marginBottom: "16px" }}>
                    <strong style={{ fontSize: "16px", color: "#173D32" }}>
                      Room Type #{rIdx + 1}: {room.name || "Untitled Room"}
                    </strong>
                    {(formData.rooms || []).length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRoom(rIdx)}
                        style={{ background: "none", border: "none", color: "#dc2626", cursor: "pointer", fontSize: "13px", fontWeight: 600 }}
                      >
                        ✕ Remove room
                      </button>
                    )}
                  </div>

                  <div className="form-grid-two">
                    <label className="platform-field-label">
                      Room Type Name *
                      <input
                        placeholder="e.g. Deluxe Heritage Room"
                        value={room.name}
                        onChange={(e) => updateRoom(rIdx, { name: e.target.value })}
                        required
                      />
                    </label>

                    <label className="platform-field-label">
                      Base Nightly Rate (₹ INR) *
                      <input
                        type="number"
                        min={100}
                        max={1000000}
                        value={room.pricePerNight}
                        onChange={(e) => updateRoom(rIdx, { pricePerNight: Number(e.target.value) })}
                        required
                      />
                    </label>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "12px", marginBottom: "16px" }}>
                    <label className="platform-field-label">
                      Total Rooms *
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        value={room.totalRooms}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          updateRoom(rIdx, { totalRooms: val, availableRooms: Math.min(room.availableRooms, val) });
                        }}
                        required
                      />
                    </label>

                    <label className="platform-field-label">
                      Available Inventory *
                      <input
                        type="number"
                        min={0}
                        max={room.totalRooms}
                        value={room.availableRooms}
                        onChange={(e) => updateRoom(rIdx, { availableRooms: Number(e.target.value) })}
                        required
                      />
                    </label>

                    <label className="platform-field-label">
                      Max Guests per Room *
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={room.maxGuests}
                        onChange={(e) => updateRoom(rIdx, { maxGuests: Number(e.target.value) })}
                        required
                      />
                    </label>

                    <label className="platform-field-label">
                      Room Area
                      <div style={{ display: "flex", gap: "6px" }}>
                        <input
                          type="number"
                          min={0}
                          value={room.roomSize?.value || ""}
                          placeholder="320"
                          style={{ flex: 1 }}
                          onChange={(e) =>
                            updateRoom(rIdx, {
                              roomSize: {
                                value: Number(e.target.value || 0),
                                unit: room.roomSize?.unit || "sqft",
                              },
                            })
                          }
                        />
                        <select
                          value={room.roomSize?.unit || "sqft"}
                          onChange={(e) =>
                            updateRoom(rIdx, {
                              roomSize: {
                                value: room.roomSize?.value || 0,
                                unit: e.target.value as "sqft" | "sqm",
                              },
                            })
                          }
                          style={{ width: "80px" }}
                        >
                          <option value="sqft">sq ft</option>
                          <option value="sqm">sq m</option>
                        </select>
                      </div>
                    </label>
                  </div>

                  {/* Bed Details */}
                  <div style={{ marginBottom: "16px" }}>
                    <span className="platform-field-label" style={{ display: "block", marginBottom: "6px" }}>
                      Bed Configuration
                    </span>
                    <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                      <select
                        value={room.bedDetails?.[0]?.bedType || "double"}
                        onChange={(e) =>
                          updateRoom(rIdx, {
                            bedDetails: [
                              {
                                bedType: e.target.value as PropertyBedDetail["bedType"],
                                count: room.bedDetails?.[0]?.count || 1,
                              },
                            ],
                          })
                        }
                        style={{ maxWidth: "240px" }}
                      >
                        {BED_TYPES.map((b) => (
                          <option key={b.value} value={b.value}>
                            {b.label}
                          </option>
                        ))}
                      </select>
                      <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px" }}>
                        Count:
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={room.bedDetails?.[0]?.count || 1}
                          onChange={(e) =>
                            updateRoom(rIdx, {
                              bedDetails: [
                                {
                                  bedType: room.bedDetails?.[0]?.bedType || "double",
                                  count: Number(e.target.value),
                                },
                              ],
                            })
                          }
                          style={{ width: "65px" }}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Room Amenities Chips */}
                  <div style={{ marginBottom: "16px" }}>
                    <span className="platform-field-label" style={{ display: "block", marginBottom: "6px" }}>
                      Room Amenities
                    </span>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                      {ROOM_AMENITY_OPTIONS.map((amenity) => {
                        const hasAmenity = (room.amenities || []).includes(amenity);
                        return (
                          <button
                            key={amenity}
                            type="button"
                            onClick={() => {
                              const next = hasAmenity
                                ? (room.amenities || []).filter((a) => a !== amenity)
                                : [...(room.amenities || []), amenity];
                              updateRoom(rIdx, { amenities: next });
                            }}
                            style={{
                              padding: "6px 10px",
                              borderRadius: "4px",
                              border: hasAmenity ? "1px solid #173D32" : "1px solid #cbd5e1",
                              background: hasAmenity ? "#eef7f2" : "#ffffff",
                              color: hasAmenity ? "#173D32" : "#475569",
                              fontSize: "12px",
                              cursor: "pointer",
                            }}
                          >
                            {hasAmenity ? "✓ " : "+ "}
                            {amenity}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Room Photos */}
                  <div>
                    <span className="platform-field-label" style={{ display: "block", marginBottom: "6px" }}>
                      Room Photos
                    </span>
                    <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                      <label
                        className="platform-button platform-button-secondary"
                        style={{ cursor: "pointer", fontSize: "12px", padding: "6px 14px", margin: 0 }}
                      >
                        Upload room photo
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          style={{ display: "none" }}
                          onChange={(e) => handleFileUpload(e, "roomPhoto", { roomIndex: rIdx })}
                        />
                      </label>
                      {uploadingTarget === `roomPhoto-${rIdx}` && (
                        <small style={{ color: "#E88A43" }}>{uploadProgressMsg}</small>
                      )}
                    </div>
                    {room.images && room.images.length > 0 && (
                      <div style={{ display: "flex", gap: "8px", marginTop: "10px", overflowX: "auto" }}>
                        {room.images.map((img, i) => (
                          <div
                            key={i}
                            style={{
                              position: "relative",
                              width: "70px",
                              height: "50px",
                              borderRadius: "4px",
                              overflow: "hidden",
                              border: "1px solid #ccc",
                              flexShrink: 0,
                            }}
                          >
                            <img
                              src={resolveMediaUrl(img)}
                              alt=""
                              onError={(e) => {
                                e.currentTarget.src = DEFAULT_HOTEL_COVER;
                              }}
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                            <button
                              type="button"
                              onClick={() => removeRoomPhoto(rIdx, i)}
                              aria-label="Remove photo"
                              style={{
                                position: "absolute",
                                top: "2px",
                                right: "2px",
                                background: "rgba(0,0,0,0.65)",
                                color: "#fff",
                                border: "none",
                                borderRadius: "50%",
                                width: "16px",
                                height: "16px",
                                fontSize: "11px",
                                lineHeight: "1",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                padding: 0,
                              }}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Room Videos (Max 50 MB) */}
                  <div style={{ marginTop: "14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "6px", flexWrap: "wrap", gap: "6px" }}>
                      <span className="platform-field-label" style={{ margin: 0 }}>
                        Room Videos
                      </span>
                      <span style={{ fontSize: "12px", color: "#666" }}>
                        Max 2 videos · Up to 50 MB per video (MP4, WebM, MOV)
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                      {(!room.videos || room.videos.length < 2) && (
                        <label
                          className="platform-button platform-button-secondary"
                          style={{ cursor: "pointer", fontSize: "12px", padding: "6px 14px", margin: 0 }}
                        >
                          Upload room video
                          <input
                            type="file"
                            accept="video/mp4,video/webm,video/quicktime"
                            style={{ display: "none" }}
                            onChange={(e) => handleFileUpload(e, "roomVideo", { roomIndex: rIdx })}
                          />
                        </label>
                      )}
                      {uploadingTarget === `roomVideo-${rIdx}` && (
                        <small style={{ color: "#E88A43" }}>{uploadProgressMsg}</small>
                      )}
                    </div>
                    {room.videos && room.videos.length > 0 && (
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                          gap: "10px",
                          marginTop: "10px",
                        }}
                      >
                        {room.videos.map((vid, vIdx) => (
                          <div
                            key={vIdx}
                            style={{
                              border: "1px solid #e0ded8",
                              borderRadius: "6px",
                              padding: "8px",
                              background: "#fcfbfa",
                            }}
                          >
                            <video
                              src={resolveMediaUrl(vid.url)}
                              controls
                              style={{
                                width: "100%",
                                maxHeight: "140px",
                                borderRadius: "4px",
                                backgroundColor: "#000",
                              }}
                            />
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginTop: "6px",
                              }}
                            >
                              <span
                                style={{
                                  fontSize: "11px",
                                  color: "#666",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                  maxWidth: "140px",
                                }}
                                title={vid.title || "Room video"}
                              >
                                {vid.title || "Room video"} {vid.sizeBytes ? `(${(vid.sizeBytes / (1024 * 1024)).toFixed(1)}MB)` : ""}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeRoomVideo(rIdx, vIdx)}
                                style={{
                                  fontSize: "11px",
                                  color: "#c0392b",
                                  background: "none",
                                  border: "none",
                                  cursor: "pointer",
                                  padding: "2px 6px",
                                  fontWeight: 500,
                                }}
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP 4: Amenities */}
        {step === 4 && (
          <div>
            <span className="platform-eyebrow">Step 4 of 8</span>
            <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', margin: "6px 0 20px" }}>
              Property amenities &amp; facilities
            </h2>
            <p style={{ color: "#666", fontSize: "14px", marginBottom: "20px" }}>
              Select all conveniences available to guests across your property. Travellers frequently filter stays based on these conveniences.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "10px" }}>
              {AMENITY_OPTIONS.map((amenity) => {
                const isSelected = (formData.amenities || []).includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    onClick={() => {
                      const cur = formData.amenities || [];
                      const next = cur.includes(amenity) ? cur.filter((a) => a !== amenity) : [...cur, amenity];
                      updateField("amenities", next);
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "12px 14px",
                      border: isSelected ? "2px solid var(--platform-accent, #e86227)" : "1px solid #e0ded8",
                      background: isSelected ? "#fffaf5" : "#fff",
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontSize: "14px",
                      color: isSelected ? "var(--platform-accent, #e86227)" : "#333",
                      fontWeight: isSelected ? 600 : 400,
                      textAlign: "left",
                    }}
                  >
                    <span>{isSelected ? "✓" : "+"}</span>
                    <span>{amenity}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 5: Photos & Videos (Strict Video limits) */}
        {step === 5 && (
          <div>
            <span className="platform-eyebrow">Step 5 of 8</span>
            <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', margin: "6px 0 16px" }}>
              Photos &amp; property videos
            </h2>
            <p style={{ color: "#666", fontSize: "14px", marginBottom: "24px" }}>
              Upload imagery and walkthrough videos that capture courtyards, bedrooms, dining spaces, and architectural details.
            </p>

            {/* Section A: Categorized Property Photos */}
            <div style={{ marginBottom: "32px" }}>
              <h3 style={{ fontSize: "18px", color: "#173D32", marginBottom: "12px" }}>Property Photos</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
                {[
                  { key: "exterior", label: "Exterior & Architecture" },
                  { key: "lobby", label: "Reception & Lobby" },
                  { key: "common", label: "Common Areas & Gardens" },
                  { key: "dining", label: "Dining & Restaurant" },
                  { key: "facilities", label: "Facilities & Amenities" },
                ].map((cat) => {
                  const photos = (formData.categorizedPhotos?.[cat.key as keyof NonNullable<CreatePropertyInput["categorizedPhotos"]>] || []);
                  return (
                    <div key={cat.key} style={{ border: "1px solid #e2e8f0", borderRadius: "8px", padding: "14px", background: "#f8fafc" }}>
                      <strong style={{ display: "block", fontSize: "14px", marginBottom: "8px", color: "#334155" }}>
                        {cat.label} ({photos.length})
                      </strong>
                      <label
                        className="platform-button platform-button-secondary"
                        style={{ cursor: "pointer", fontSize: "12px", padding: "6px 12px", display: "inline-block", marginBottom: "10px" }}
                      >
                        + Add photo
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          style={{ display: "none" }}
                          onChange={(e) => handleFileUpload(e, "categorizedPhoto", { categoryKey: cat.key })}
                        />
                      </label>
                      {uploadingTarget === `categorizedPhoto-${cat.key}` && (
                        <span style={{ fontSize: "12px", color: "#E88A43", display: "block", marginBottom: "6px" }}>
                          {uploadProgressMsg}
                        </span>
                      )}
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        {photos.map((p, idx) => (
                          <div key={idx} style={{ position: "relative", width: "60px", height: "45px", borderRadius: "4px", overflow: "hidden", border: "1px solid #ccc" }}>
                            <img
                              src={resolveMediaUrl(p)}
                              alt=""
                              onError={(e) => {
                                e.currentTarget.src = DEFAULT_HOTEL_COVER;
                              }}
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                            <button
                              type="button"
                              onClick={() => removeCategorizedPhoto(cat.key as keyof NonNullable<CreatePropertyInput["categorizedPhotos"]>, idx)}
                              style={{ position: "absolute", top: 2, right: 2, background: "rgba(0,0,0,0.6)", color: "#fff", border: "none", borderRadius: "50%", width: "16px", height: "16px", fontSize: "10px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Section B: Property Videos (Strict Limits) */}
            <div style={{ background: "#fbf9f5", border: "1px solid #ebd9c5", borderRadius: "8px", padding: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", flexWrap: "wrap", gap: "8px" }}>
                <div>
                  <h3 style={{ fontSize: "18px", color: "#173D32", margin: 0 }}>
                    Property Walkthrough Videos
                  </h3>
                  <small style={{ color: "#666", display: "block", marginTop: "2px" }}>
                    Maximum <strong>2 videos</strong> per property. Up to <strong>50 MB</strong> per video (MP4, WebM, MOV).
                  </small>
                </div>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    padding: "4px 10px",
                    borderRadius: "12px",
                    background: (formData.videos || []).length >= 2 ? "#fef3c7" : "#eef7f2",
                    color: (formData.videos || []).length >= 2 ? "#b45309" : "#275e46",
                  }}
                >
                  {(formData.videos || []).length} / 2 Videos Uploaded
                </span>
              </div>

              {(formData.videos || []).length < 2 && (
                <div style={{ marginBottom: "16px" }}>
                  <label
                    className="platform-button platform-button-primary"
                    style={{ cursor: "pointer", fontSize: "13px", display: "inline-flex", alignItems: "center", gap: "8px" }}
                  >
                    📹 Upload property video (Max 50 MB)
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      style={{ display: "none" }}
                      onChange={(e) => handleFileUpload(e, "video")}
                    />
                  </label>
                  {uploadingTarget?.startsWith("video") && (
                    <span style={{ marginLeft: "12px", fontSize: "13px", color: "#E88A43" }}>
                      {uploadProgressMsg}
                    </span>
                  )}
                </div>
              )}

              {/* Video List & Previews */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
                {(formData.videos || []).map((vid, vIdx) => (
                  <div key={vIdx} style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "12px" }}>
                    <div style={{ width: "100%", height: "180px", borderRadius: "6px", overflow: "hidden", background: "#000", marginBottom: "8px" }}>
                      <video src={resolveMediaUrl(vid.url)} controls style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <strong style={{ fontSize: "13px", display: "block" }}>{vid.title || `Video #${vIdx + 1}`}</strong>
                        {vid.sizeBytes ? (
                          <small style={{ color: "#666" }}>{(vid.sizeBytes / (1024 * 1024)).toFixed(1)} MB</small>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeVideo(vIdx)}
                        style={{ background: "none", border: "none", color: "#dc2626", cursor: "pointer", fontSize: "12px", fontWeight: 600 }}
                      >
                        ✕ Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 6: Policies */}
        {step === 6 && (
          <div>
            <span className="platform-eyebrow">Step 6 of 8</span>
            <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', margin: "6px 0 16px" }}>
              Check-in, cancellation &amp; house policies
            </h2>
            <p style={{ color: "#666", fontSize: "14px", marginBottom: "24px" }}>
              Define clear property guidelines, timings, and refund conditions for visiting guests.
            </p>

            <div className="form-grid-two">
              <label className="platform-field-label" htmlFor="check-in-time">
                Check-in Time (HH:mm) *
                <input
                  id="check-in-time"
                  placeholder="14:00"
                  value={formData.checkInTime}
                  onChange={(e) => {
                    updateField("checkInTime", e.target.value);
                    if (formData.policies) {
                      updateField("policies", { ...formData.policies, checkInTime: e.target.value });
                    }
                  }}
                  required
                />
              </label>

              <label className="platform-field-label" htmlFor="check-out-time">
                Check-out Time (HH:mm) *
                <input
                  id="check-out-time"
                  placeholder="11:00"
                  value={formData.checkOutTime}
                  onChange={(e) => {
                    updateField("checkOutTime", e.target.value);
                    if (formData.policies) {
                      updateField("policies", { ...formData.policies, checkOutTime: e.target.value });
                    }
                  }}
                  required
                />
              </label>
            </div>

            {/* Cancellation Policy */}
            <div style={{ margin: "24px 0" }}>
              <span className="platform-field-label" style={{ display: "block", marginBottom: "8px" }}>
                Cancellation Policy *
              </span>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                {[
                  {
                    key: "flexible",
                    title: "Flexible",
                    desc: "Full refund if cancelled up to 24 hours prior to check-in.",
                  },
                  {
                    key: "moderate",
                    title: "Moderate",
                    desc: "Full refund up to 5 days before check-in, 50% refund thereafter.",
                  },
                  {
                    key: "strict",
                    title: "Strict",
                    desc: "50% refund up to 7 days before check-in, no refund thereafter.",
                  },
                ].map((pol) => {
                  const isSelected = formData.policies?.cancellationPolicy === pol.key;
                  return (
                    <button
                      key={pol.key}
                      type="button"
                      onClick={() =>
                        updateField("policies", {
                          ...(formData.policies || {}),
                          cancellationPolicy: pol.key as "flexible" | "moderate" | "strict",
                          cancellationDetails: pol.desc,
                        })
                      }
                      style={{
                        textAlign: "left",
                        padding: "14px",
                        borderRadius: "6px",
                        border: isSelected ? "2px solid #E88A43" : "1px solid #cbd5e1",
                        background: isSelected ? "#fffaf5" : "#ffffff",
                        cursor: "pointer",
                      }}
                    >
                      <strong style={{ display: "block", color: isSelected ? "#E88A43" : "#1c221b" }}>
                        {pol.title}
                      </strong>
                      <small style={{ color: "#666", fontSize: "12px", marginTop: "4px", display: "block" }}>
                        {pol.desc}
                      </small>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* House Rules */}
            <div style={{ border: "1px solid #e2e8f0", borderRadius: "8px", padding: "18px", marginBottom: "24px", background: "#f8fafc" }}>
              <strong style={{ fontSize: "15px", color: "#173D32", display: "block", marginBottom: "14px" }}>
                House Rules &amp; Guest Conduct
              </strong>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "14px", marginBottom: "16px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(formData.policies?.houseRules && typeof formData.policies.houseRules === "object" && formData.policies.houseRules.petsAllowed)}
                    onChange={(e) => {
                      const hr = typeof formData.policies?.houseRules === "object" ? formData.policies.houseRules : {};
                      updateField("policies", {
                        ...(formData.policies || {}),
                        houseRules: { ...hr, petsAllowed: e.target.checked },
                      });
                    }}
                  />
                  <span>🐾 Pets allowed</span>
                </label>

                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(formData.policies?.houseRules && typeof formData.policies.houseRules === "object" && formData.policies.houseRules.smokingAllowed)}
                    onChange={(e) => {
                      const hr = typeof formData.policies?.houseRules === "object" ? formData.policies.houseRules : {};
                      updateField("policies", {
                        ...(formData.policies || {}),
                        houseRules: { ...hr, smokingAllowed: e.target.checked },
                      });
                    }}
                  />
                  <span>🚭 Smoking allowed</span>
                </label>

                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(formData.policies?.houseRules && typeof formData.policies.houseRules === "object" && formData.policies.houseRules.partiesAllowed)}
                    onChange={(e) => {
                      const hr = typeof formData.policies?.houseRules === "object" ? formData.policies.houseRules : {};
                      updateField("policies", {
                        ...(formData.policies || {}),
                        houseRules: { ...hr, partiesAllowed: e.target.checked },
                      });
                    }}
                  />
                  <span>🎉 Parties / Events allowed</span>
                </label>
              </div>

              {/* Custom House Rules */}
              <div>
                <span style={{ fontSize: "13px", fontWeight: 600, display: "block", marginBottom: "6px" }}>
                  Custom House Rules
                </span>
                <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
                  <input
                    placeholder="e.g. Footwear removal inside temple room"
                    value={newRuleInput}
                    onChange={(e) => setNewRuleInput(e.target.value)}
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    className="platform-button platform-button-secondary"
                    onClick={() => {
                      if (!newRuleInput.trim()) return;
                      const hr = typeof formData.policies?.houseRules === "object" ? formData.policies.houseRules : {};
                      const rules = hr?.additionalRules || [];
                      updateField("policies", {
                        ...(formData.policies || {}),
                        houseRules: { ...hr, additionalRules: [...rules, newRuleInput.trim()] },
                      });
                      setNewRuleInput("");
                    }}
                  >
                    Add rule
                  </button>
                </div>
                {typeof formData.policies?.houseRules === "object" && formData.policies?.houseRules?.additionalRules && (
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    {formData.policies.houseRules.additionalRules.map((rule, idx) => (
                      <span key={idx} style={{ background: "#e2e8f0", padding: "4px 10px", borderRadius: "12px", fontSize: "12px", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                        {rule}
                        <button
                          type="button"
                          onClick={() => {
                            const hr = typeof formData.policies?.houseRules === "object" ? formData.policies.houseRules : {};
                            const updatedRules = (hr.additionalRules || []).filter((_, i) => i !== idx);
                            updateField("policies", {
                              ...(formData.policies || {}),
                              houseRules: { ...hr, additionalRules: updatedRules },
                            });
                          }}
                          style={{ background: "none", border: "none", cursor: "pointer", color: "#666" }}
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Child & Extra Bed Policy */}
            <div style={{ border: "1px solid #e2e8f0", borderRadius: "8px", padding: "18px", background: "#f8fafc" }}>
              <strong style={{ fontSize: "15px", color: "#173D32", display: "block", marginBottom: "12px" }}>
                Children &amp; Extra Bed Policies
              </strong>
              <div className="form-grid-two">
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(formData.policies?.childAndExtraBedPolicy?.childrenAllowed)}
                    onChange={(e) => {
                      const cb = formData.policies?.childAndExtraBedPolicy || {};
                      updateField("policies", {
                        ...(formData.policies || {}),
                        childAndExtraBedPolicy: { ...cb, childrenAllowed: e.target.checked },
                      });
                    }}
                  />
                  <span>Children allowed at stay</span>
                </label>

                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(formData.policies?.childAndExtraBedPolicy?.extraBedAvailable)}
                    onChange={(e) => {
                      const cb = formData.policies?.childAndExtraBedPolicy || {};
                      updateField("policies", {
                        ...(formData.policies || {}),
                        childAndExtraBedPolicy: { ...cb, extraBedAvailable: e.target.checked },
                      });
                    }}
                  />
                  <span>Extra bed / rollaway available on request</span>
                </label>
              </div>

              {formData.policies?.childAndExtraBedPolicy?.extraBedAvailable && (
                <div style={{ marginTop: "12px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <label className="platform-field-label">
                    Extra Bed Charge per Night (₹ INR)
                    <input
                      type="number"
                      min={0}
                      value={formData.policies.childAndExtraBedPolicy.extraBedPrice || 0}
                      onChange={(e) => {
                        const cb = formData.policies?.childAndExtraBedPolicy || {};
                        updateField("policies", {
                          ...(formData.policies || {}),
                          childAndExtraBedPolicy: { ...cb, extraBedPrice: Number(e.target.value) },
                        });
                      }}
                    />
                  </label>
                  <label className="platform-field-label">
                    Max Extra Beds per Room
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={formData.policies.childAndExtraBedPolicy.maxExtraBeds || 1}
                      onChange={(e) => {
                        const cb = formData.policies?.childAndExtraBedPolicy || {};
                        updateField("policies", {
                          ...(formData.policies || {}),
                          childAndExtraBedPolicy: { ...cb, maxExtraBeds: Number(e.target.value) },
                        });
                      }}
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 7: Finance & Legal */}
        {step === 7 && (
          <div>
            <span className="platform-eyebrow">Step 7 of 8</span>
            <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', margin: "6px 0 14px" }}>
              Finance &amp; legal registration
            </h2>

            {/* Mandatory Privacy & Security Notice */}
            <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "8px", padding: "16px", marginBottom: "24px", display: "flex", gap: "12px", alignItems: "flex-start" }}>
              <span style={{ fontSize: "20px" }}>🔒</span>
              <div style={{ fontSize: "13px", color: "#166534", lineHeight: "1.6" }}>
                <strong>Strict Privacy &amp; Payout Protection:</strong> Your bank account, PAN, and ownership documents are encrypted and restricted solely to verified administrative compliance. These details are <strong>never</strong> displayed on public hotel listings or exposed in client bundles.
              </div>
            </div>

            {/* Bank Account Details */}
            <div style={{ border: "1px solid #e2e8f0", borderRadius: "8px", padding: "20px", marginBottom: "24px", background: "#ffffff" }}>
              <h3 style={{ fontSize: "16px", color: "#173D32", margin: "0 0 16px 0" }}>
                1. Bank Account Details (for booking payouts)
              </h3>

              <div className="form-grid-two">
                <label className="platform-field-label" htmlFor="fin-acc-name">
                  Account Holder Name *
                  <input
                    id="fin-acc-name"
                    placeholder="e.g. Rajesh Kumar Sharma"
                    value={formData.finance?.accountHolderName || ""}
                    onChange={(e) =>
                      updateField("finance", {
                        ...(formData.finance || {}),
                        accountHolderName: e.target.value,
                      })
                    }
                    required
                  />
                  {fieldErrors.accountHolderName && (
                    <span style={{ color: "#b8483b", fontSize: "12px" }}>{fieldErrors.accountHolderName}</span>
                  )}
                </label>

                <label className="platform-field-label" htmlFor="fin-bank-name">
                  Bank Name
                  <input
                    id="fin-bank-name"
                    placeholder="e.g. HDFC Bank, SBI, ICICI"
                    value={formData.finance?.bankName || ""}
                    onChange={(e) =>
                      updateField("finance", {
                        ...(formData.finance || {}),
                        bankName: e.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <div className="form-grid-two">
                <label className="platform-field-label" htmlFor="fin-acc-num">
                  Bank Account Number *
                  <input
                    id="fin-acc-num"
                    placeholder="e.g. 50100234567890"
                    value={formData.finance?.accountNumber || ""}
                    onChange={(e) =>
                      updateField("finance", {
                        ...(formData.finance || {}),
                        accountNumber: e.target.value,
                      })
                    }
                    required
                  />
                  {fieldErrors.accountNumber && (
                    <span style={{ color: "#b8483b", fontSize: "12px" }}>{fieldErrors.accountNumber}</span>
                  )}
                </label>

                <label className="platform-field-label" htmlFor="fin-ifsc">
                  IFSC Code (11 alphanumeric characters) *
                  <input
                    id="fin-ifsc"
                    placeholder="e.g. HDFC0001234"
                    value={formData.finance?.ifscCode || ""}
                    onChange={(e) =>
                      updateField("finance", {
                        ...(formData.finance || {}),
                        ifscCode: e.target.value.toUpperCase(),
                      })
                    }
                    required
                  />
                  {fieldErrors.ifscCode && (
                    <span style={{ color: "#b8483b", fontSize: "12px" }}>{fieldErrors.ifscCode}</span>
                  )}
                </label>
              </div>
            </div>

            {/* PAN & GST Details */}
            <div style={{ border: "1px solid #e2e8f0", borderRadius: "8px", padding: "20px", marginBottom: "24px", background: "#ffffff" }}>
              <h3 style={{ fontSize: "16px", color: "#173D32", margin: "0 0 16px 0" }}>
                2. Tax &amp; Identity Identification
              </h3>

              <div className="form-grid-two">
                <label className="platform-field-label" htmlFor="leg-pan">
                  PAN Number (Permanent Account Number) *
                  <input
                    id="leg-pan"
                    placeholder="e.g. ABCDE1234F"
                    value={formData.legal?.panNumber || ""}
                    onChange={(e) =>
                      updateField("legal", {
                        ...(formData.legal || {}),
                        panNumber: e.target.value.toUpperCase(),
                      })
                    }
                    required
                  />
                  {fieldErrors.panNumber && (
                    <span style={{ color: "#b8483b", fontSize: "12px" }}>{fieldErrors.panNumber}</span>
                  )}
                </label>

                <div>
                  <span className="platform-field-label" style={{ display: "block", marginBottom: "8px" }}>
                    GST Registration Status
                  </span>
                  <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", marginTop: "10px", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={Boolean(formData.legal?.gstRegistered)}
                      onChange={(e) =>
                        updateField("legal", {
                          ...(formData.legal || {}),
                          gstRegistered: e.target.checked,
                        })
                      }
                    />
                    <span>My property / business is registered under GST</span>
                  </label>
                </div>
              </div>

              {formData.legal?.gstRegistered && (
                <div style={{ marginTop: "14px" }}>
                  <label className="platform-field-label" htmlFor="leg-gstin">
                    GSTIN (15-character GST Identification Number)
                    <input
                      id="leg-gstin"
                      placeholder="e.g. 07AAAAA0000A1Z5"
                      value={formData.legal?.gstin || ""}
                      onChange={(e) =>
                        updateField("legal", {
                          ...(formData.legal || {}),
                          gstin: e.target.value.toUpperCase(),
                        })
                      }
                    />
                    {fieldErrors.gstin && (
                      <span style={{ color: "#b8483b", fontSize: "12px" }}>{fieldErrors.gstin}</span>
                    )}
                  </label>
                </div>
              )}
            </div>

            {/* Legal Documents Upload */}
            <div style={{ border: "1px solid #e2e8f0", borderRadius: "8px", padding: "20px", background: "#ffffff" }}>
              <h3 style={{ fontSize: "16px", color: "#173D32", margin: "0 0 8px 0" }}>
                3. Legal &amp; Ownership Verification Documents
              </h3>
              <p style={{ color: "#666", fontSize: "13px", marginBottom: "16px" }}>
                Upload official verification files (PDF, JPG, PNG up to 15 MB). Status is labeled accurately upon submission.
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
                {[
                  { key: "ownership_proof", label: "Property Ownership / Lease Proof" },
                  { key: "identity_proof", label: "Owner Govt ID / Aadhaar" },
                  { key: "registration_cert", label: "Trade License / Tourism Reg." },
                ].map((doc) => {
                  const existingDoc = (formData.legal?.documents || []).find((d) => d.documentType === doc.key);
                  return (
                    <div key={doc.key} style={{ border: "1px dashed #cbd5e1", borderRadius: "8px", padding: "14px", background: "#f8fafc" }}>
                      <strong style={{ fontSize: "13px", display: "block", marginBottom: "4px", color: "#1e293b" }}>
                        {doc.label}
                      </strong>
                      {existingDoc ? (
                        <div style={{ marginTop: "8px" }}>
                          <span style={{ fontSize: "12px", color: "#166534", background: "#dcfce7", padding: "2px 8px", borderRadius: "4px", display: "inline-block", marginBottom: "6px" }}>
                            ✓ {existingDoc.name}
                          </span>
                          <div style={{ display: "flex", gap: "8px" }}>
                            <button
                              type="button"
                              onClick={() => removeLegalDocument(doc.key)}
                              style={{ background: "none", border: "none", color: "#dc2626", cursor: "pointer", fontSize: "12px", textDecoration: "underline" }}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div style={{ marginTop: "8px" }}>
                          <label
                            className="platform-button platform-button-secondary"
                            style={{ cursor: "pointer", fontSize: "12px", padding: "6px 12px", display: "inline-block" }}
                          >
                            + Upload document
                            <input
                              type="file"
                              accept="application/pdf,image/jpeg,image/png"
                              style={{ display: "none" }}
                              onChange={(e) => handleFileUpload(e, "document", { docType: doc.key as "ownership_proof" | "identity_proof" | "registration_cert" })}
                            />
                          </label>
                          {uploadingTarget === `document-${doc.key}` && (
                            <small style={{ display: "block", color: "#E88A43", marginTop: "4px" }}>
                              {uploadProgressMsg}
                            </small>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 8: Review & Submission */}
        {step === 8 && (
          <div>
            <span className="platform-eyebrow">Step 8 of 8</span>
            <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', margin: "6px 0 16px" }}>
              Review &amp; submit property
            </h2>
            <p style={{ color: "#666", fontSize: "14px", marginBottom: "24px" }}>
              Review all listing details before submitting. Once submitted, our team evaluates compliance before making it public.
            </p>

            <div style={{ background: "#fafafa", borderRadius: "8px", padding: "24px", display: "grid", gap: "20px", marginBottom: "24px", border: "1px solid #eee" }}>
              {/* Basic & Ownership */}
              <div style={{ borderBottom: "1px solid #eaeaea", paddingBottom: "16px" }}>
                <span style={{ fontSize: "11px", color: "#888", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 700 }}>
                  Property &amp; Legal Ownership
                </span>
                <h3 style={{ margin: "4px 0 2px" }}>{formData.name}</h3>
                <p style={{ margin: "2px 0", fontSize: "13px", color: "#555" }}>
                  <strong>Category:</strong> {formData.propertyCategory === "homestays_villas" ? "Homestays & Villas" : "Hotel"} · <strong>Subtype:</strong> {formData.propertySubtype?.toUpperCase()}
                </p>
                <p style={{ margin: "2px 0", fontSize: "13px", color: "#555" }}>
                  <strong>Legal Owner:</strong> {formData.legalOwnerName} {formData.propertyManagerName ? `(Manager: ${formData.propertyManagerName})` : ""}
                </p>
                <p style={{ margin: "2px 0", fontSize: "13px", color: "#555" }}>
                  <strong>Contact:</strong> {formData.contactEmail} · {formData.contactPhone}
                </p>
              </div>

              {/* Location */}
              <div style={{ borderBottom: "1px solid #eaeaea", paddingBottom: "16px" }}>
                <span style={{ fontSize: "11px", color: "#888", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 700 }}>
                  Location
                </span>
                <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#333" }}>
                  {formData.address}{formData.locality ? `, ${formData.locality}` : ""}, {formData.city}, {formData.state} {formData.postalCode}, {formData.country}
                </p>
                {formData.location?.latitude && (
                  <small style={{ color: "#666" }}>
                    GPS: {Number(formData.location.latitude).toFixed(4)}, {Number(formData.location.longitude).toFixed(4)}
                  </small>
                )}
              </div>

              {/* Rooms & Inventory */}
              <div style={{ borderBottom: "1px solid #eaeaea", paddingBottom: "16px" }}>
                <span style={{ fontSize: "11px", color: "#888", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 700 }}>
                  Configured Room Types ({(formData.rooms || []).length})
                </span>
                <div style={{ display: "grid", gap: "8px", marginTop: "6px" }}>
                  {(formData.rooms || []).map((r, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", background: "#fff", padding: "8px 12px", borderRadius: "6px", border: "1px solid #eee", fontSize: "13px" }}>
                      <span><strong>{r.name}</strong> ({r.totalRooms} rooms · Up to {r.maxGuests} guests)</span>
                      <strong style={{ color: "#E88A43" }}>₹{r.pricePerNight.toLocaleString("en-IN")} / night</strong>
                    </div>
                  ))}
                </div>
              </div>

              {/* Policies & Rules */}
              <div style={{ borderBottom: "1px solid #eaeaea", paddingBottom: "16px" }}>
                <span style={{ fontSize: "11px", color: "#888", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 700 }}>
                  Policies &amp; Timings
                </span>
                <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#444" }}>
                  <strong>Check-in:</strong> {formData.checkInTime} · <strong>Check-out:</strong> {formData.checkOutTime} · <strong>Cancellation:</strong> {formData.policies?.cancellationPolicy?.toUpperCase()}
                </p>
              </div>

              {/* Masked Finance & Legal details */}
              <div>
                <span style={{ fontSize: "11px", color: "#888", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 700 }}>
                  Protected Financial &amp; Legal Registration
                </span>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "6px", fontSize: "13px" }}>
                  <div>
                    <span style={{ color: "#777" }}>Bank Payout Account:</span><br />
                    <strong>{maskNumber(formData.finance?.accountNumber)}</strong> ({formData.finance?.ifscCode || "IFSC"})
                  </div>
                  <div>
                    <span style={{ color: "#777" }}>PAN Registration:</span><br />
                    <strong>{maskPan(formData.legal?.panNumber)}</strong> {formData.legal?.gstRegistered ? `· GST: ${maskNumber(formData.legal?.gstin, 5)}` : ""}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #f0ede4", paddingTop: "20px", marginTop: "30px" }}>
          {step > 1 ? (
            <button
              type="button"
              className="platform-button platform-button-secondary"
              onClick={handleBack}
              disabled={submitting}
            >
              ← Back
            </button>
          ) : (
            <div />
          )}

          {step < 8 ? (
            <button
              type="button"
              className="platform-button platform-button-primary"
              onClick={handleNext}
            >
              Next step →
            </button>
          ) : (
            <button
              type="submit"
              className="platform-button platform-button-primary"
              disabled={submitting}
            >
              {submitting ? "Submitting property…" : "Submit listing for review"} <span aria-hidden="true">↗</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
