import type {
  Destination,
  DestinationCategory,
  PriceLevel,
  TravelType,
} from "@/src/types/models";

export const destinationCategories: Array<{
  value: DestinationCategory | "all";
  label: string;
}> = [
  { value: "all", label: "All places" },
  { value: "heritage", label: "Heritage" },
  { value: "nature", label: "Nature" },
  { value: "adventure", label: "Adventure" },
  { value: "food", label: "Food" },
  { value: "religious", label: "Spiritual" },
  { value: "shopping", label: "Shopping" },
];

export const travelTypes: Array<{
  value: TravelType | "all";
  label: string;
}> = [
  { value: "all", label: "Any travel style" },
  { value: "culture", label: "Culture" },
  { value: "nature", label: "Nature" },
  { value: "adventure", label: "Adventure" },
  { value: "food", label: "Food" },
  { value: "spiritual", label: "Spiritual" },
  { value: "beach", label: "Beach" },
  { value: "wellness", label: "Wellness" },
  { value: "shopping", label: "Shopping" },
];

export const priceLevels: Array<{
  value: PriceLevel | "all";
  label: string;
}> = [
  { value: "all", label: "Any budget" },
  { value: "free", label: "Free & easy" },
  { value: "budget", label: "Budget" },
  { value: "moderate", label: "Comfort" },
  { value: "premium", label: "Premium" },
];

export const destinationSortOptions = [
  { value: "popular", label: "Most popular" },
  { value: "price-low", label: "Price: low to high" },
  { value: "price-high", label: "Price: high to low" },
  { value: "name", label: "Name: A to Z" },
] as const;

const image = (id: string, width = 1200) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

export const mockDestinations: Destination[] = [
  {
    id: "destination-jaipur",
    slug: "jaipur",
    name: "Jaipur",
    city: "Jaipur",
    state: "Rajasthan",
    region: "Rajasthan",
    country: "India",
    shortDescription:
      "Rose-coloured palaces, quiet craft lanes, and a food scene that rewards curiosity.",
    description:
      "Jaipur is a city of grand gestures and intimate details. Start with the geometry of its old city, then slow down for block-printing studios, family kitchens, and stories that have travelled through generations. With a local host, the Pink City feels less like a checklist and more like an invitation.",
    category: "heritage",
    travelTypes: ["culture", "food", "shopping"],
    priceLevel: "moderate",
    startingPrice: 1200,
    rating: 4.9,
    reviewCount: 328,
    popularityScore: 98,
    image: image("photo-1599661046827-dacff0c0f09a"),
    gallery: [
      image("photo-1599661046827-dacff0c0f09a"),
      image("photo-1477587458883-47145ed94245"),
      image("photo-1590050752117-238cb0fb12b1"),
      image("photo-1514222134-b57cbb8ce073"),
    ],
    bestTimeToVisit: ["October", "November", "February", "March"],
    estimatedVisitDuration: "3–4 days",
    nearbyAttractions: [
      {
        name: "Amber Fort",
        distance: "11 km",
        description: "A hilltop palace of courtyards, frescoes, and wide valley views.",
      },
      {
        name: "Anokhi Museum of Hand Printing",
        distance: "13 km",
        description: "A thoughtful look at Rajasthan's enduring block-printing tradition.",
      },
      {
        name: "Panna Meena ka Kund",
        distance: "11 km",
        description: "A beautiful geometric stepwell tucked below Amber Fort.",
      },
    ],
    availableExperiences: [
      "Heritage walk through the old city",
      "Family-style Rajasthani dinner",
      "Block-printing with a local artisan",
    ],
    guides: [
      {
        id: "guide-aarav",
        name: "Aarav Mehta",
        city: "Jaipur",
        languages: ["English", "Hindi"],
        specialties: ["History", "Architecture"],
        experienceYears: 8,
        rating: 4.9,
        reviewCount: 84,
        image: image("photo-1500648767791-00dcc994a43e", 500),
      },
      {
        id: "guide-kavya",
        name: "Kavya Rathore",
        city: "Jaipur",
        languages: ["English", "Hindi", "French"],
        specialties: ["Crafts", "Food"],
        experienceYears: 5,
        rating: 4.8,
        reviewCount: 61,
        image: image("photo-1531123897727-8f129e1688ce", 500),
      },
    ],
  },
  {
    id: "destination-varanasi",
    slug: "varanasi",
    name: "Varanasi",
    city: "Varanasi",
    state: "Uttar Pradesh",
    region: "Uttar Pradesh",
    country: "India",
    shortDescription:
      "A riverside city of light, ritual, music, and lanes that reveal themselves slowly.",
    description:
      "Varanasi asks you to pay attention. Dawn on the ghats, the sound of a temple bell, a silk weaver's patient hands—each moment carries a little more meaning when you experience it with someone who knows the city intimately.",
    category: "religious",
    travelTypes: ["spiritual", "culture", "food"],
    priceLevel: "budget",
    startingPrice: 900,
    rating: 4.8,
    reviewCount: 247,
    popularityScore: 94,
    image: image("photo-1561361513-2d000a50f0dc"),
    gallery: [
      image("photo-1561361513-2d000a50f0dc"),
      image("photo-1564507592333-c60657eea523"),
      image("photo-1548013146-72479768bada"),
      image("photo-1524492412937-b28074a5d7da"),
    ],
    bestTimeToVisit: ["October", "November", "December", "February"],
    estimatedVisitDuration: "2–3 days",
    nearbyAttractions: [
      {
        name: "Assi Ghat",
        distance: "2 km",
        description: "A lively southern ghat known for sunrise rituals and music.",
      },
      {
        name: "Sarnath",
        distance: "10 km",
        description: "A peaceful Buddhist site where the Buddha first taught the dharma.",
      },
      {
        name: "Ramnagar Fort",
        distance: "15 km",
        description: "A riverside fort with a curious museum and a slower rhythm.",
      },
    ],
    availableExperiences: [
      "Sunrise boat ride on the Ganges",
      "Evening ghat and old-city walk",
      "Silk weaving with a local family",
    ],
    guides: [
      {
        id: "guide-priya",
        name: "Priya Singh",
        city: "Varanasi",
        languages: ["English", "Hindi", "Bengali"],
        specialties: ["Spirituality", "Local life"],
        experienceYears: 7,
        rating: 4.9,
        reviewCount: 73,
        image: image("photo-1531123897727-8f129e1688ce", 500),
      },
    ],
  },
  {
    id: "destination-kerala-backwaters",
    slug: "kerala-backwaters",
    name: "Kerala Backwaters",
    city: "Alappuzha",
    state: "Kerala",
    region: "Kerala",
    country: "India",
    shortDescription:
      "Palm-fringed waterways, village kitchens, and a softer way to move through India.",
    description:
      "The backwaters are best discovered at an unhurried pace. Drift past coconut groves, step ashore for a toddy-tapping story, and share a home-cooked meal with a family who has lived beside these waterways for generations.",
    category: "nature",
    travelTypes: ["nature", "wellness", "food"],
    priceLevel: "premium",
    startingPrice: 2400,
    rating: 4.8,
    reviewCount: 191,
    popularityScore: 91,
    image: image("photo-1602216056096-3b40cc0c9944"),
    gallery: [
      image("photo-1602216056096-3b40cc0c9944"),
      image("photo-1593693411515-c20261bcad6e"),
      image("photo-1533632359083-018c4f7e0b43"),
      image("photo-1582510003544-4d00b7f74220"),
    ],
    bestTimeToVisit: ["September", "October", "November", "January"],
    estimatedVisitDuration: "3–5 days",
    nearbyAttractions: [
      {
        name: "Kuttanad villages",
        distance: "18 km",
        description: "Low-lying farms and canals that reveal the everyday life of the region.",
      },
      {
        name: "Marari Beach",
        distance: "15 km",
        description: "A quiet stretch of coast for a late afternoon walk and sea breeze.",
      },
      {
        name: "Pathiramanal Island",
        distance: "25 km",
        description: "A small bird-filled island reached by a scenic boat ride.",
      },
    ],
    availableExperiences: [
      "Sunset canoe through village canals",
      "Kerala cooking at a family home",
      "Ayurvedic wellness morning",
    ],
    guides: [
      {
        id: "guide-meera",
        name: "Meera Nair",
        city: "Alappuzha",
        languages: ["English", "Malayalam", "Hindi"],
        specialties: ["Village life", "Wellness"],
        experienceYears: 6,
        rating: 4.8,
        reviewCount: 57,
        image: image("photo-1534528741775-53994a69daeb", 500),
      },
    ],
  },
  {
    id: "destination-rishikesh",
    slug: "rishikesh",
    name: "Rishikesh",
    city: "Rishikesh",
    state: "Uttarakhand",
    region: "Uttarakhand",
    country: "India",
    shortDescription:
      "River mornings, forest trails, and an active welcome to the Himalayas.",
    description:
      "Rishikesh brings together movement and stillness. Walk the riverside, learn the story behind a local ashram, or trade the road for a forest trail with a guide who knows when to pause and let the landscape speak.",
    category: "adventure",
    travelTypes: ["adventure", "spiritual", "wellness", "nature"],
    priceLevel: "budget",
    startingPrice: 1100,
    rating: 4.7,
    reviewCount: 164,
    popularityScore: 88,
    image: image("photo-1587922546307-776227941871"),
    gallery: [
      image("photo-1587922546307-776227941871"),
      image("photo-1530789253388-582c481c54b0"),
      image("photo-1500534623283-312aade485b7"),
      image("photo-1500534314209-a25ddb2bd429"),
    ],
    bestTimeToVisit: ["February", "March", "October", "November"],
    estimatedVisitDuration: "3–4 days",
    nearbyAttractions: [
      {
        name: "Neer Garh Waterfall",
        distance: "6 km",
        description: "A green forest walk leading to cool mountain pools.",
      },
      {
        name: "Kunjapuri Temple",
        distance: "30 km",
        description: "A sunrise viewpoint with wide Himalayan and valley views.",
      },
      {
        name: "Beatles Ashram",
        distance: "4 km",
        description: "A quiet collection of murals and meditation cells by the river.",
      },
    ],
    availableExperiences: [
      "Guided riverside yoga morning",
      "White-water rafting introduction",
      "Forest hike and local lunch",
    ],
    guides: [
      {
        id: "guide-rohan",
        name: "Rohan Bisht",
        city: "Rishikesh",
        languages: ["English", "Hindi"],
        specialties: ["Trekking", "River life"],
        experienceYears: 9,
        rating: 4.7,
        reviewCount: 49,
        image: image("photo-1506794778202-cad84cf45f1d", 500),
      },
    ],
  },
  {
    id: "destination-udaipur",
    slug: "udaipur",
    name: "Udaipur",
    city: "Udaipur",
    state: "Rajasthan",
    region: "Rajasthan",
    country: "India",
    shortDescription:
      "Lakeside evenings, miniature paintings, and the quieter side of royal Rajasthan.",
    description:
      "Udaipur is a city made for lingering. Take in the palace silhouette from the lake, then follow a local into an artist's studio or a courtyard kitchen where the richest part of the story is often off the main road.",
    category: "heritage",
    travelTypes: ["culture", "food", "wellness"],
    priceLevel: "moderate",
    startingPrice: 1400,
    rating: 4.8,
    reviewCount: 206,
    popularityScore: 86,
    image: image("photo-1590050752117-238cb0fb12b1"),
    gallery: [
      image("photo-1590050752117-238cb0fb12b1"),
      image("photo-1587135941948-670b381f08ce"),
      image("photo-1564507592333-c60657eea523"),
      image("photo-1594736797933-d0f06ba79f2d"),
    ],
    bestTimeToVisit: ["October", "November", "February", "March"],
    estimatedVisitDuration: "2–3 days",
    nearbyAttractions: [
      {
        name: "Sajjangarh Monsoon Palace",
        distance: "8 km",
        description: "A hilltop sunset point overlooking the lakes and Aravallis.",
      },
      {
        name: "Shilpgram",
        distance: "4 km",
        description: "A living arts village celebrating folk craft and performance.",
      },
      {
        name: "Badi Lake",
        distance: "12 km",
        description: "A peaceful lake escape away from the old-city crowds.",
      },
    ],
    availableExperiences: [
      "Lakeside heritage walk",
      "Miniature painting workshop",
      "Rajasthani thali in a family home",
    ],
    guides: [
      {
        id: "guide-ishaan",
        name: "Ishaan Joshi",
        city: "Udaipur",
        languages: ["English", "Hindi"],
        specialties: ["Art", "History"],
        experienceYears: 4,
        rating: 4.8,
        reviewCount: 44,
        image: image("photo-1507003211169-0a1dd7228f2d", 500),
      },
    ],
  },
  {
    id: "destination-goa",
    slug: "goa",
    name: "Goa",
    city: "Panaji",
    state: "Goa",
    region: "Goa",
    country: "India",
    shortDescription:
      "Beyond the beaches: old quarters, village bakeries, and a slower coastal pulse.",
    description:
      "Goa has room for more than one kind of holiday. Pair a quiet morning in Fontainhas with a bakery crawl, cycle through paddy fields, or find a cove where the best plan is simply to stay until the light changes.",
    category: "nature",
    travelTypes: ["beach", "food", "culture", "wellness"],
    priceLevel: "moderate",
    startingPrice: 1600,
    rating: 4.7,
    reviewCount: 285,
    popularityScore: 84,
    image: image("photo-1512343879784-a960bf40e7f2"),
    gallery: [
      image("photo-1512343879784-a960bf40e7f2"),
      image("photo-1530789253388-582c481c54b0"),
      image("photo-1559825481-12a05cc00344"),
      image("photo-1507525428034-b723cf961d3e"),
    ],
    bestTimeToVisit: ["November", "December", "January", "February"],
    estimatedVisitDuration: "4–6 days",
    nearbyAttractions: [
      {
        name: "Fontainhas",
        distance: "1 km",
        description: "A colourful Latin Quarter of balconies, bakeries, and local stories.",
      },
      {
        name: "Chorao Island",
        distance: "15 km",
        description: "A lush island of mangroves, birdlife, and village roads.",
      },
      {
        name: "Agonda Beach",
        distance: "70 km",
        description: "A wide, restful beach for a quieter coastal afternoon.",
      },
    ],
    availableExperiences: [
      "Fontainhas architecture and bakery walk",
      "Hidden beach picnic with a local host",
      "Goan home cooking workshop",
    ],
    guides: [
      {
        id: "guide-ana",
        name: "Ana Fernandes",
        city: "Panaji",
        languages: ["English", "Konkani", "Portuguese"],
        specialties: ["Food", "Architecture"],
        experienceYears: 6,
        rating: 4.8,
        reviewCount: 68,
        image: image("photo-1544005313-94ddf0286df2", 500),
      },
    ],
  },
  {
    id: "destination-manali",
    slug: "manali",
    name: "Manali",
    city: "Manali",
    state: "Himachal Pradesh",
    region: "Himachal Pradesh",
    country: "India",
    shortDescription:
      "Mountain trails, cedar forests, and the warm welcome of the high valleys.",
    description:
      "Manali is a natural starting point for the Himalayas, but the richest days are often close to home. Follow an apple farmer through the valley, learn the rhythm of a mountain kitchen, or take a trail that ends at a view worth the climb.",
    category: "adventure",
    travelTypes: ["adventure", "nature", "food"],
    priceLevel: "moderate",
    startingPrice: 2200,
    rating: 4.7,
    reviewCount: 139,
    popularityScore: 82,
    image: image("photo-1464822759023-fed622ff2c3b"),
    gallery: [
      image("photo-1464822759023-fed622ff2c3b"),
      image("photo-1500534623283-312aade485b7"),
      image("photo-1519681393784-d120267933ba"),
      image("photo-1544735716-392fe2489ffa"),
    ],
    bestTimeToVisit: ["March", "April", "May", "October"],
    estimatedVisitDuration: "4–6 days",
    nearbyAttractions: [
      {
        name: "Old Manali",
        distance: "3 km",
        description: "A cedar-lined neighbourhood with cafés, workshops, and old homes.",
      },
      {
        name: "Solang Valley",
        distance: "13 km",
        description: "A broad valley for easy walks and mountain views.",
      },
      {
        name: "Naggar Castle",
        distance: "22 km",
        description: "A historic hilltop home with forest views and local art.",
      },
    ],
    availableExperiences: [
      "Apple orchard and village walk",
      "Himalayan trail with a mountain guide",
      "Traditional Himachali kitchen session",
    ],
    guides: [
      {
        id: "guide-tashi",
        name: "Tashi Thakur",
        city: "Manali",
        languages: ["English", "Hindi", "Pahari"],
        specialties: ["Trekking", "Local food"],
        experienceYears: 10,
        rating: 4.7,
        reviewCount: 38,
        image: image("photo-1506794778202-cad84cf45f1d", 500),
      },
    ],
  },
];

export const getDestinationBySlug = (slug: string) =>
  mockDestinations.find((destination) => destination.slug === slug);

export const getRelatedDestinations = (destination: Destination, limit = 3) =>
  mockDestinations
    .filter((candidate) => candidate.slug !== destination.slug)
    .sort((a, b) => {
      const sameCategory = Number(b.category === destination.category) - Number(a.category === destination.category);
      return sameCategory || b.popularityScore - a.popularityScore;
    })
    .slice(0, limit);
