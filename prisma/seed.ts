import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { UNSPLASH_POOL, AMENITIES_LIST } from "../src/lib/constants";
import { calculateBookingPrice, type DurationType } from "../src/lib/engines/pricing";

const prisma = new PrismaClient();

interface SeedListingSpec {
  slug: string;
  title: string;
  tagline: string;
  spaceType: "OFFICE" | "COWORKING" | "SHOP" | "KIOSK" | "WAREHOUSE" | "STUDIO" | "EVENT_POPUP" | "MEETING_ROOM";
  city: "Delhi" | "Gurugram" | "Noida" | "Faridabad" | "Ghaziabad" | "Sonipat";
  area: string;
  address: string;
  pincode: string;
  lat: number;
  lng: number;
  sqFt: number;
  capacity: number;
  monthlyPrice: number;
  dailyPrice: number;
  hourlyPrice?: number;
  verified?: boolean;
  tier?: "STANDARD" | "FEATURED" | "SPOTLIGHT";
  policy?: "FLEXIBLE" | "MODERATE" | "STRICT";
}

const DEMO_LISTINGS: SeedListingSpec[] = [
  // GURUGRAM (9)
  {
    slug: "cyberhub-emerald-suite-gurugram",
    title: "CyberHub Emerald Glass Suite",
    tagline: "Plug-and-play 14-seat executive office near CyberHub Metro",
    spaceType: "OFFICE",
    city: "Gurugram",
    area: "DLF Cyber City",
    address: "Tower B, 6th Floor, DLF Cyber City Phase II, Gurugram",
    pincode: "122002",
    lat: 28.495,
    lng: 77.0895,
    sqFt: 1150,
    capacity: 14,
    monthlyPrice: 74000,
    dailyPrice: 4200,
    hourlyPrice: 800,
    verified: true,
    tier: "SPOTLIGHT",
    policy: "FLEXIBLE",
  },
  {
    slug: "golf-course-road-desks-gurugram",
    title: "Horizon Walk Coworking Pods",
    tagline: "Sunlit dedicated desks with dual-ISP fiber & phone booths",
    spaceType: "COWORKING",
    city: "Gurugram",
    area: "Golf Course Road",
    address: "One Horizon Center Annexe, Sector 43, Gurugram",
    pincode: "122002",
    lat: 28.4508,
    lng: 77.0972,
    sqFt: 2400,
    capacity: 30,
    monthlyPrice: 12500,
    dailyPrice: 750,
    hourlyPrice: 200,
    verified: true,
    tier: "FEATURED",
    policy: "FLEXIBLE",
  },
  {
    slug: "galleria-boutique-storefront-gurugram",
    title: "Galleria High-Street Retail Corner",
    tagline: "Glass-front retail shop ideal for D2C fashion & wellness brands",
    spaceType: "SHOP",
    city: "Gurugram",
    area: "DLF Phase IV",
    address: "Ground Level, Galleria Market Arcade, DLF Phase IV, Gurugram",
    pincode: "122009",
    lat: 28.4682,
    lng: 77.0819,
    sqFt: 480,
    capacity: 18,
    monthlyPrice: 92000,
    dailyPrice: 5200,
    verified: true,
    tier: "FEATURED",
    policy: "MODERATE",
  },
  {
    slug: "ambience-atrium-kiosk-gurugram",
    title: "MG Road Metro Atrium Kiosk",
    tagline: "High-visibility retail kiosk module for FMCG & gadget sampling",
    spaceType: "KIOSK",
    city: "Gurugram",
    area: "MG Road",
    address: "Central Concourse, MGF Metropolitan Mall, MG Road, Gurugram",
    pincode: "122002",
    lat: 28.4807,
    lng: 77.0801,
    sqFt: 110,
    capacity: 4,
    monthlyPrice: 36000,
    dailyPrice: 2100,
    hourlyPrice: 450,
    verified: true,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },
  {
    slug: "udyog-vihar-fulfillment-bay-gurugram",
    title: "Udyog Vihar Micro-Fulfillment Hub",
    tagline: "Clean ground-floor e-commerce dark store with loading bay",
    spaceType: "WAREHOUSE",
    city: "Gurugram",
    area: "Udyog Vihar Phase IV",
    address: "Plot 214, Udyog Vihar Phase IV, Gurugram",
    pincode: "122015",
    lat: 28.4998,
    lng: 77.078,
    sqFt: 3200,
    capacity: 15,
    monthlyPrice: 88000,
    dailyPrice: 4800,
    verified: true,
    tier: "STANDARD",
    policy: "MODERATE",
  },
  {
    slug: "sohna-road-creator-loft-gurugram",
    title: "Sohna Road Cyclorama & Podcast Studio",
    tagline: "Acoustic-treated shoot floor with green screen & lighting grid",
    spaceType: "STUDIO",
    city: "Gurugram",
    area: "Sector 48, Sohna Road",
    address: "JMD Megapolis Tower, Unit 312, Sector 48, Gurugram",
    pincode: "122018",
    lat: 28.4198,
    lng: 77.0379,
    sqFt: 850,
    capacity: 12,
    monthlyPrice: 54000,
    dailyPrice: 3400,
    hourlyPrice: 750,
    verified: true,
    tier: "FEATURED",
    policy: "FLEXIBLE",
  },
  {
    slug: "sector-29-popup-courtyard-gurugram",
    title: "Sector 29 Courtyard Pop-up Gallery",
    tagline: "Weekend trunk show, launch & experiential brand activation space",
    spaceType: "EVENT_POPUP",
    city: "Gurugram",
    area: "Sector 29",
    address: "Leisure Valley Enclave, Plot 19, Sector 29, Gurugram",
    pincode: "122001",
    lat: 28.4675,
    lng: 77.0631,
    sqFt: 1800,
    capacity: 75,
    monthlyPrice: 135000,
    dailyPrice: 9500,
    hourlyPrice: 1800,
    verified: true,
    tier: "SPOTLIGHT",
    policy: "MODERATE",
  },
  {
    slug: "cyber-park-boardroom-gurugram",
    title: "Cyber Park 16-Seat Executive Boardroom",
    tagline: "4K video conferencing, acoustic glass & complimentary barista coffee",
    spaceType: "MEETING_ROOM",
    city: "Gurugram",
    area: "Sector 62",
    address: "Emaar Digital Greens, Tower A, Sector 61/62, Gurugram",
    pincode: "122102",
    lat: 28.4105,
    lng: 77.097,
    sqFt: 520,
    capacity: 16,
    monthlyPrice: 48000,
    dailyPrice: 3600,
    hourlyPrice: 900,
    verified: true,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },
  {
    slug: "golf-course-ext-team-cabin-gurugram",
    title: "Golf Course Ext. 10-Seat Startup Cabin",
    tagline: "Ready-to-move 10-seater glass cabin with zero lock-in",
    spaceType: "OFFICE",
    city: "Gurugram",
    area: "Sector 65",
    address: "M3M Urbana Business Park, Sector 67/65, Gurugram",
    pincode: "122101",
    lat: 28.3991,
    lng: 77.0655,
    sqFt: 780,
    capacity: 10,
    monthlyPrice: 52000,
    dailyPrice: 2900,
    hourlyPrice: 600,
    verified: true,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },

  // DELHI (10)
  {
    slug: "connaught-place-heritage-office-delhi",
    title: "Connaught Place Outer Circle Suite",
    tagline: "Prestigious central Delhi address steps from Rajiv Chowk Metro",
    spaceType: "OFFICE",
    city: "Delhi",
    area: "Connaught Place",
    address: "Block M, 2nd Floor, Outer Circle, Connaught Place, New Delhi",
    pincode: "110001",
    lat: 28.6315,
    lng: 77.2167,
    sqFt: 1400,
    capacity: 18,
    monthlyPrice: 96000,
    dailyPrice: 5500,
    hourlyPrice: 1100,
    verified: true,
    tier: "SPOTLIGHT",
    policy: "MODERATE",
  },
  {
    slug: "hauz-khas-creative-cowork-delhi",
    title: "Hauz Khas Terrace Coworking Studio",
    tagline: "Boutique coworking lounge for design, SaaS & consulting teams",
    spaceType: "COWORKING",
    city: "Delhi",
    area: "Hauz Khas",
    address: "Aurobindo Marg, Near Green Park Metro, Hauz Khas, New Delhi",
    pincode: "110016",
    lat: 28.5535,
    lng: 77.2066,
    sqFt: 1650,
    capacity: 24,
    monthlyPrice: 14000,
    dailyPrice: 850,
    hourlyPrice: 220,
    verified: true,
    tier: "FEATURED",
    policy: "FLEXIBLE",
  },
  {
    slug: "khan-market-lane-boutique-delhi",
    title: "South Ex Designer Pop-up Shop",
    tagline: "Street-facing showroom with track lighting & storage mezzanine",
    spaceType: "SHOP",
    city: "Delhi",
    area: "South Extension II",
    address: "M-Block Market Frontage, South Extension II, New Delhi",
    pincode: "110049",
    lat: 28.5678,
    lng: 77.2216,
    sqFt: 620,
    capacity: 22,
    monthlyPrice: 115000,
    dailyPrice: 6800,
    verified: true,
    tier: "FEATURED",
    policy: "MODERATE",
  },
  {
    slug: "saket-select-walkway-kiosk-delhi",
    title: "Saket District Centre Retail Kiosk",
    tagline: "Modular wooden & glass kiosk ideal for coffee, skincare & accessories",
    spaceType: "KIOSK",
    city: "Delhi",
    area: "Saket",
    address: "Press Enclave Marg Courtyard, Saket, New Delhi",
    pincode: "110017",
    lat: 28.5285,
    lng: 77.2193,
    sqFt: 95,
    capacity: 3,
    monthlyPrice: 32000,
    dailyPrice: 1900,
    hourlyPrice: 400,
    verified: true,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },
  {
    slug: "okhla-phase-3-logistics-hub-delhi",
    title: "Okhla Phase III Quick-Commerce Hub",
    tagline: "24/7 accessible storage & dispatch bay with 3-phase power",
    spaceType: "WAREHOUSE",
    city: "Delhi",
    area: "Okhla Phase III",
    address: "Plot B-48, Okhla Industrial Estate Phase III, New Delhi",
    pincode: "110020",
    lat: 28.5471,
    lng: 77.2725,
    sqFt: 2800,
    capacity: 12,
    monthlyPrice: 78000,
    dailyPrice: 4100,
    verified: true,
    tier: "STANDARD",
    policy: "MODERATE",
  },
  {
    slug: "shahpur-jat-daylight-studio-delhi",
    title: "Shahpur Jat Daylight Lookbook Studio",
    tagline: "Arch windows, curated props, steamer & hair-makeup vanity room",
    spaceType: "STUDIO",
    city: "Delhi",
    area: "Shahpur Jat",
    address: "Gali 4, Dada Jungi House Lane, Shahpur Jat, New Delhi",
    pincode: "110049",
    lat: 28.5489,
    lng: 77.2141,
    sqFt: 950,
    capacity: 15,
    monthlyPrice: 62000,
    dailyPrice: 3900,
    hourlyPrice: 850,
    verified: true,
    tier: "FEATURED",
    policy: "FLEXIBLE",
  },
  {
    slug: "mehrauli-garden-event-loft-delhi",
    title: "Mehrauli Glasshouse Event & Launch Space",
    tagline: "Architectural indoor-outdoor space for founder mixers & trunk shows",
    spaceType: "EVENT_POPUP",
    city: "Delhi",
    area: "Mehrauli",
    address: "One Style Mile Lane, Kalka Das Marg, Mehrauli, New Delhi",
    pincode: "110030",
    lat: 28.5245,
    lng: 77.1855,
    sqFt: 2200,
    capacity: 90,
    monthlyPrice: 155000,
    dailyPrice: 11500,
    hourlyPrice: 2200,
    verified: true,
    tier: "SPOTLIGHT",
    policy: "STRICT",
  },
  {
    slug: "nehru-place-conference-suite-delhi",
    title: "Nehru Place Tech Summit Room",
    tagline: "20-seat presentation & training room near Nehru Enclave Metro",
    spaceType: "MEETING_ROOM",
    city: "Delhi",
    area: "Nehru Place",
    address: "Eros Corporate Tower, 4th Floor, Nehru Place, New Delhi",
    pincode: "110019",
    lat: 28.5494,
    lng: 77.2519,
    sqFt: 640,
    capacity: 20,
    monthlyPrice: 44000,
    dailyPrice: 3200,
    hourlyPrice: 750,
    verified: true,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },
  {
    slug: "netaji-subhash-place-office-delhi",
    title: "Netaji Subhash Place Corner Office",
    tagline: "8-seat furnished commercial suite in North-West Delhi business hub",
    spaceType: "OFFICE",
    city: "Delhi",
    area: "Pitampura NSP",
    address: "Pearls Omaxe Tower 1, Netaji Subhash Place, New Delhi",
    pincode: "110034",
    lat: 28.6914,
    lng: 77.1518,
    sqFt: 650,
    capacity: 8,
    monthlyPrice: 38000,
    dailyPrice: 2200,
    hourlyPrice: 500,
    verified: true,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },
  {
    slug: "rajouri-garden-retail-bay-delhi",
    title: "Rajouri Garden Main Market Shop",
    tagline: "Ready retail floor with display shelving & AC frontage",
    spaceType: "SHOP",
    city: "Delhi",
    area: "Rajouri Garden",
    address: "J-Block Main Market Road, Rajouri Garden, New Delhi",
    pincode: "110027",
    lat: 28.6422,
    lng: 77.1225,
    sqFt: 540,
    capacity: 16,
    monthlyPrice: 68000,
    dailyPrice: 3900,
    verified: false,
    tier: "STANDARD",
    policy: "MODERATE",
  },

  // NOIDA (8)
  {
    slug: "sector-62-it-park-office-noida",
    title: "Noida Sector 62 Emerald Tech Suite",
    tagline: "20-seat managed office with private manager cabin & server rack",
    spaceType: "OFFICE",
    city: "Noida",
    area: "Sector 62",
    address: "Candor TechSpace Campus, Block B, Sector 62, Noida",
    pincode: "201309",
    lat: 28.6279,
    lng: 77.3649,
    sqFt: 1600,
    capacity: 20,
    monthlyPrice: 69000,
    dailyPrice: 3800,
    hourlyPrice: 700,
    verified: true,
    tier: "FEATURED",
    policy: "FLEXIBLE",
  },
  {
    slug: "sector-18-metro-cowork-noida",
    title: "Sector 18 Metro View Coworking",
    tagline: "Ergonomic flex desks 2 minutes from Noida Sector 18 Metro",
    spaceType: "COWORKING",
    city: "Noida",
    area: "Sector 18",
    address: "Wave Silver Tower, 5th Floor, Sector 18, Noida",
    pincode: "201301",
    lat: 28.5708,
    lng: 77.3261,
    sqFt: 1900,
    capacity: 28,
    monthlyPrice: 9500,
    dailyPrice: 600,
    hourlyPrice: 160,
    verified: true,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },
  {
    slug: "sector-18-highstreet-shop-noida",
    title: "Sector 18 Arcade Ground Retail Shop",
    tagline: "High footfall market shop suitable for clinics, eyewear or cafes",
    spaceType: "SHOP",
    city: "Noida",
    area: "Sector 18",
    address: "G-14, Pocket J Market Arcade, Sector 18, Noida",
    pincode: "201301",
    lat: 28.5692,
    lng: 77.3248,
    sqFt: 420,
    capacity: 14,
    monthlyPrice: 58000,
    dailyPrice: 3400,
    verified: true,
    tier: "STANDARD",
    policy: "MODERATE",
  },
  {
    slug: "sector-132-expressway-kiosk-noida",
    title: "Expressway Corporate Plaza Kiosk",
    tagline: "Weekday office-crowd grab-and-go retail kiosk near Sector 132",
    spaceType: "KIOSK",
    city: "Noida",
    area: "Sector 132",
    address: "Logix Cyber Park Atrium, Sector 132/62 Corridor, Noida",
    pincode: "201304",
    lat: 28.5134,
    lng: 77.3782,
    sqFt: 85,
    capacity: 3,
    monthlyPrice: 24000,
    dailyPrice: 1400,
    hourlyPrice: 320,
    verified: true,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },
  {
    slug: "sector-63-darkstore-warehouse-noida",
    title: "Noida Sector 63 Distribution Warehouse",
    tagline: "Pallet-racked 4,000 sq ft commercial storage with CCTV",
    spaceType: "WAREHOUSE",
    city: "Noida",
    area: "Sector 63",
    address: "H-112, Block H, Sector 63, Noida",
    pincode: "201301",
    lat: 28.6245,
    lng: 77.3812,
    sqFt: 4000,
    capacity: 18,
    monthlyPrice: 82000,
    dailyPrice: 4400,
    verified: true,
    tier: "FEATURED",
    policy: "MODERATE",
  },
  {
    slug: "film-city-creator-studio-noida",
    title: "Noida Film City Sound & Video Stage",
    tagline: "Multi-cam podcast & product shoot studio with acoustic baffling",
    spaceType: "STUDIO",
    city: "Noida",
    area: "Sector 16A Film City",
    address: "FC-22, Sector 16A Film City, Noida",
    pincode: "201301",
    lat: 28.5675,
    lng: 77.3153,
    sqFt: 1100,
    capacity: 18,
    monthlyPrice: 59000,
    dailyPrice: 3600,
    hourlyPrice: 800,
    verified: true,
    tier: "FEATURED",
    policy: "FLEXIBLE",
  },
  {
    slug: "sector-104-popup-terrace-noida",
    title: "Sector 104 Artisan Market Pop-up",
    tagline: "Boutique weekend exhibition & culinary pop-up pavilion",
    spaceType: "EVENT_POPUP",
    city: "Noida",
    area: "Sector 104",
    address: "Hazipur Commercial Lane, Sector 104, Noida",
    pincode: "201304",
    lat: 28.5382,
    lng: 77.3679,
    sqFt: 1450,
    capacity: 55,
    monthlyPrice: 89000,
    dailyPrice: 6500,
    hourlyPrice: 1200,
    verified: true,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },
  {
    slug: "sector-125-training-boardroom-noida",
    title: "Sector 125 Strategy & Training Room",
    tagline: "12-seat workshop room with interactive smart display & whiteboard wall",
    spaceType: "MEETING_ROOM",
    city: "Noida",
    area: "Sector 125",
    address: "Tapasya Corp Heights, Sector 125, Noida",
    pincode: "201313",
    lat: 28.5446,
    lng: 77.3324,
    sqFt: 450,
    capacity: 12,
    monthlyPrice: 32000,
    dailyPrice: 2400,
    hourlyPrice: 600,
    verified: true,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },

  // FARIDABAD (5)
  {
    slug: "sector-15-market-office-faridabad",
    title: "Sector 15 Commercial Plaza Office",
    tagline: "12-seat bright office near Neelam Chowk Ajronda Metro",
    spaceType: "OFFICE",
    city: "Faridabad",
    area: "Sector 15",
    address: "SCO 42, 2nd Floor, Sector 15 Market, Faridabad",
    pincode: "121007",
    lat: 28.3976,
    lng: 77.3238,
    sqFt: 900,
    capacity: 12,
    monthlyPrice: 34000,
    dailyPrice: 1900,
    hourlyPrice: 450,
    verified: true,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },
  {
    slug: "nit-faridabad-coworking-lounge",
    title: "NIT Faridabad Flex Work Lounge",
    tagline: "Affordable monthly desks & GST registration support desk",
    spaceType: "COWORKING",
    city: "Faridabad",
    area: "NIT Sector 1",
    address: "Crown Plaza Annex, Mathura Road, Faridabad",
    pincode: "121001",
    lat: 28.3849,
    lng: 77.3088,
    sqFt: 1300,
    capacity: 20,
    monthlyPrice: 6800,
    dailyPrice: 450,
    hourlyPrice: 120,
    verified: true,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },
  {
    slug: "sector-16-retail-frontage-faridabad",
    title: "Sector 16 Main Market Retail Store",
    tagline: "Double-height glass retail shop with dedicated parking bay",
    spaceType: "SHOP",
    city: "Faridabad",
    area: "Sector 16",
    address: "SCO 18, Ground Floor, Sector 16A, Faridabad",
    pincode: "121002",
    lat: 28.4126,
    lng: 77.3211,
    sqFt: 560,
    capacity: 16,
    monthlyPrice: 42000,
    dailyPrice: 2500,
    verified: true,
    tier: "STANDARD",
    policy: "MODERATE",
  },
  {
    slug: "imt-faridabad-light-warehouse",
    title: "IMT Faridabad Clean Assembly Bay",
    tagline: "Industrial-grade ground storage & packaging space on NH-19",
    spaceType: "WAREHOUSE",
    city: "Faridabad",
    area: "IMT Sector 68",
    address: "Plot 88, IMT Sector 68, Faridabad",
    pincode: "121004",
    lat: 28.3489,
    lng: 77.3292,
    sqFt: 3500,
    capacity: 14,
    monthlyPrice: 56000,
    dailyPrice: 3100,
    verified: true,
    tier: "STANDARD",
    policy: "MODERATE",
  },
  {
    slug: "surajkund-garden-popup-faridabad",
    title: "Surajkund Boutique Expo Pavilion",
    tagline: "Curated weekend exhibition & brand showcase hall",
    spaceType: "EVENT_POPUP",
    city: "Faridabad",
    area: "Surajkund Road",
    address: "Greenfields Pavilion, Surajkund Road, Faridabad",
    pincode: "121010",
    lat: 28.4812,
    lng: 77.2856,
    sqFt: 1700,
    capacity: 60,
    monthlyPrice: 74000,
    dailyPrice: 5400,
    hourlyPrice: 1000,
    verified: false,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },

  // GHAZIABAD (4)
  {
    slug: "indirapuram-habitat-office-ghaziabad",
    title: "Indirapuram Glass Corner Office",
    tagline: "10-seat turnkey team office near Vaishali & Electronic City Metro",
    spaceType: "OFFICE",
    city: "Ghaziabad",
    area: "Indirapuram",
    address: "Habitat Centre Business Wing, Ahinsa Khand, Indirapuram, Ghaziabad",
    pincode: "201014",
    lat: 28.6416,
    lng: 77.3712,
    sqFt: 820,
    capacity: 10,
    monthlyPrice: 36000,
    dailyPrice: 2100,
    hourlyPrice: 480,
    verified: true,
    tier: "FEATURED",
    policy: "FLEXIBLE",
  },
  {
    slug: "vaishali-metro-cowork-ghaziabad",
    title: "Vaishali Metro Cowork & Cabin Hub",
    tagline: "Quiet air-conditioned coworking desks with high-speed fiber",
    spaceType: "COWORKING",
    city: "Ghaziabad",
    area: "Vaishali Sector 4",
    address: "Signature Global Mall, 3rd Floor, Vaishali Sector 4, Ghaziabad",
    pincode: "201010",
    lat: 28.6499,
    lng: 77.3397,
    sqFt: 1500,
    capacity: 22,
    monthlyPrice: 7500,
    dailyPrice: 480,
    hourlyPrice: 130,
    verified: true,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },
  {
    slug: "kaushambi-arcade-kiosk-ghaziabad",
    title: "Kaushambi Metro Promenade Kiosk",
    tagline: "Commuter-facing pop-up kiosk ideal for quick retail & demos",
    spaceType: "KIOSK",
    city: "Ghaziabad",
    area: "Kaushambi",
    address: "East Delhi-Kaushambi Promenade, Ghaziabad",
    pincode: "201012",
    lat: 28.6454,
    lng: 77.3243,
    sqFt: 80,
    capacity: 3,
    monthlyPrice: 21000,
    dailyPrice: 1250,
    hourlyPrice: 280,
    verified: true,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },
  {
    slug: "sahibabad-dispatch-warehouse-ghaziabad",
    title: "Sahibabad Site-IV Logistics Bay",
    tagline: "Easy NH-24 highway access warehouse with 24/7 security gate",
    spaceType: "WAREHOUSE",
    city: "Ghaziabad",
    area: "Sahibabad Site IV",
    address: "Plot 31, Industrial Area Site IV, Sahibabad, Ghaziabad",
    pincode: "201010",
    lat: 28.6591,
    lng: 77.3459,
    sqFt: 3800,
    capacity: 15,
    monthlyPrice: 64000,
    dailyPrice: 3500,
    verified: true,
    tier: "STANDARD",
    policy: "MODERATE",
  },

  // SONIPAT (4)
  {
    slug: "kundli-border-enterprise-office-sonipat",
    title: "Kundli Highway Business Suite",
    tagline: "12-seat operations & dispatch office right off NH-44",
    spaceType: "OFFICE",
    city: "Sonipat",
    area: "Kundli",
    address: "TDI Business Center, NH-44, Kundli, Sonipat",
    pincode: "131028",
    lat: 28.8856,
    lng: 77.1204,
    sqFt: 950,
    capacity: 12,
    monthlyPrice: 29000,
    dailyPrice: 1700,
    hourlyPrice: 400,
    verified: true,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },
  {
    slug: "rai-industrial-fulfillment-sonipat",
    title: "HSIIDC Rai E-Commerce Warehouse",
    tagline: "5,000 sq ft high-ceiling warehouse with dock levelers",
    spaceType: "WAREHOUSE",
    city: "Sonipat",
    area: "HSIIDC Rai",
    address: "Plot 118, HSIIDC Industrial Estate, Rai, Sonipat",
    pincode: "131029",
    lat: 28.9435,
    lng: 77.0972,
    sqFt: 5000,
    capacity: 20,
    monthlyPrice: 72000,
    dailyPrice: 3900,
    verified: true,
    tier: "FEATURED",
    policy: "MODERATE",
  },
  {
    slug: "sector-14-highstreet-shop-sonipat",
    title: "Sector 14 Atlas Road Retail Shop",
    tagline: "Clean commercial storefront suitable for coaching or brand retail",
    spaceType: "SHOP",
    city: "Sonipat",
    area: "Sector 14",
    address: "SCO 27, Main Market, Sector 14, Sonipat",
    pincode: "131001",
    lat: 28.9892,
    lng: 77.0221,
    sqFt: 450,
    capacity: 14,
    monthlyPrice: 31000,
    dailyPrice: 1850,
    verified: true,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },
  {
    slug: "murthal-highway-meeting-room-sonipat",
    title: "Kundli-Murthal Executive Meeting Hub",
    tagline: "10-seat air-conditioned boardroom for vendor & supply reviews",
    spaceType: "MEETING_ROOM",
    city: "Sonipat",
    area: "Sector 7 Kundli",
    address: "Parker Mall Suites, NH-44, Sonipat",
    pincode: "131028",
    lat: 28.9182,
    lng: 77.0938,
    sqFt: 400,
    capacity: 10,
    monthlyPrice: 24000,
    dailyPrice: 1800,
    hourlyPrice: 450,
    verified: true,
    tier: "STANDARD",
    policy: "FLEXIBLE",
  },
];

async function main() {
  console.log("Seeding VENORA demo database...");

  // Clear existing demo data safely in dependency order
  await prisma.auditLog.deleteMany();
  await prisma.analyticsEvent.deleteMany();
  await prisma.ticketMessage.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.report.deleteMany();
  await prisma.verificationDocument.deleteMany();
  await prisma.verificationRequest.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.savedSearch.deleteMany();
  await prisma.savedListing.deleteMany();
  await prisma.review.deleteMany();
  await prisma.payout.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.message.deleteMany();
  await prisma.enquiry.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.pricingRule.deleteMany();
  await prisma.availabilityBlock.deleteMany();
  await prisma.listingAmenity.deleteMany();
  await prisma.listingImage.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.blogPost.deleteMany();
  await prisma.faq.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.authToken.deleteMany();
  await prisma.company.deleteMany();
  await prisma.profile.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("VenoraDemo@123", 10);

  // 1. Seed 3 Demo Users (one per role)
  const businessUser = await prisma.user.create({
    data: {
      email: "business@venora.demo",
      passwordHash,
      role: "BUSINESS",
      status: "ACTIVE",
      emailVerified: true,
      phone: "+91 98110 22334",
      phoneVerified: true,
      profile: {
        create: {
          fullName: "Aarav Mehta (Demo Seeker)",
          city: "Gurugram",
          bio: "D2C & SaaS growth team scouting flexible offices and pop-up retail across Delhi NCR.",
          kycStatus: "VERIFIED",
        },
      },
      company: {
        create: {
          name: "KalaCraft Naturals Pvt Ltd (Demo)",
          gstNumber: "06AABCK1234F1Z5",
          industry: "D2C Retail & Consumer Goods",
          teamSize: 14,
          address: "Sector 43, Gurugram, Haryana",
        },
      },
    },
  });

  const ownerUser = await prisma.user.create({
    data: {
      email: "owner@venora.demo",
      passwordHash,
      role: "OWNER",
      status: "ACTIVE",
      emailVerified: true,
      phone: "+91 98100 55667",
      phoneVerified: true,
      profile: {
        create: {
          fullName: "Vikramaditya Kapoor (Demo Host)",
          city: "Delhi",
          bio: "Commercial space operator offering verified offices, retail storefronts, and creator studios across NCR.",
          bankAccountName: "Kapoor Commercial Holdings",
          bankAccountNo: "XXXX-XXXX-4829",
          bankIfsc: "HDFC0000482",
          upiId: "kapoorspaces@okhdfcbank",
          kycStatus: "VERIFIED",
        },
      },
    },
  });

  const adminUser = await prisma.user.create({
    data: {
      email: "admin@venora.demo",
      passwordHash,
      role: "ADMIN",
      status: "ACTIVE",
      emailVerified: true,
      phone: "+91 99990 11223",
      phoneVerified: true,
      profile: {
        create: {
          fullName: "Nancy · Venora Ops Admin",
          city: "Delhi NCR",
          bio: "Venora Trust, Verification & Marketplace Operations.",
          kycStatus: "VERIFIED",
        },
      },
    },
  });

  // 2. Seed 40 Realistic Demo Listings
  const createdListings: Array<{ id: string; slug: string; title: string; monthlyPrice: number; dailyPrice: number; hourlyPrice: number | null }> = [];

  for (let i = 0; i < DEMO_LISTINGS.length; i++) {
    const spec = DEMO_LISTINGS[i];
    const pool = UNSPLASH_POOL[spec.spaceType] || UNSPLASH_POOL.OFFICE;
    const primaryImg = pool[i % pool.length];
    const secondaryImg = pool[(i + 1) % pool.length];

    const amenityChoices = [
      AMENITIES_LIST[0],
      AMENITIES_LIST[1],
      AMENITIES_LIST[2],
      AMENITIES_LIST[5],
      AMENITIES_LIST[i % 2 === 0 ? 3 : 4],
      AMENITIES_LIST[6 + (i % 7)],
      AMENITIES_LIST[8 + (i % 6)],
    ];
    const uniqueAmenities = Array.from(new Set(amenityChoices));

    const isVerified = spec.verified !== false;

    const listing = await prisma.listing.create({
      data: {
        ownerId: ownerUser.id,
        slug: spec.slug,
        title: spec.title,
        tagline: spec.tagline,
        description: `${spec.tagline}. Sample demo listing curated for the Venora Delhi NCR pilot. Located in ${spec.area}, ${spec.city}, this ${spec.sqFt} sq ft commercial unit comfortably accommodates up to ${spec.capacity} people with transparent all-inclusive terms, zero brokerage, and flexible hourly/daily/monthly bookings.`,
        spaceType: spec.spaceType,
        city: spec.city,
        area: spec.area,
        address: spec.address,
        pincode: spec.pincode,
        latitude: spec.lat,
        longitude: spec.lng,
        areaSqFt: spec.sqFt,
        capacity: spec.capacity,
        hourlyPrice: spec.hourlyPrice ?? Math.max(200, Math.round(spec.dailyPrice / 6)),
        dailyPrice: spec.dailyPrice,
        weeklyPrice: Math.round(spec.dailyPrice * 5.5),
        monthlyPrice: spec.monthlyPrice,
        securityDeposit: spec.monthlyPrice >= 50000 ? Math.round(spec.monthlyPrice * 0.5) : 0,
        minDurationType: "DAILY",
        minDurationValue: 1,
        rules: "Commercial hours 8 AM - 10 PM (24/7 with biometric pass). No structural alterations without owner consent. GST invoice issued on every confirmed booking.",
        cancellationPolicy: spec.policy ?? "FLEXIBLE",
        status: isVerified ? "ACTIVE" : "PENDING_REVIEW",
        isVerified,
        verificationNotes: isVerified
          ? "Sample verified status: ownership deed, KYC, safety exit, and live photos checked."
          : "Awaiting final field verification inspection.",
        visibilityTier: spec.tier ?? "STANDARD",
        viewsCount: 42 + ((i * 19) % 180),
        avgRating: isVerified ? Number((4.5 + ((i % 5) * 0.1)).toFixed(1)) : 0,
        reviewCount: isVerified ? (i < 6 ? 2 : 1) : 0,
        isDemo: true,
        images: {
          create: [
            { url: primaryImg, caption: `${spec.title} — Primary View`, sortOrder: 0 },
            { url: secondaryImg, caption: `${spec.title} — Interior View`, sortOrder: 1 },
          ],
        },
        amenities: {
          create: uniqueAmenities.map((name) => ({ name })),
        },
        pricingRules: {
          create: [
            { name: "3+ Months Discount", durationType: "MONTHLY", discountPercent: 8, minUnits: 3 },
            { name: "10+ Days Discount", durationType: "DAILY", discountPercent: 5, minUnits: 10 },
          ],
        },
      },
    });

    createdListings.push({
      id: listing.id,
      slug: listing.slug,
      title: listing.title,
      monthlyPrice: listing.monthlyPrice,
      dailyPrice: listing.dailyPrice ?? 2500,
      hourlyPrice: listing.hourlyPrice,
    });

    // Create verification request for each listing
    await prisma.verificationRequest.create({
      data: {
        listingId: listing.id,
        ownerId: ownerUser.id,
        reviewerId: isVerified ? adminUser.id : null,
        status: isVerified ? "APPROVED" : "PENDING",
        checklistJson: JSON.stringify({
          ownershipProof: isVerified,
          identityKyc: isVerified,
          safetyCompliance: isVerified,
          accuratePhotos: isVerified,
          clearPricing: isVerified,
        }),
        reviewerNotes: isVerified
          ? "Verified during Delhi NCR pilot onboarding."
          : "Pending owner safety compliance confirmation.",
        reviewedAt: isVerified ? new Date() : null,
        documents: {
          create: [
            {
              docType: "OWNERSHIP_DEED",
              fileName: `${spec.slug}-lease-noc.pdf`,
              fileUrl: "/images/spaces/office.svg",
            },
            {
              docType: "OWNER_KYC",
              fileName: "host-pan-kyc-demo.pdf",
              fileUrl: "/images/spaces/office.svg",
            },
          ],
        },
      },
    });
  }

  // 3. Seed 10 Sample Bookings across all statuses
  const statuses = [
    "PENDING",
    "APPROVED",
    "COUNTERED",
    "PAID",
    "CONFIRMED",
    "COMPLETED",
    "COMPLETED",
    "COMPLETED",
    "CANCELLED",
    "REJECTED",
  ] as const;

  const now = new Date();
  const sampleBookings: Array<{ id: string; listingId: string; status: string; totalAmount: number }> = [];

  for (let i = 0; i < statuses.length; i++) {
    const l = createdListings[i];
    const st = statuses[i];
    const durationType: DurationType = i % 3 === 0 ? "MONTHLY" : i % 2 === 0 ? "WEEKLY" : "DAILY";
    const durationUnits = durationType === "DAILY" ? 3 : durationType === "WEEKLY" ? 1 : 1;

    const startDate = new Date(now);
    if (st === "COMPLETED") {
      startDate.setDate(startDate.getDate() - (20 + i * 5));
    } else {
      startDate.setDate(startDate.getDate() + (3 + i * 4));
    }
    const endDate = new Date(startDate);
    if (durationType === "DAILY") endDate.setDate(endDate.getDate() + durationUnits);
    else if (durationType === "WEEKLY") endDate.setDate(endDate.getDate() + 7);
    else endDate.setMonth(endDate.getMonth() + 1);

    const breakdown = calculateBookingPrice({
      hourlyPrice: l.hourlyPrice,
      dailyPrice: l.dailyPrice,
      monthlyPrice: l.monthlyPrice,
      durationType,
      durationUnits,
      includeDeposit: false,
    });

    const booking = await prisma.booking.create({
      data: {
        bookingCode: `VNR-DEMO-${1001 + i}`,
        listingId: l.id,
        businessUserId: businessUser.id,
        durationType,
        durationUnits,
        startDate,
        endDate,
        guestsCount: 6 + (i % 6),
        purpose: "Team sprint / retail pop-up pilot (Seeded demo booking)",
        status: st,
        baseAmount: breakdown.subtotal,
        discountAmount: breakdown.discountAmount,
        serviceFee: breakdown.serviceFee,
        gstAmount: breakdown.gstAmount,
        depositAmount: 0,
        totalAmount: breakdown.totalAmount,
        counterPrice: st === "COUNTERED" ? Math.round(breakdown.subtotal * 0.92) : null,
        counterMessage:
          st === "COUNTERED"
            ? "We can offer an 8% pilot discount for weekday usage. Let us know if that works!"
            : null,
        ownerNotes: st === "REJECTED" ? "Date overlaps with private maintenance." : "Looking forward to hosting your team.",
        cancellationReason: st === "CANCELLED" ? "Schedule shifted by 2 weeks." : null,
        refundAmount: st === "CANCELLED" ? breakdown.totalAmount : 0,
        isDemo: true,
      },
    });

    sampleBookings.push({ id: booking.id, listingId: l.id, status: st, totalAmount: breakdown.totalAmount });

    if (st === "PAID" || st === "CONFIRMED" || st === "COMPLETED") {
      await prisma.availabilityBlock.create({
        data: {
          listingId: l.id,
          startDate,
          endDate,
          reason: "BOOKED",
          bookingId: booking.id,
        },
      });

      await prisma.payment.create({
        data: {
          bookingId: booking.id,
          userId: businessUser.id,
          provider: "MOCK",
          orderId: `order_demo_${1001 + i}`,
          paymentId: `pay_demo_${1001 + i}`,
          amount: breakdown.totalAmount,
          currency: "INR",
          status: "CAPTURED",
          invoiceNumber: `INV-VNR-2026-${1001 + i}`,
        },
      });

      await prisma.payout.create({
        data: {
          bookingId: booking.id,
          ownerId: ownerUser.id,
          grossAmount: breakdown.discountedBase,
          platformFee: Math.round(breakdown.discountedBase * 0.04),
          netAmount: breakdown.ownerPayoutEstimate,
          status: st === "COMPLETED" ? "SETTLED" : "PENDING",
          reference: st === "COMPLETED" ? `UTR-DEMO-${9001 + i}` : null,
          settledAt: st === "COMPLETED" ? new Date() : null,
        },
      });
    }
  }

  // 4. Seed Reviews on Completed Bookings
  const completedBookings = sampleBookings.filter((b) => b.status === "COMPLETED");
  const reviewSnippets = [
    {
      title: "Seamless check-in & spotless space (Demo Review)",
      comment: "Booked for a 3-day product sprint. Wi-Fi was rock solid, transparent pricing with GST invoice, and no broker follow-ups.",
      reply: "Thank you Aarav! Thrilled your team had a productive sprint.",
    },
    {
      title: "Great footfall & helpful host (Demo Review)",
      comment: "Everything matched the verified photos. Host accommodated early morning setup smoothly.",
      reply: "Welcome back anytime for your next pop-up!",
    },
    {
      title: "Fast approval & clear rules (Demo Review)",
      comment: "Pricing calculator matched the final invoice down to the rupee. Highly recommend for NCR teams.",
      reply: null,
    },
  ];

  for (let i = 0; i < completedBookings.length; i++) {
    const b = completedBookings[i];
    const snip = reviewSnippets[i % reviewSnippets.length];
    await prisma.review.create({
      data: {
        bookingId: b.id,
        listingId: b.listingId,
        authorId: businessUser.id,
        rating: 5 - (i % 2 === 1 ? 0 : 0),
        title: snip.title,
        comment: snip.comment,
        ownerReply: snip.reply,
        repliedAt: snip.reply ? new Date() : null,
        isDemo: true,
      },
    });
  }

  // 5. Seed Enquiry + Real-time Messages
  const enquiry = await prisma.enquiry.create({
    data: {
      listingId: createdListings[0].id,
      businessUserId: businessUser.id,
      subject: "14-seat team onboarding & branding permissions",
      status: "OPEN",
      messages: {
        create: [
          {
            senderId: businessUser.id,
            body: "Hi Vikram! Can our team bring dual monitors and use the glass boardroom for 2 hours daily?",
          },
          {
            senderId: ownerUser.id,
            body: "Hi Aarav! Yes, 2 hours of boardroom credits daily and monitor setup are included in the suite booking.",
          },
        ],
      },
    },
  });

  // 6. Saved listings & searches
  await prisma.savedListing.createMany({
    data: [
      { userId: businessUser.id, listingId: createdListings[0].id },
      { userId: businessUser.id, listingId: createdListings[2].id },
      { userId: businessUser.id, listingId: createdListings[9].id },
    ],
  });

  await prisma.savedSearch.create({
    data: {
      userId: businessUser.id,
      name: "Gurugram Verified Offices < ₹80k",
      queryParams: JSON.stringify({ city: "Gurugram", spaceType: "OFFICE", maxPrice: 80000, verifiedOnly: true }),
    },
  });

  // 7. Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: businessUser.id,
        type: "BOOKING",
        title: "Booking VNR-DEMO-1002 Approved",
        body: "Host approved your request for Horizon Walk Coworking Pods. Complete payment to confirm.",
        link: "/dashboard/business?tab=bookings",
      },
      {
        userId: businessUser.id,
        type: "MESSAGE",
        title: "New message from Vikramaditya Kapoor",
        body: "Boardroom credits are included in your suite booking.",
        link: `/dashboard/business?tab=messages&enquiry=${enquiry.id}`,
      },
      {
        userId: ownerUser.id,
        type: "BOOKING",
        title: "New Booking Request VNR-DEMO-1001",
        body: "Aarav Mehta requested CyberHub Emerald Glass Suite. Review & respond.",
        link: "/dashboard/owner?tab=requests",
      },
      {
        userId: adminUser.id,
        type: "VERIFICATION",
        title: "2 Listings Pending Verification",
        body: "Rajouri Garden Main Market Shop and Surajkund Pavilion await checklist sign-off.",
        link: "/dashboard/admin?tab=verification",
      },
    ],
  });

  // 8. Support Tickets & Flagged Report
  await prisma.ticket.create({
    data: {
      ticketCode: "TKT-2026-01",
      userId: businessUser.id,
      assignedTo: adminUser.id,
      email: businessUser.email,
      name: "Aarav Mehta",
      category: "BILLING",
      subject: "Adding GSTIN to upcoming invoice",
      status: "IN_PROGRESS",
      priority: "MEDIUM",
      firstResponseAt: new Date(),
      messages: {
        create: [
          {
            senderId: businessUser.id,
            senderName: "Aarav Mehta",
            body: "Could you confirm if our company GSTIN appears automatically on PDF invoices?",
          },
          {
            senderId: adminUser.id,
            senderName: "Nancy (Venora Ops)",
            body: "Yes! Any GSTIN saved in Profile & Company Details is printed directly on your downloadable GST invoice.",
          },
        ],
      },
    },
  });

  await prisma.report.create({
    data: {
      listingId: createdListings[18].id,
      reporterId: businessUser.id,
      reason: "Clarify weekend loading access hours",
      details: "Wanted confirmation on whether Sunday evening setup is permitted.",
      status: "OPEN",
    },
  });

  // 9. Blog Posts (CMO Khushi's Resources)
  await prisma.blogPost.createMany({
    data: [
      {
        slug: "why-delhi-ncr-startups-ditch-3-year-leases",
        title: "Why Delhi NCR Startups Are Moving Beyond Rigid 3-Year Commercial Leases",
        excerpt: "Heavy 6-month deposits and broker commissions lock up working capital. Here is how flexible commercial space unlocks agility.",
        content: `### Capital Efficiency Over Lock-In\n\nFor growing teams across Gurugram, Noida, and Delhi, signing a 36-month lock-in lease with a 6-month security deposit ties up cash that belongs in product and distribution.\n\n### Transparent Comparison\n\nOn Venora, every listing shows clear hourly, daily, weekly, and monthly pricing—with GST and service fees broken down upfront before you ever book a tour.\n\n### Trust Through Verification\n\nBefore a space earns the **Venora Verified** badge, our operations team checks ownership authority, host KYC, safety exits, and photo accuracy.`,
        category: "Market Insights",
        authorName: "Khushi · CMO",
        coverImage: UNSPLASH_POOL.OFFICE[0],
        readTimeMin: 4,
      },
      {
        slug: "d2c-popup-playbook-delhi-ncr-retail",
        title: "The D2C Pop-Up Playbook: Testing Physical Retail in Delhi NCR Without Long Leases",
        excerpt: "How online-first brands use weekend kiosks and boutique shops in CyberHub, Saket, and Noida Sector 18 to test unit economics.",
        content: `### Test Footfall Before Signing a High-Street Lease\n\nD2C brands often struggle to estimate offline conversion without committing lakhs in fit-outs and deposits.\n\n### Picking the Right Micro-Market\n\n- **DLF CyberHub & Galleria (Gurugram):** Ideal for premium lifestyle, coffee, and beauty activations.\n- **Hauz Khas & Shahpur Jat (Delhi):** Best for design-led apparel, studios, and trunk shows.\n- **Sector 18 & 132 (Noida):** Strong weekday corporate and commuter footfall.\n\nBook for 3 days or 2 weeks via Venora, track conversion, and scale with confidence.`,
        category: "D2C Playbook",
        authorName: "Khushi · CMO",
        coverImage: UNSPLASH_POOL.SHOP[0],
        readTimeMin: 5,
      },
      {
        slug: "monetizing-vacant-commercial-space-between-tenants",
        title: "How Commercial Property Owners Turn Vacant Months Into Predictable Cashflow",
        excerpt: "Empty suites between traditional tenants still cost maintenance and CAM charges. Short-term verified bookings bridge the gap.",
        content: `### The Hidden Cost of Vacancy\n\nA commercial office or showroom sitting empty for 4 months between long-term tenants loses revenue every single day.\n\n### Control Stayed With You\n\nVenora lets hosts set minimum durations, block custom dates on the calendar, review every enquiry, and accept, reject, or counter-offer before confirming a booking.`,
        category: "Owner Guides",
        authorName: "Nancy · COO",
        coverImage: UNSPLASH_POOL.STUDIO[0],
        readTimeMin: 4,
      },
    ],
  });

  // 10. FAQs
  await prisma.faq.createMany({
    data: [
      {
        category: "GENERAL",
        sortOrder: 1,
        question: "What is Venora and which cities are live right now?",
        answer: "Venora is a verified marketplace for flexible commercial spaces — offices, coworking desks, shops, kiosks, warehouses, studios, event pop-ups, and meeting rooms. Our pilot covers Delhi NCR: Delhi, Gurugram, Noida, Faridabad, Ghaziabad, and Sonipat.",
      },
      {
        category: "BUSINESS",
        sortOrder: 2,
        question: "Are there any broker fees or hidden charges?",
        answer: "No brokerage friction. Every space displays transparent base rates, applicable duration discounts, platform service fee, and 18% GST upfront in the live price calculator.",
      },
      {
        category: "GENERAL",
        sortOrder: 3,
        question: "What does the 'Venora Verified' badge mean?",
        answer: "Spaces earn the Verified badge only after our team reviews owner KYC, property/sublet authorization, basic fire & power safety compliance, photo accuracy, and transparent pricing.",
      },
      {
        category: "OWNER",
        sortOrder: 4,
        question: "Can property owners review and counter-offer booking requests?",
        answer: "Yes. Every booking request goes to the host for review. Owners can approve, reject with a note, or send a counter-offer price before the seeker completes payment.",
      },
      {
        category: "PAYMENTS",
        sortOrder: 5,
        question: "How do cancellations and refunds work?",
        answer: "Each listing clearly states its policy (Flexible, Moderate, or Strict). Refunds and security deposits are calculated automatically based on notice hours before the booking start date.",
      },
      {
        category: "OWNER",
        sortOrder: 6,
        question: "What is Venora's pricing & visibility model?",
        answer: "During the Delhi NCR pilot, our revenue hypothesis combines a modest booking service fee/commission with optional Featured and Spotlight listing visibility tiers for hosts.",
      },
    ],
  });

  // 11. Platform Settings (Admin editable)
  await prisma.setting.createMany({
    data: [
      { key: "service_fee_percent", value: "6" },
      { key: "owner_commission_percent", value: "4" },
      { key: "gst_percent", value: "18" },
      { key: "monthly_burn_inr", value: "185000" },
      { key: "cash_reserve_inr", value: "2400000" },
      { key: "estimated_cac_inr", value: "1250" },
      { key: "pilot_cities", value: JSON.stringify(["Delhi", "Gurugram", "Noida", "Faridabad", "Ghaziabad", "Sonipat"]) },
    ],
  });

  // 12. Analytics Events & Audit Logs
  await prisma.analyticsEvent.createMany({
    data: [
      { eventType: "PAGE_VIEW", listingId: createdListings[0].id, metaJson: JSON.stringify({ path: "/" }) },
      { eventType: "SEARCH", userId: businessUser.id, metaJson: JSON.stringify({ city: "Gurugram", spaceType: "OFFICE" }) },
      { eventType: "ENQUIRY", userId: businessUser.id, listingId: createdListings[0].id },
      { eventType: "BOOKING_REQUEST", userId: businessUser.id, listingId: createdListings[0].id },
      { eventType: "BOOKING_COMPLETED", userId: businessUser.id, listingId: createdListings[5].id },
    ],
  });

  await prisma.auditLog.create({
    data: {
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "SEED_INITIALIZED",
      entity: "SYSTEM",
      metadata: JSON.stringify({ demoListingsCount: createdListings.length, demoBookingsCount: sampleBookings.length }),
    },
  });

  console.log(`Seeded ${createdListings.length} demo listings, 3 demo users, ${sampleBookings.length} sample bookings.`);
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
