export interface Destination {
  slug: string;
  name: string;
  tagline: string;
  region: string;
  elevation: string;
  bestSeason: string;
  travelTime: string;
  image: string;
  featuredOnHome: boolean;
  rating: number;
  highlights: string[];
  description: string;
  coordinates: string;
}

export interface HotelRoomType {
  name: string;
  price: number;
  capacity: number;
  image?: string;
  bedType?: string;
  view?: string;
  features?: string[];
}

export interface Hotel {
  slug: string;
  name: string;
  location: string;
  destinationSlug: string;
  rating: number;
  reviewsCount: number;
  pricePerNight: number;
  badge: string;
  image: string;
  featuredOnHome: boolean;
  amenities: string[];
  roomTypes: HotelRoomType[];
  description: string;
  address: string;
}

export interface TourPackage {
  slug: string;
  title: string;
  duration: string;
  days: number;
  price: number;
  destination: string;
  destinationSlug: string;
  difficulty: "Easy" | "Moderate" | "Adventure";
  groupSize: string;
  image: string;
  featuredOnHome: boolean;
  rating: number;
  reviewsCount: number;
  inclusions: string[];
  highlights: string[];
  itinerary: { day: number; title: string; summary: string }[];
  description: string;
}

export interface Testimonial {
  id: string;
  name: string;
  location: string;
  trip: string;
  rating: number;
  quote: string;
  avatar?: string;
  initials: string;
  date: string;
}

export const destinations: Destination[] = [
  {
    slug: "skardu",
    name: "Skardu",
    tagline: "Adventure & Lakes",
    region: "Baltistan Division",
    elevation: "2,228 m",
    bestSeason: "April – October",
    travelTime: "1 hr flight from Islamabad",
    image: "/images/dest-skardu.jpg",
    featuredOnHome: true,
    rating: 4.9,
    coordinates: "35.2971° N, 75.6333° E",
    highlights: [
      "Upper & Lower Kachura Lakes",
      "Shangrila Resort Reflections",
      "Katpana Cold Desert Dunes",
      "Kharpocho Fort Panorama",
    ],
    description:
      "At the confluence of the Indus and Shigar rivers, Skardu sits amid emerald Kachura lakes, the high-altitude Katpana sand dunes, and historic granite trails leading toward Baltoro and K2.",
  },
  {
    slug: "hunza",
    name: "Hunza",
    tagline: "Paradise on Earth",
    region: "Gilgit Division",
    elevation: "2,438 m",
    bestSeason: "March – November",
    travelTime: "2 hrs from Gilgit",
    image: "/images/dest-hunza.jpg",
    featuredOnHome: true,
    rating: 4.9,
    coordinates: "36.3167° N, 74.6500° E",
    highlights: [
      "700-Year-Old Baltit & Altit Forts",
      "Duikar Eagle's Nest Sunrise",
      "Karimabad Terraced Apricot Orchards",
      "Attabad Lake & Rakaposhi Viewpoint",
    ],
    description:
      "Known for stone-walled apricot terraces, 700-year-old Baltit and Altit forts, and views across Rakaposhi and Ultar Sar, Karimabad is Hunza's cultural center along the Karakoram Highway.",
  },
  {
    slug: "khaplu",
    name: "Khaplu",
    tagline: "Heritage & Culture",
    region: "Ghanche District",
    elevation: "2,600 m",
    bestSeason: "May – October",
    travelTime: "2.5 hrs east of Skardu",
    image: "/images/dest-khaplu.jpg",
    featuredOnHome: true,
    rating: 4.8,
    coordinates: "35.1611° N, 76.3322° E",
    highlights: [
      "Yabgo Khar (Khaplu Palace)",
      "Chaqchan Mosque (14th Century)",
      "Shyok River Valley Groves",
      "Gateway to Masherbrum Basecamp",
    ],
    description:
      "Former seat of the Yabgo kings of Baltistan, Khaplu preserves carved cedar mosques, mud-and-timber palace halls, and quiet willow groves along the Shyok River.",
  },
  {
    slug: "gilgit",
    name: "Gilgit",
    tagline: "Gateway to GB",
    region: "Gilgit Division",
    elevation: "1,500 m",
    bestSeason: "March – November",
    travelTime: "1 hr 15 min flight from Islamabad",
    image: "/images/dest-gilgit.jpg",
    featuredOnHome: true,
    rating: 4.7,
    coordinates: "35.9208° N, 74.3144° E",
    highlights: [
      "Danyor Suspension Bridge",
      "Kargah Buddha Rock Carving",
      "Naltar Valley Pine Lakes",
      "Three Mountain Ranges Junction",
    ],
    description:
      "Gilgit sits at the junction of the Karakoram, Himalayas, and Hindu Kush, linking historic river crossings and mountain bazaars with Naltar's pine-ringed lakes.",
  },
  {
    slug: "passu",
    name: "Passu",
    tagline: "Majestic Peaks",
    region: "Upper Hunza (Gojal)",
    elevation: "2,469 m",
    bestSeason: "April – October",
    travelTime: "1 hr north of Karimabad",
    image: "/images/dest-passu.jpg",
    featuredOnHome: true,
    rating: 4.9,
    coordinates: "36.4628° N, 74.8858° E",
    highlights: [
      "Passu Cones (Cathedral Ridge)",
      "Hussaini Suspension Bridge",
      "Batura & Passu Glaciers",
      "Karakoram Highway Scenic Drive",
    ],
    description:
      "Towered over by the jagged Cathedral Ridge of the Passu Cones, Upper Hunza's Gojal valley pairs dramatic glacier moraines with suspension footbridges over the Hunza River.",
  },
  {
    slug: "astore",
    name: "Astore",
    tagline: "Natural Beauty",
    region: "Diamer Division",
    elevation: "2,546 m",
    bestSeason: "May – September",
    travelTime: "3 hrs south of Gilgit",
    image: "/images/dest-astore.jpg",
    featuredOnHome: true,
    rating: 4.8,
    coordinates: "35.3667° N, 74.8500° E",
    highlights: [
      "Rama Meadow & Rama Lake",
      "Minimarg & Domel Meadows",
      "Nanga Parbat Rupal Face",
      "Alpine Pine & Wildflower Trails",
    ],
    description:
      "Fragrant blue-pine forests, glacial Rama Lake, and quiet summer meadows tucked along the eastern approach to Nanga Parbat's sheer Rupal wall.",
  },
  {
    slug: "fairy-meadows",
    name: "Fairy Meadows",
    tagline: "Alpine Basecamp",
    region: "Diamer District",
    elevation: "3,300 m",
    bestSeason: "May – September",
    travelTime: "Jeep from Raikot Bridge + 3 hr trek",
    image: "/images/dest-fairy-meadows.jpg",
    featuredOnHome: false,
    rating: 4.9,
    coordinates: "35.3872° N, 74.5789° E",
    highlights: [
      "Unobstructed Nanga Parbat (8,126 m) View",
      "Beyal Camp Glacier Hike",
      "Starlit Wooden Log Cabins",
      "Reflection Pond Meadow",
    ],
    description:
      "Sitting at 3,300 meters above the Raikot Gorge, Fairy Meadows offers rustic timber huts directly facing the steep snow walls of Nanga Parbat (8,126 m).",
  },
  {
    slug: "deosai-plains",
    name: "Deosai Plains",
    tagline: "Land of Giants",
    region: "Skardu / Astore Border",
    elevation: "4,114 m",
    bestSeason: "July – September",
    travelTime: "2 hrs 4x4 drive from Skardu",
    image: "/images/dest-skardu.jpg",
    featuredOnHome: false,
    rating: 4.9,
    coordinates: "34.9600° N, 75.4700° E",
    highlights: [
      "Second Highest Plateau in the World",
      "Sheosar Turquoise Lake",
      "Himalayan Brown Bear Sanctuary",
      "Bara Pani Crystal Streams",
    ],
    description:
      "At over 4,100 meters, the treeless Deosai plateau opens each July through September into wildflower plains, Sheosar Lake, and protected Himalayan brown bear habitat.",
  },
  {
    slug: "nagar-valley",
    name: "Nagar Valley",
    tagline: "Glacial Kingdom",
    region: "Nagar District",
    elevation: "2,400 m",
    bestSeason: "April – October",
    travelTime: "1.5 hrs from Gilgit",
    image: "/images/dest-hunza.jpg",
    featuredOnHome: false,
    rating: 4.8,
    coordinates: "36.2667° N, 74.7333° E",
    highlights: [
      "Hopar & Hispar Glaciers",
      "Rush Lake High-Altitude Trek",
      "Rakaposhi Base Camp",
      "Golden Peak Panoramic Trails",
    ],
    description:
      "Across the river from Karimabad, Nagar Valley leads straight to the dark ice tongues of Hopar and Hispar glaciers below Rakaposhi and Golden Peak.",
  },
  {
    slug: "shigar-valley",
    name: "Shigar Valley",
    tagline: "Fort & Cold Desert",
    region: "Shigar District",
    elevation: "2,300 m",
    bestSeason: "April – October",
    travelTime: "45 min from Skardu",
    image: "/images/dest-khaplu.jpg",
    featuredOnHome: false,
    rating: 4.8,
    coordinates: "35.4250° N, 75.7478° E",
    highlights: [
      "400-Year-Old Shigar Fort (Fong-Khar)",
      "Sarfaranga Cold Desert",
      "Amburiq Historic Mosque",
      "Trailhead to K2 & Concordia",
    ],
    description:
      "A 45-minute drive from Skardu brings you to Shigar's 17th-century Fong-Khar fort, white desert dunes at Sarfaranga, and the main approach road to Askole.",
  },
  {
    slug: "phander-valley",
    name: "Phander Valley",
    tagline: "Emerald Rivers",
    region: "Ghizer District",
    elevation: "2,900 m",
    bestSeason: "May – October",
    travelTime: "4.5 hrs west of Gilgit",
    image: "/images/dest-gilgit.jpg",
    featuredOnHome: false,
    rating: 4.8,
    coordinates: "36.1744° N, 72.9442° E",
    highlights: [
      "Phander Turquoise River Bends",
      "Khalti Lake Trout Fishing",
      "Shandur Polo Ground Access",
      "Golden Autumn Chinar Trees",
    ],
    description:
      "In upper Ghizer, the Gilgit River slows into calm turquoise bends around Phander and Khalti lakes, famed for brown trout fishing and golden autumn poplars.",
  },
  {
    slug: "attabad-lake",
    name: "Attabad Lake",
    tagline: "Turquoise Wonder",
    region: "Gojal, Hunza",
    elevation: "2,559 m",
    bestSeason: "March – November",
    travelTime: "30 min north of Karimabad",
    image: "/images/hero-gb.jpg",
    featuredOnHome: false,
    rating: 4.9,
    coordinates: "36.3106° N, 74.8225° E",
    highlights: [
      "21 km Electric-Turquoise Waters",
      "Jet Skiing & Wooden Boat Cruises",
      "Lakeside Glamping Pods",
      "Karakoram Tunnel Engineering",
    ],
    description:
      "Formed in 2010 along the Hunza River, 21-kilometer Attabad Lake winds between sheer granite cliffs and the five Karakoram Highway tunnels heading north to Gojal.",
  },
];

export const hotels: Hotel[] = [
  {
    slug: "mountain-pearl-hotel",
    name: "Mountain Pearl Hotel",
    location: "Skardu",
    destinationSlug: "skardu",
    rating: 4.8,
    reviewsCount: 120,
    pricePerNight: 12000,
    badge: "DEMO LISTING",
    image: "/images/hotel-mountain-pearl.jpg",
    featuredOnHome: true,
    address: "Kachura Boulevard, Skardu, Gilgit-Baltistan",
    amenities: [
      "Panoramic Mountain Balconies",
      "Heated Timber Suites",
      "Organic Balti & Continental Dining",
      "Complimentary Airport Transfer",
      "High-Speed StarLink Wi-Fi",
      "24/7 Hot Water & Heating",
    ],
    roomTypes: [
      {
        name: "Deluxe Valley View",
        price: 12000,
        capacity: 2,
        image: "/images/hotel-mountain-pearl.jpg",
        bedType: "1 King Bed",
        view: "Indus Basin & Mountain Ridge",
        features: ["Heated Pine Room", "Private Balcony", "Breakfast Included"],
      },
      {
        name: "Executive Karakoram Suite",
        price: 18500,
        capacity: 3,
        image: "/images/dest-skardu.jpg",
        bedType: "1 King + Sofa Lounge",
        view: "Skardu Valley Panorama",
        features: ["Separate Living Area", "Hot Water 24/7", "Airport Transfer"],
      },
      {
        name: "Family Alpine Chalet",
        price: 24000,
        capacity: 4,
        image: "/images/hotel-lake-view.jpg",
        bedType: "1 King + 2 Twin Beds",
        view: "Orchard & Mountain Terrace",
        features: ["2 Interconnected Rooms", "Central Heating", "Breakfast Included"],
      },
    ],
    description:
      "Built from local pine and hand-dressed Skardu stone, Mountain Pearl Hotel pairs warm heated rooms with clear views across the Indus basin.",
  },
  {
    slug: "hunza-horizon-resort",
    name: "Hunza Horizon Resort",
    location: "Hunza",
    destinationSlug: "hunza",
    rating: 4.7,
    reviewsCount: 98,
    pricePerNight: 15000,
    badge: "DEMO LISTING",
    image: "/images/hotel-hunza-horizon.jpg",
    featuredOnHome: true,
    address: "Duikar Hillside Road, Karimabad, Hunza",
    amenities: [
      "Sunset Terrace Overlooking Rakaposhi",
      "Private Wooden Chalets",
      "Apricot Orchard Café",
      "Bonfire & Cultural Music Nights",
      "24/7 Concierge & Jeep Desk",
      "Breakfast Included",
    ],
    roomTypes: [
      {
        name: "Orchard Chalet",
        price: 15000,
        capacity: 2,
        image: "/images/hotel-hunza-horizon.jpg",
        bedType: "1 King Bed",
        view: "Apricot Orchards & Valley",
        features: ["Timber Terrace", "Room Heater", "Breakfast Included"],
      },
      {
        name: "Rakaposhi Horizon Villa",
        price: 22000,
        capacity: 3,
        image: "/images/dest-hunza.jpg",
        bedType: "1 King + Daybed",
        view: "Ultar Sar & Rakaposhi View",
        features: ["Sunset Deck", "Private Seating", "Complimentary Tea"],
      },
      {
        name: "Royal Glass-Front Suite",
        price: 29000,
        capacity: 4,
        image: "/images/dest-passu.jpg",
        bedType: "2 Queen Beds",
        view: "270° Karakoram Peak Panorama",
        features: ["Floor-to-Ceiling Windows", "Heated Bath", "Jeep Desk Priority"],
      },
    ],
    description:
      "Set on the Duikar hillside above Karimabad's apricot orchards, Hunza Horizon Resort faces Ultar Sar and Golden Peak from private timber terraces.",
  },
  {
    slug: "khaplu-heritage-inn",
    name: "Khaplu Heritage Inn",
    location: "Khaplu",
    destinationSlug: "khaplu",
    rating: 4.6,
    reviewsCount: 85,
    pricePerNight: 10000,
    badge: "DEMO LISTING",
    image: "/images/dest-khaplu.jpg",
    featuredOnHome: true,
    address: "Palace Heritage Lane, Khaplu, Ghanche",
    amenities: [
      "Carved Walnut Wood Interiors",
      "Heritage Courtyard Garden",
      "Traditional Balti Mamtu Kitchen",
      "Guided Palace & Mosque Walks",
      "Library & Reading Lounge",
      "Free Secure Parking",
    ],
    roomTypes: [
      {
        name: "Heritage Courtyard Room",
        price: 10000,
        capacity: 2,
        image: "/images/dest-khaplu.jpg",
        bedType: "1 Queen Bed",
        view: "Walnut Courtyard Garden",
        features: ["Carved Timber Interior", "Hot Water", "Balti Breakfast"],
      },
      {
        name: "Yabgo Royal Chamber",
        price: 15500,
        capacity: 3,
        image: "/images/testimonial-fort.jpg",
        bedType: "1 King + Single Bed",
        view: "Palace Heritage Lane",
        features: ["Heritage Woodwork", "Lounge Seating", "Reading Alcove"],
      },
      {
        name: "Garden Family Pavilion",
        price: 19500,
        capacity: 4,
        image: "/images/hotel-hunza-horizon.jpg",
        bedType: "1 King + 2 Twin Beds",
        view: "Shyok Valley Gardens",
        features: ["Spacious Family Layout", "Heated Suite", "Free Parking"],
      },
    ],
    description:
      "Modeled on traditional Balti timber-and-stone architecture, Khaplu Heritage Inn features carved walnut balconies, a quiet orchard courtyard, and regional kitchen fare.",
  },
  {
    slug: "gilgit-grand-hotel",
    name: "Gilgit Grand Hotel",
    location: "Gilgit",
    destinationSlug: "gilgit",
    rating: 4.5,
    reviewsCount: 70,
    pricePerNight: 11000,
    badge: "DEMO LISTING",
    image: "/images/hotel-gilgit-grand.jpg",
    featuredOnHome: true,
    address: "River View Avenue, Jutial, Gilgit",
    amenities: [
      "Lush Manicured River Lawn",
      "Business & Expedition Lounge",
      "Multi-Cuisine Restaurant",
      "10 Min from Gilgit Airport",
      "24/7 Power Backup & Heating",
      "Private Chauffeur Desk",
    ],
    roomTypes: [
      {
        name: "Superior King Room",
        price: 11000,
        capacity: 2,
        image: "/images/hotel-gilgit-grand.jpg",
        bedType: "1 King Bed",
        view: "Manicured River Lawn",
        features: ["Work Desk", "24/7 Backup Power", "Airport Access"],
      },
      {
        name: "Grand River Suite",
        price: 16500,
        capacity: 3,
        image: "/images/dest-gilgit.jpg",
        bedType: "1 King + Lounge Sofa",
        view: "Gilgit River Front",
        features: ["Separate Lounge", "Central Heating", "Multi-Cuisine Dining"],
      },
      {
        name: "Diplomatic Family Suite",
        price: 23000,
        capacity: 4,
        image: "/images/hotel-mountain-pearl.jpg",
        bedType: "2 King Beds",
        view: "Lawn & Ridge Panorama",
        features: ["Dual Bedrooms", "Priority Transfer", "Breakfast Included"],
      },
    ],
    description:
      "A reliable base in Jutial with manicured lawns, reliable heating and backup power, and quick road access to Gilgit Airport and the Karakoram Highway.",
  },
  {
    slug: "lake-view-resort",
    name: "Lake View Resort",
    location: "Skardu",
    destinationSlug: "skardu",
    rating: 4.7,
    reviewsCount: 110,
    pricePerNight: 13000,
    badge: "DEMO LISTING",
    image: "/images/hotel-lake-view.jpg",
    featuredOnHome: true,
    address: "Upper Kachura Shoreline, Skardu",
    amenities: [
      "Direct Turquoise Lakefront",
      "Private Wooden Pier & Kayaks",
      "Fresh Trout Grill Terrace",
      "Heated Lakeside Cottages",
      "Evening Stargazing Deck",
      "Complimentary Breakfast",
    ],
    roomTypes: [
      {
        name: "Lakeside Cottage",
        price: 13000,
        capacity: 2,
        image: "/images/hotel-lake-view.jpg",
        bedType: "1 King Bed",
        view: "Upper Kachura Turquoise Water",
        features: ["Private Porch", "Heated Cottage", "Breakfast Included"],
      },
      {
        name: "Waterfront Glass Cabin",
        price: 19000,
        capacity: 2,
        image: "/images/dest-skardu.jpg",
        bedType: "1 King Bed",
        view: "Direct Pier & Shoreline",
        features: ["Lakefront Glass Doors", "Kayak Access", "Trout Grill Patio"],
      },
      {
        name: "Twin Pine Lake Villa",
        price: 26000,
        capacity: 4,
        image: "/images/hero-gb.jpg",
        bedType: "2 Queen Beds",
        view: "Panoramic Lake & Peaks",
        features: ["2 Bedrooms", "Private Deck", "Stargazing Terrace"],
      },
    ],
    description:
      "Timber cottages right on the Upper Kachura shore with a private wooden pier, heated rooms, and grilled fresh mountain trout.",
  },
  {
    slug: "passu-glacier-lodge",
    name: "Passu Glacier Lodge",
    location: "Passu",
    destinationSlug: "passu",
    rating: 4.9,
    reviewsCount: 64,
    pricePerNight: 14500,
    badge: "VERIFIED STAY",
    image: "/images/dest-passu.jpg",
    featuredOnHome: false,
    address: "Karakoram Highway Mile 142, Passu, Gojal",
    amenities: [
      "Direct View of Passu Cones",
      "Wood-Fired Lounge Hearth",
      "Gojal Organic Yak Cheese Breakfast",
      "Glacier Trekking Gear Rental",
      "High-Speed Wi-Fi",
      "EV & 4x4 Parking",
    ],
    roomTypes: [
      { name: "Cathedral Peak Room", price: 14500, capacity: 2, image: "/images/dest-passu.jpg", bedType: "1 King Bed", view: "Passu Cones Direct", features: ["Wood Hearth Lounge", "Glacier Gear Access", "Organic Breakfast"] },
      { name: "Glacier Loft Suite", price: 21000, capacity: 3, image: "/images/hotel-hunza-horizon.jpg", bedType: "1 King + Twin Bed", view: "Batura & Passu Panorama", features: ["Loft Balcony", "High-Speed Wi-Fi", "4x4 Parking"] },
    ],
    description:
      "A quiet stone-and-larch lodge directly facing the Passu Cones on KKH Mile 142, popular with photographers, hikers, and overland travelers.",
  },
  {
    slug: "rama-pine-retreat",
    name: "Rama Pine Retreat",
    location: "Astore",
    destinationSlug: "astore",
    rating: 4.6,
    reviewsCount: 52,
    pricePerNight: 9500,
    badge: "ECO LODGE",
    image: "/images/dest-astore.jpg",
    featuredOnHome: false,
    address: "Rama Meadow Trail, Astore Valley",
    amenities: [
      "Solar-Powered Eco Cabins",
      "Pine Forest Meditation Trails",
      "Campfire Evening Tea",
      "Guided Rama Lake Horse Rides",
      "Home-Cooked Mountain Cuisine",
    ],
    roomTypes: [
      { name: "Cedar Forest Cabin", price: 9500, capacity: 2, image: "/images/dest-astore.jpg", bedType: "1 Queen Bed", view: "Astore Pine Woods", features: ["Solar Power", "Home-Cooked Dinner", "Trail Access"] },
      { name: "Meadow Family Hut", price: 14500, capacity: 4, image: "/images/hotel-mountain-pearl.jpg", bedType: "2 Double Beds", view: "Rama Meadow Trail", features: ["2 Sleeping Spaces", "Evening Campfire", "Horse Ride Desk"] },
    ],
    description:
      "Solar-powered cedar cabins tucked inside Astore's pine woods near Rama Lake, offering quiet nights and home-cooked mountain meals.",
  },
  {
    slug: "nanga-parbat-timber-huts",
    name: "Nanga Parbat Timber Huts",
    location: "Fairy Meadows",
    destinationSlug: "fairy-meadows",
    rating: 4.8,
    reviewsCount: 143,
    pricePerNight: 16000,
    badge: "TOP RATED",
    image: "/images/dest-fairy-meadows.jpg",
    featuredOnHome: false,
    address: "Upper Meadow Ridge, Fairy Meadows",
    amenities: [
      "Front-Row Nanga Parbat Panorama",
      "Cozy Bukhari Wood Stoves",
      "All Meals Included",
      "Raikot Jeep & Porter Coordination",
      "Guided Beyal Camp Day Hike",
    ],
    roomTypes: [
      { name: "Alpine Log Cabin", price: 16000, capacity: 2, image: "/images/dest-fairy-meadows.jpg", bedType: "1 Double Bed", view: "Nanga Parbat Raikot Face", features: ["Wood Bukhari Stove", "All Meals Included", "Private Deck"] },
      { name: "Summit View Twin Chalet", price: 24500, capacity: 4, image: "/images/hero-gb.jpg", bedType: "2 Double Beds", view: "Upper Meadow Ridge", features: ["Spacious Timber Cabin", "Heating Included", "Porter Support"] },
    ],
    description:
      "Hand-built pinewood cabins at 3,300 meters with wood-fired bukhari stoves and direct sunrise views of Nanga Parbat.",
  },
  {
    slug: "baltit-ridge-chalets",
    name: "Baltit Ridge Chalets",
    location: "Hunza",
    destinationSlug: "hunza",
    rating: 4.9,
    reviewsCount: 89,
    pricePerNight: 18500,
    badge: "LUXURY",
    image: "/images/testimonial-fort.jpg",
    featuredOnHome: false,
    address: "Baltit Fort Cliffside, Karimabad, Hunza",
    amenities: [
      "Steps from Historic Baltit Fort",
      "Floor-to-Ceiling Valley Glass",
      "Rooftop Stargazing Observatory",
      "Private Chef Tasting Menu",
      "Heated Floors & Spa Bath",
    ],
    roomTypes: [
      { name: "Fort View Suite", price: 18500, capacity: 2, image: "/images/testimonial-fort.jpg", bedType: "1 King Bed", view: "Baltit Fort & Valley", features: ["Heated Floors", "Private Terrace", "Breakfast Included"] },
      { name: "Royal Karakoram Penthouse", price: 32000, capacity: 4, image: "/images/hotel-hunza-horizon.jpg", bedType: "2 King Beds", view: "360° Hunza Valley", features: ["Stargazing Access", "Spa Bath", "Private Dining"] },
    ],
    description:
      "Architectural sanctuary perched beside ancient Baltit Fort, uniting contemporary alpine luxury with Hunza's centuries-old stonework.",
  },
  {
    slug: "kachura-serenity-villas",
    name: "Kachura Serenity Villas",
    location: "Skardu",
    destinationSlug: "skardu",
    rating: 4.8,
    reviewsCount: 76,
    pricePerNight: 17000,
    badge: "LAKEFRONT",
    image: "/images/hero-gb.jpg",
    featuredOnHome: false,
    address: "Shangrila Peninsula, Lower Kachura, Skardu",
    amenities: [
      "Private Botanical Orchard",
      "Lakefront Verandas",
      "Private Boat Transfers",
      "Dedicated Tour Concierge",
      "Breakfast & Sunset High Tea",
    ],
    roomTypes: [
      { name: "Orchard Lake Villa", price: 17000, capacity: 2, image: "/images/hotel-lake-view.jpg", bedType: "1 King Bed", view: "Lower Kachura Water", features: ["Lakefront Veranda", "Boat Access", "High Tea Included"] },
      { name: "Presidential Peninsula Villa", price: 28000, capacity: 4, image: "/images/hero-gb.jpg", bedType: "2 Queen Beds", view: "Kachura Peninsula", features: ["Private Orchard", "2 Bedrooms", "Dedicated Concierge"] },
    ],
    description:
      "Botanical gardens, mirror-calm turquoise water, and bespoke timber villas make Kachura Serenity one of Baltistan's most photographed retreats.",
  },
  {
    slug: "rakaposhi-base-camp-lodge",
    name: "Rakaposhi Base Camp Lodge",
    location: "Nagar",
    destinationSlug: "nagar",
    rating: 4.8,
    reviewsCount: 61,
    pricePerNight: 12500,
    badge: "VERIFIED STAY",
    image: "/images/dest-hunza.jpg",
    featuredOnHome: false,
    address: "Minapin Ridge Road, Nagar Valley",
    amenities: [
      "Direct Rakaposhi Peak Views",
      "Heated Timber Rooms",
      "Apricot Orchard Terrace",
      "Trekking Guide & Porter Desk",
      "Breakfast Included",
    ],
    roomTypes: [
      { name: "Mountain View Double", price: 12500, capacity: 2, image: "/images/dest-hunza.jpg", bedType: "1 Queen Bed", view: "Rakaposhi Snow Slopes", features: ["Heated Timber Room", "Apricot Terrace", "Breakfast Included"] },
      { name: "Rakaposhi Family Suite", price: 18500, capacity: 4, image: "/images/dest-passu.jpg", bedType: "1 King + 2 Twins", view: "Minapin Glacier Ridge", features: ["Family Layout", "Trekking Desk", "24/7 Hot Water"] },
    ],
    description:
      "Set above Minapin village in Nagar District, this timber-and-stone lodge opens straight onto the snow slopes of Rakaposhi.",
  },
  {
    slug: "hopar-glacier-view-inn",
    name: "Hopar Glacier View Inn",
    location: "Nagar",
    destinationSlug: "nagar",
    rating: 4.6,
    reviewsCount: 47,
    pricePerNight: 10500,
    badge: "GLACIER VIEW",
    image: "/images/hotel-mountain-pearl.jpg",
    featuredOnHome: false,
    address: "Hopar Valley Overlook, Nagar",
    amenities: [
      "Overlooking Bualtar & Barpu Glaciers",
      "Traditional Nagar Hearth Dining",
      "Guided Glacier Walks",
      "Free 4x4 Parking",
    ],
    roomTypes: [
      { name: "Glacier Terrace Room", price: 10500, capacity: 2, image: "/images/hotel-mountain-pearl.jpg", bedType: "1 Double Bed", view: "Bualtar Glacier", features: ["Terrace Seating", "Hearth Dining", "4x4 Parking"] },
      { name: "Valley Family Cabin", price: 15500, capacity: 4, image: "/images/dest-passu.jpg", bedType: "2 Double Beds", view: "Hopar Ridge", features: ["Family Cabin", "Guided Walk Info", "Hot Water"] },
    ],
    description:
      "Quiet stone-and-pine guesthouse positioned on the ridge above Hopar Glacier, serving warm local fare for trekkers and families.",
  },
  {
    slug: "shyok-riverside-retreat",
    name: "Shyok Riverside Retreat",
    location: "Khaplu",
    destinationSlug: "khaplu",
    rating: 4.7,
    reviewsCount: 54,
    pricePerNight: 11500,
    badge: "RIVERSIDE",
    image: "/images/hotel-hunza-horizon.jpg",
    featuredOnHome: false,
    address: "Saling Bridge Road, Khaplu, Ghanche",
    amenities: [
      "Shyok Riverfront Garden",
      "Carved Cedar Suites",
      "Balti & Continental Kitchen",
      "Khaplu Palace Shuttle",
    ],
    roomTypes: [
      { name: "River View Deluxe", price: 11500, capacity: 2, image: "/images/hotel-hunza-horizon.jpg", bedType: "1 King Bed", view: "Shyok Riverfront", features: ["Cedar Suite", "River Garden", "Palace Shuttle"] },
      { name: "Orchard Family Cottage", price: 17000, capacity: 4, image: "/images/dest-khaplu.jpg", bedType: "1 King + 2 Twins", view: "Willow Groves", features: ["2 Rooms", "Balti Kitchen", "Free Parking"] },
    ],
    description:
      "Peaceful riverside cottages bordered by Khaplu's willow groves, minutes from Khaplu Palace and Chaqchan Mosque.",
  },
  {
    slug: "naltar-pine-chalets",
    name: "Naltar Pine Chalets",
    location: "Gilgit",
    destinationSlug: "gilgit",
    rating: 4.7,
    reviewsCount: 68,
    pricePerNight: 13500,
    badge: "PINE FOREST",
    image: "/images/dest-astore.jpg",
    featuredOnHome: false,
    address: "Naltar Bala Forest Road, Gilgit",
    amenities: [
      "Surrounded by Alpine Pine Forest",
      "Wood-Heated Chalets",
      "Naltar Lakes 4x4 Transfers",
      "24/7 Hot Water",
    ],
    roomTypes: [
      { name: "Pine Forest Chalet", price: 13500, capacity: 2, image: "/images/dest-astore.jpg", bedType: "1 King Bed", view: "Naltar Pine Forest", features: ["Wood Heating", "24/7 Hot Water", "Breakfast Included"] },
      { name: "Alpine Family Cabin", price: 20000, capacity: 4, image: "/images/hotel-gilgit-grand.jpg", bedType: "2 Queen Beds", view: "Naltar Bala Woods", features: ["Family Cabin", "4x4 Lake Access", "Heated Lounge"] },
    ],
    description:
      "Cozy cedar cabins in Naltar Bala offering quiet nights under tall pines and quick morning access to Satrangi and Blue lakes.",
  },
];

export const tourPackages: TourPackage[] = [
  {
    slug: "skardu-3-day-tour",
    title: "Skardu 3-Day Tour",
    duration: "3 Days",
    days: 3,
    price: 25000,
    destination: "Skardu",
    destinationSlug: "skardu",
    difficulty: "Easy",
    groupSize: "2 – 12 Guests",
    image: "/images/dest-skardu.jpg",
    featuredOnHome: true,
    rating: 4.9,
    reviewsCount: 84,
    inclusions: [
      "2 Nights Boutique Lakefront Hotel",
      "Private 4x4 Prado / HiAce Transport",
      "Daily Breakfast & Welcome Balti Dinner",
      "Skardu Airport Pick & Drop",
      "Licensed Local Mountain Guide",
    ],
    highlights: [
      "Upper & Lower Kachura Lake Boat Ride",
      "Katpana Cold Desert Sunset",
      "Shigar Fort & Amburiq Mosque",
      "Manthokha Waterfall Excursion",
    ],
    itinerary: [
      {
        day: 1,
        title: "Arrival & Kachura Lakes",
        summary:
          "Scenic arrival at Skardu Airport, check-in at Mountain Pearl Hotel, and afternoon boating across Shangrila & Upper Kachura Lake.",
      },
      {
        day: 2,
        title: "Shigar Valley & Cold Desert",
        summary:
          "Explore 17th-century Shigar Fort, walk across the wind-swept dunes of Sarfaranga Cold Desert, and catch golden hour at Katpana.",
      },
      {
        day: 3,
        title: "Manthokha Waterfall & Departure",
        summary:
          "Morning visit to Manthokha Waterfall and Satpara Lake viewpoint before airport drop-off.",
      },
    ],
    description:
      "A three-day trip covering Skardu's alpine lakes, Sarfaranga cold desert dunes, and historic Balti forts.",
  },
  {
    slug: "hunza-5-day-adventure",
    title: "Hunza 5-Day Adventure",
    duration: "5 Days",
    days: 5,
    price: 45000,
    destination: "Hunza",
    destinationSlug: "hunza",
    difficulty: "Easy",
    groupSize: "2 – 14 Guests",
    image: "/images/dest-hunza.jpg",
    featuredOnHome: true,
    rating: 4.9,
    reviewsCount: 132,
    inclusions: [
      "4 Nights in Hunza & Attabad Resorts",
      "Dedicated AC Cruiser & Fuel",
      "All Breakfasts & Cultural Bonfire Night",
      "Fort Entry Tickets Included",
      "24/7 ExploreGB Trip Concierge",
    ],
    highlights: [
      "Baltit & Altit Royal Forts",
      "Attabad Lake Cruise & Passu Cones",
      "Hussaini Suspension Bridge",
      "Khunjerab Pass Border Excursion",
    ],
    itinerary: [
      {
        day: 1,
        title: "Gilgit to Karimabad",
        summary:
          "Drive the legendary Karakoram Highway with a photo stop at Rakaposhi Viewpoint before sunset check-in at Hunza Horizon Resort.",
      },
      {
        day: 2,
        title: "Royal Forts & Eagle's Nest",
        summary:
          "Guided tour of Altit & Baltit Forts, Karimabad artisan bazaar stroll, and panoramic sunset over five 7,000m peaks from Duikar.",
      },
      {
        day: 3,
        title: "Attabad Lake & Passu Cones",
        summary:
          "Morning boat cruise on turquoise Attabad Lake, cross the thrilling Hussaini Suspension Bridge, and dine beneath Passu Cones.",
      },
      {
        day: 4,
        title: "Khunjerab Pass & Sost",
        summary:
          "Ascend to the world's highest paved border crossing at 4,693 meters inside Khunjerab National Park spotting Himalayan ibex.",
      },
      {
        day: 5,
        title: "Nagar Hopper Glacier & Farewell",
        summary:
          "Short visit to Hopar Glacier viewpoint in Nagar before returning to Gilgit for your onward flight.",
      },
    ],
    description:
      "Our signature five-day journey through Hunza & Upper Gojal combining centuries-old fortresses, glacier valleys, and turquoise lakes.",
  },
  {
    slug: "gilgit-hunza-7-day-tour",
    title: "Gilgit-Hunza 7-Day Tour",
    duration: "7 Days",
    days: 7,
    price: 65000,
    destination: "Gilgit & Hunza",
    destinationSlug: "gilgit",
    difficulty: "Moderate",
    groupSize: "2 – 12 Guests",
    image: "/images/dest-gilgit.jpg",
    featuredOnHome: true,
    rating: 4.8,
    reviewsCount: 95,
    inclusions: [
      "6 Nights Verified Hotels & Chalets",
      "Private 4x4 Transport + Naltar Jeep",
      "Daily Breakfast & Two Traditional Dinners",
      "Guided Naltar Lakes & Hunza Heritage Tours",
      "Dedicated Expedition Leader",
    ],
    highlights: [
      "Naltar Valley Rainbow Lakes",
      "Gilgit Kargah Buddha & Suspension Bridge",
      "Hunza & Gojal Complete Circuit",
      "Khunjerab National Park Safari",
    ],
    itinerary: [
      {
        day: 1,
        title: "Welcome to Gilgit",
        summary:
          "Arrive in Gilgit, explore Kargah Buddha cliff carving and Danyor Bridge, and unwind at Gilgit Grand Hotel.",
      },
      {
        day: 2,
        title: "Naltar Pine & Bashkiri Lakes",
        summary:
          "4x4 ascent into emerald pine forests to marvel at Satrangi, Blue, and Bodlok lakes before descending toward Hunza.",
      },
      {
        day: 3,
        title: "Karimabad Heritage Immersion",
        summary:
          "Visit Baltit Fort, Altit Royal Garden, and savor traditional Hunza walnut cake and apricot specialties.",
      },
      {
        day: 4,
        title: "Duikar Sunrise & Hopar Valley",
        summary:
          "Golden dawn above Hunza Valley followed by a scenic excursion across the river to Hopar Glacier in Nagar.",
      },
      {
        day: 5,
        title: "Attabad, Gulmit & Passu",
        summary:
          "Cruise Attabad Lake, visit Gulmit carpet weavers, and capture sunset light on the Passu Cathedral peaks.",
      },
      {
        day: 6,
        title: "Khunjerab Pass High-Altitude Drive",
        summary:
          "Full-day expedition up the Karakoram Highway to Khunjerab Pass and return for a farewell bonfire evening.",
      },
      {
        day: 7,
        title: "Departure via Gilgit",
        summary:
          "Morning coffee overlooking Rakaposhi and comfortable transfer to Gilgit Airport.",
      },
    ],
    description:
      "The complete northern circuit linking Gilgit's pine-wrapped Naltar lakes with Hunza's royal heritage and Gojal's glacial wonders.",
  },
  {
    slug: "khaplu-cultural-experience",
    title: "Khaplu Cultural Experience",
    duration: "5 Days",
    days: 5,
    price: 40000,
    destination: "Khaplu",
    destinationSlug: "khaplu",
    difficulty: "Easy",
    groupSize: "2 – 10 Guests",
    image: "/images/dest-khaplu.jpg",
    featuredOnHome: true,
    rating: 4.8,
    reviewsCount: 61,
    inclusions: [
      "4 Nights Heritage Inn & Skardu Stay",
      "Private SUV with Experienced Balti Driver",
      "Traditional Balti Culinary Workshop",
      "Palace & Mosque Heritage Passes",
      "Local Historian & Storyteller",
    ],
    highlights: [
      "Khaplu Palace (Yabgo Khar) Stay & Tour",
      "14th-Century Chaqchan Mosque",
      "Hushe Valley & Machulo Viewpoint",
      "Shyok River Stone-Bowl Crafts",
    ],
    itinerary: [
      {
        day: 1,
        title: "Skardu Arrival & Indus Gorge",
        summary:
          "Arrive in Skardu and trace the dramatic Shyok River gorge eastward to Khaplu Valley.",
      },
      {
        day: 2,
        title: "Khaplu Palace & Chaqchan Heritage",
        summary:
          "Walk through centuries of Tibetan-Balti woodcraft at Yabgo Khar and the historic timber Chaqchan Mosque.",
      },
      {
        day: 3,
        title: "Machulo & Masherbrum Panorama",
        summary:
          "Morning excursion toward Hushe Valley for awe-inspiring views of Masherbrum (7,821 m).",
      },
      {
        day: 4,
        title: "Balti Crafts & Shyok Riverside",
        summary:
          "Meet local stone carvers, learn authentic Balti cooking, and enjoy an acoustic folk evening.",
      },
      {
        day: 5,
        title: "Return via Shigar & Departure",
        summary:
          "Scenic morning drive back to Skardu Airport with stops at riverside viewpoints.",
      },
    ],
    description:
      "An intimate cultural odyssey into Baltistan's royal heartland, celebrating living traditions, Sufi architecture, and serene Shyok valley hospitality.",
  },
  {
    slug: "fairy-meadows-trip",
    title: "Fairy Meadows Trip",
    duration: "4 Days",
    days: 4,
    price: 38000,
    destination: "Fairy Meadows",
    destinationSlug: "fairy-meadows",
    difficulty: "Adventure",
    groupSize: "2 – 10 Guests",
    image: "/images/dest-fairy-meadows.jpg",
    featuredOnHome: true,
    rating: 4.9,
    reviewsCount: 118,
    inclusions: [
      "2 Nights Wooden Log Cabins at Fairy Meadows",
      "1 Night Riverside Hotel at Chilas / Raikot",
      "4x4 Mountain Jeep from Raikot Bridge",
      "All Meals at Fairy Meadows Included",
      "Trekking Guide & Porter Assistance",
    ],
    highlights: [
      "Iconic Raikot Bridge 4x4 Gorge Ride",
      "3-Hour Pine Forest Trek to Meadow",
      "Nanga Parbat Reflection Pond",
      "Beyal Camp & Viewpoint Day Hike",
    ],
    itinerary: [
      {
        day: 1,
        title: "Journey to Raikot Bridge",
        summary:
          "Scenic drive along the Indus River to Raikot Bridge for overnight rest and expedition briefing.",
      },
      {
        day: 2,
        title: "Jeep Ascent & Meadow Trek",
        summary:
          "Thrilling 4x4 jeep ride to Tattu village followed by a 3-hour pine trail trek opening onto Nanga Parbat's grandeur.",
      },
      {
        day: 3,
        title: "Beyal Camp & Reflection Lake",
        summary:
          "Day hike through birch forests to Beyal Camp overlooking the Raikot Glacier, plus twilight bonfire under Milky Way skies.",
      },
      {
        day: 4,
        title: "Descent & Return",
        summary:
          "Golden morning photos at the reflection pond before trekking down to Tattu and onward return.",
      },
    ],
    description:
      "Stand face-to-face with the ninth-highest mountain on Earth on this classic four-day alpine cabin adventure to Fairy Meadows and Beyal Camp.",
  },
  {
    slug: "passu-khunjerab-expedition",
    title: "Passu & Khunjerab Expedition",
    duration: "4 Days",
    days: 4,
    price: 42000,
    destination: "Passu",
    destinationSlug: "passu",
    difficulty: "Moderate",
    groupSize: "2 – 12 Guests",
    image: "/images/dest-passu.jpg",
    featuredOnHome: false,
    rating: 4.9,
    reviewsCount: 57,
    inclusions: [
      "3 Nights at Passu Glacier Lodge",
      "4x4 Transport & Khunjerab Park Permits",
      "Daily Breakfast & Yak Burger Lunch",
      "Guided Batura Glacier Trail",
    ],
    highlights: [
      "Passu Cones Golden Hour",
      "Khunjerab Pass (4,693 m)",
      "Batura Glacier White-Ice Walk",
      "Hussaini & Zarabad Bridges",
    ],
    itinerary: [
      {
        day: 1,
        title: "Arrival in Gojal",
        summary: "Scenic drive past Attabad Lake straight into dramatic Upper Hunza.",
      },
      {
        day: 2,
        title: "Batura Glacier & Passu Village",
        summary: "Guided half-day trek alongside the 57 km Batura Glacier.",
      },
      {
        day: 3,
        title: "Khunjerab National Park",
        summary: "High-altitude safari spotting Marco Polo sheep and golden marmots.",
      },
      {
        day: 4,
        title: "Hussaini Bridge & Return",
        summary: "Morning suspension bridge walk and return drive to Gilgit.",
      },
    ],
    description:
      "Focused exclusively on Upper Hunza's dramatic spires, living glaciers, and high-altitude Silk Road borderlands.",
  },
  {
    slug: "astore-rama-lakes-escape",
    title: "Astore & Rama Lakes Escape",
    duration: "4 Days",
    days: 4,
    price: 36000,
    destination: "Astore",
    destinationSlug: "astore",
    difficulty: "Easy",
    groupSize: "2 – 10 Guests",
    image: "/images/dest-astore.jpg",
    featuredOnHome: false,
    rating: 4.7,
    reviewsCount: 44,
    inclusions: [
      "3 Nights Eco Pine Cabins",
      "4x4 Jeep Through Astore & Minimarg",
      "Daily Mountain Breakfast & Dinner",
      "Local Meadow Guide",
    ],
    highlights: [
      "Rama Meadow & Emerald Rama Lake",
      "Nanga Parbat Rupal Basecamp View",
      "Tarishing Glacier Trail",
      "Lush Pine Forest Stays",
    ],
    itinerary: [
      {
        day: 1,
        title: "Gilgit to Astore Valley",
        summary: "Drive via Jaglot into Astore's terraced green gorge.",
      },
      {
        day: 2,
        title: "Rama Meadow & Lake",
        summary: "Full day exploring fragrant cedar woods and crystalline Rama Lake.",
      },
      {
        day: 3,
        title: "Tarishing & Rupal Face",
        summary: "Visit the colossal south face of Nanga Parbat from Tarishing.",
      },
      {
        day: 4,
        title: "Return to Gilgit",
        summary: "Leisurely valley morning before returning to Gilgit.",
      },
    ],
    description:
      "A peaceful pine-and-wildflower retreat exploring Astore's mirror lakes and the dramatic Rupal face of Nanga Parbat.",
  },
  {
    slug: "grand-karakoram-10-day-odyssey",
    title: "Grand Karakoram 10-Day Odyssey",
    duration: "10 Days",
    days: 10,
    price: 95000,
    destination: "Skardu, Hunza & Khaplu",
    destinationSlug: "skardu",
    difficulty: "Moderate",
    groupSize: "4 – 12 Guests",
    image: "/images/hero-gb.jpg",
    featuredOnHome: false,
    rating: 5.0,
    reviewsCount: 49,
    inclusions: [
      "9 Nights Verified Mountain Lodges",
      "All 4x4 Overland Transfers Across GB",
      "Breakfasts, Welcome & Farewell Dinners",
      "Dedicated Tour Director & Local Guides",
      "All Heritage & National Park Passes",
    ],
    highlights: [
      "Skardu, Shigar & Khaplu Circuit",
      "Deosai Plateau (Seasonal) or Indus Gorge",
      "Gilgit, Naltar & Hunza Valley",
      "Passu Cones & Khunjerab Pass",
    ],
    itinerary: [
      { day: 1, title: "Skardu Arrival", summary: "Kachura Lakes sunset & lakeside resort stay." },
      { day: 2, title: "Shigar & Cold Desert", summary: "Shigar Fort and Sarfaranga golden dunes." },
      { day: 3, title: "Khaplu Royal Valley", summary: "Khaplu Palace, Chaqchan Mosque & Shyok riverside." },
      { day: 4, title: "Deosai / Astore Crossing", summary: "High-altitude plateau crossing toward Gilgit." },
      { day: 5, title: "Naltar Lakes Day", summary: "Explore vibrant alpine lakes of Naltar." },
      { day: 6, title: "Karimabad & Forts", summary: "Baltit Fort and Eagle's Nest sunset." },
      { day: 7, title: "Attabad & Passu", summary: "Turquoise lake cruise and Passu Cones." },
      { day: 8, title: "Khunjerab Pass", summary: "World's highest paved border pass." },
      { day: 9, title: "Rakaposhi & Gilgit", summary: "Return down the Karakoram Highway." },
      { day: 10, title: "Flight Departure", summary: "Transfer to Gilgit Airport with farewell gifts." },
    ],
    description:
      "Our flagship coast-to-coast expedition uniting Baltistan's lakes and palaces with Hunza and Gojal's towering Karakoram amphitheater.",
  },
  {
    slug: "baltit-nagar-heritage-trail",
    title: "Baltit & Nagar Heritage Trail",
    duration: "6 Days",
    days: 6,
    price: 52000,
    destination: "Hunza & Nagar",
    destinationSlug: "nagar-valley",
    difficulty: "Moderate",
    groupSize: "2 – 10 Guests",
    image: "/images/testimonial-fort.jpg",
    featuredOnHome: false,
    rating: 4.8,
    reviewsCount: 38,
    inclusions: [
      "5 Nights Luxury Heritage Chalets",
      "Private 4x4 & Glacier Guide",
      "Daily Breakfast & Local Farm Lunches",
      "Fort Conservation Tour Fees",
    ],
    highlights: [
      "Baltit & Altit UNESCO Heritage Tour",
      "Hopar & Barpu Glacier Hike",
      "Rakaposhi Base Camp Excursion",
      "Attabad Evening Cruise",
    ],
    itinerary: [
      { day: 1, title: "Arrival in Karimabad", summary: "Settle into Baltit Ridge Chalets." },
      { day: 2, title: "Baltit & Altit Heritage", summary: "Architectural walk with local conservationists." },
      { day: 3, title: "Nagar & Hopar Glacier", summary: "Cross the Hunza river into ancient Nagar villages." },
      { day: 4, title: "Rakaposhi Trail", summary: "Day hike toward Tagaphari meadow beneath Rakaposhi." },
      { day: 5, title: "Attabad & Ganish Village", summary: "Visit 1,000-year-old Ganish settlements & lake cruise." },
      { day: 6, title: "Return to Gilgit", summary: "Scenic morning highway transfer." },
    ],
    description:
      "A slower, deeply immersive cultural and glacier-walking itinerary across twin kingdoms on opposite banks of the Hunza River.",
  },
];

export const testimonials: Testimonial[] = [
  {
    id: "sarah-khan",
    name: "Sarah Khan",
    location: "Lahore, Pakistan",
    trip: "Hunza 5-Day Adventure",
    rating: 5,
    quote:
      "ExploreGB made our Hunza trip unforgettable! Amazing service and beautiful stays.",
    avatar: "/images/avatar-sarah.jpg",
    initials: "SK",
    date: "October 2025",
  },
  {
    id: "zainab-bilal",
    name: "Zainab & Bilal Tariq",
    location: "Islamabad, Pakistan",
    trip: "Skardu 3-Day Tour",
    rating: 5,
    quote:
      "Waking up beside Upper Kachura at Lake View Resort was peaceful, and every transfer and check-in ran on time.",
    initials: "ZT",
    date: "September 2025",
  },
  {
    id: "kamran-qureshi",
    name: "Dr. Kamran Qureshi",
    location: "Karachi, Pakistan",
    trip: "Khaplu Cultural Experience",
    rating: 5,
    quote:
      "From Khaplu Heritage Inn's carved walnut courtyard to quiet Shyok river viewpoints, the local guides shared history we never would have found online.",
    initials: "KQ",
    date: "August 2025",
  },
  {
    id: "elena-rostova",
    name: "Elena Rostova",
    location: "Munich, Germany",
    trip: "Fairy Meadows Trip",
    rating: 5,
    quote:
      "Safe, warm, and breathtakingly well organized. Watching sunrise hit Nanga Parbat from our log cabin at Fairy Meadows was the highlight of my year.",
    initials: "ER",
    date: "July 2025",
  },
];

export const whyChooseFeatures = [
  {
    title: "Explore Stunning Destinations",
    description: "Mountain valleys, glacial lakes, and ancient forts across all 10 districts of GB.",
    icon: "mountain",
  },
  {
    title: "Trusted Hotels & Partners",
    description: "Hand-verified mountain lodges, heritage inns, and lakeside chalets.",
    icon: "hotel",
  },
  {
    title: "Secure Bookings & Payments",
    description: "Transparent PKR pricing, instant confirmations, and flexible rescheduling.",
    icon: "shield",
  },
  {
    title: "24/7 Customer Support",
    description: "Dedicated Gilgit & Skardu ground teams on call throughout your journey.",
    icon: "headset",
  },
] as const;

export function formatPKR(amount: number): string {
  return `PKR ${amount.toLocaleString("en-US")}`;
}
