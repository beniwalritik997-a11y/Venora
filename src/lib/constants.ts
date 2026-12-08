export const SPACE_TYPES = [
  { value: "OFFICE", label: "Private Office", labelHi: "निजी कार्यालय", icon: "Building2" },
  { value: "COWORKING", label: "Coworking Desk", labelHi: "कोवर्किंग डेस्क", icon: "Laptop" },
  { value: "SHOP", label: "Retail Shop", labelHi: "रिटेल शॉप", icon: "Store" },
  { value: "KIOSK", label: "Retail Kiosk", labelHi: "रिटेल कियोस्क", icon: "ShoppingBag" },
  { value: "WAREHOUSE", label: "Warehouse & Storage", labelHi: "वेयरहाउस", icon: "Warehouse" },
  { value: "STUDIO", label: "Creator / Photo Studio", labelHi: "स्टूडियो", icon: "Camera" },
  { value: "EVENT_POPUP", label: "Event / Pop-up Space", labelHi: "पॉप-अप / इवेंट स्पेस", icon: "Sparkles" },
  { value: "MEETING_ROOM", label: "Meeting & Boardroom", labelHi: "मीटिंग रूम", icon: "Users" },
] as const;

export const NCR_CITIES = [
  "Delhi",
  "Gurugram",
  "Noida",
  "Faridabad",
  "Ghaziabad",
  "Sonipat",
] as const;

export const AMENITIES_LIST = [
  "High-Speed Wi-Fi",
  "24/7 Power Backup",
  "Central AC",
  "Parking",
  "Metro Proximity",
  "CCTV & Security",
  "Reception Desk",
  "Conference Room",
  "Pantry / Coffee",
  "Loading Dock",
  "High Footfall Frontage",
  "Soundproofing",
  "Natural Light",
  "Wheelchair Access",
  "Biometric Entry",
] as const;

export const DURATION_OPTIONS = [
  { value: "HOURLY", label: "Hourly" },
  { value: "DAILY", label: "Daily" },
  { value: "WEEKLY", label: "Weekly" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "CUSTOM", label: "Custom" },
] as const;

export const VERIFICATION_CHECKLIST_ITEMS = [
  { key: "ownershipProof", label: "Ownership / Lease Sublet Authority Verified" },
  { key: "identityKyc", label: "Owner Identity & PAN/Aadhaar KYC Verified" },
  { key: "safetyCompliance", label: "Fire Exit, Power & Commercial Zoning Check" },
  { key: "accuratePhotos", label: "On-site / Live Photos Match Dimensions" },
  { key: "clearPricing", label: "All-Inclusive Pricing & Rules Confirmed" },
] as const;

export const SPACE_TYPE_LABELS: Record<string, string> = Object.fromEntries(
  SPACE_TYPES.map((t) => [t.value, t.label])
);

export const SPACE_FALLBACK_IMAGES: Record<string, string> = {
  OFFICE: "/images/spaces/office.svg",
  COWORKING: "/images/spaces/coworking.svg",
  SHOP: "/images/spaces/shop.svg",
  KIOSK: "/images/spaces/kiosk.svg",
  WAREHOUSE: "/images/spaces/warehouse.svg",
  STUDIO: "/images/spaces/studio.svg",
  EVENT_POPUP: "/images/spaces/event.svg",
  MEETING_ROOM: "/images/spaces/meeting.svg",
};

export const UNSPLASH_POOL: Record<string, string[]> = {
  OFFICE: [
    "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1200&q=80",
  ],
  COWORKING: [
    "https://images.unsplash.com/photo-1527192491265-7e15c55b1ed2?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1556761175-4b46a572b786?auto=format&fit=crop&w=1200&q=80",
  ],
  SHOP: [
    "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?auto=format&fit=crop&w=1200&q=80",
  ],
  KIOSK: [
    "https://images.unsplash.com/photo-1519567241046-7f570eee3ce6?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1581783898377-1c85bf937427?auto=format&fit=crop&w=1200&q=80",
  ],
  WAREHOUSE: [
    "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1553413077-190dd305871c?auto=format&fit=crop&w=1200&q=80",
  ],
  STUDIO: [
    "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1200&q=80",
  ],
  EVENT_POPUP: [
    "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80",
  ],
  MEETING_ROOM: [
    "https://images.unsplash.com/photo-1431540015161-0bf868a2d407?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1517502884422-41eaead166d4?auto=format&fit=crop&w=1200&q=80",
  ],
};

export const FOUNDING_TEAM = [
  {
    name: "Hardik",
    role: "Chief Executive Officer (CEO)",
    focus: "Vision, Validation & Business Model",
    bio: "Leads Venora's strategic direction, Delhi NCR pilot rollout, unit economics validation, and stakeholder partnerships with commercial landlords and emerging brands.",
    initials: "HK",
  },
  {
    name: "Ritik",
    role: "Chief Technology Officer (CTO)",
    focus: "Marketplace Architecture, Search & Security",
    bio: "Architects Venora's full-stack platform, geo-filtered search, availability & booking state engine, role-based access security, and payment workflows.",
    initials: "RT",
  },
  {
    name: "Nancy",
    role: "Chief Operating Officer (COO)",
    focus: "Owner Onboarding, Listing Quality & Issue Handling",
    bio: "Runs the 5-point property verification protocol, owner onboarding playbook, SLA governance, and rapid dispute resolution across NCR hubs.",
    initials: "NC",
  },
  {
    name: "Khushi",
    role: "Chief Marketing Officer (CMO)",
    focus: "Brand, Acquisition & Content Strategy",
    bio: "Shapes Venora's visual identity, D2C & SME demand generation, creator/retail pop-up campaigns, and commercial real-estate knowledge resources.",
    initials: "KH",
  },
] as const;

export const ROADMAP_MILESTONES = [
  {
    id: "mvp",
    stage: "01 · MVP Ready",
    status: "IN_PROGRESS",
    summary: "Core marketplace platform, 5-point verification queue, availability engine, and transparent GST pricing calculator built for Delhi NCR.",
    deliverables: ["End-to-end search & map split view", "Booking & escrow-style payment flow", "Role dashboards for Seekers, Owners & Admin"],
  },
  {
    id: "pilot",
    stage: "02 · Delhi NCR Pilot Launch",
    status: "UPCOMING",
    summary: "Onboard curated commercial spaces across Gurugram Cyber City, Connaught Place, Noida Sector 62, Faridabad, Ghaziabad, and Sonipat.",
    deliverables: ["Verified initial host supply", "Guided white-glove space tours", "Feedback loops with early SMEs & D2C brands"],
  },
  {
    id: "demand",
    stage: "03 · Demand & Liquidity Tested",
    status: "UPCOMING",
    summary: "Validate repeat booking rate, conversion from enquiry to confirmed booking, and pricing elasticity across short-term retail & flexible offices.",
    deliverables: ["Enquiry-to-booking funnel tuning", "Optional Featured/Spotlight owner tier tests", "Automated GST invoicing & owner payouts"],
  },
  {
    id: "ops",
    stage: "04 · Operations Repeatable",
    status: "UPCOMING",
    summary: "Standardize remote + field verification SOPs, digital agreement templates, and self-serve owner calendar sync.",
    deliverables: ["Sub-24h verification SLA", "Multi-city NCR expansion playbook", "Automated dispute & refund workflows"],
  },
  {
    id: "funding",
    stage: "05 · Funding Readiness",
    status: "UPCOMING",
    summary: "Compile verified unit-economics cohort metrics and repeatable NCR playbooks prior to institutional fundraising.",
    deliverables: ["Audited pilot KPIs & retention cohorts", "Expansion blueprint for Bengaluru & Mumbai", "Governance & compliance readiness"],
  },
] as const;

export const FUNDING_STAGES = [
  { stage: "Bootstrap", focus: "Product build, initial NCR owner outreach & hypothesis validation", label: "Proposed future stage — not funding secured" },
  { stage: "Pre-seed / Angel", focus: "Delhi NCR pilot density, field verification ops & early demand acquisition", label: "Proposed future stage — not funding secured" },
  { stage: "Seed", focus: "NCR category leadership, automated lease-lite contracts & instant booking", label: "Proposed future stage — not funding secured" },
  { stage: "Series A", focus: "Expansion to top 6 Indian metros & enterprise flex-space procurement", label: "Proposed future stage — not funding secured" },
  { stage: "Growth", focus: "Pan-India flexible commercial infrastructure & value-added landlord tools", label: "Proposed future stage — not funding secured" },
] as const;
