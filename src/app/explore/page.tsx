"use client";

import React, { Suspense, useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  BookmarkPlus,
  LayoutGrid,
  List,
  Map as MapIcon,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { AMENITIES_LIST, NCR_CITIES, SPACE_TYPES } from "@/lib/constants";
import { ListingCard, type ListingCardData } from "@/components/ui/ListingCard";
import { LeafletMap } from "@/components/ui/LeafletMap";
import { useAuth, useToast } from "@/components/providers";

interface ListingSearchResult extends ListingCardData {
  latitude: number;
  longitude: number;
}

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();

  // Read URL params
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [city, setCity] = useState(searchParams.get("city") || "ALL");
  const [spaceType, setSpaceType] = useState(searchParams.get("spaceType") || "ALL");
  const [duration, setDuration] = useState(searchParams.get("duration") || "MONTHLY");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "200000");
  const [minCapacity, setMinCapacity] = useState(searchParams.get("minCapacity") || "");
  const [minArea, setMinArea] = useState(searchParams.get("minArea") || "");
  const [verifiedOnly, setVerifiedOnly] = useState(searchParams.get("verifiedOnly") === "true");
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
    (searchParams.get("amenities") || "").split(",").filter(Boolean)
  );
  const [startDate, setStartDate] = useState(searchParams.get("startDate") || "");
  const [endDate, setEndDate] = useState(searchParams.get("endDate") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "featured");
  const [page, setPage] = useState(Number(searchParams.get("page") || 1));

  const [viewMode, setViewMode] = useState<"grid" | "list" | "map">("map");
  const [activePinId, setActivePinId] = useState<string | null>(null);
  const [mobileFilters, setMobileFilters] = useState(false);

  const syncUrl = useCallback(
    (overrides?: Record<string, string | number | boolean>) => {
      const state = {
        q,
        city,
        spaceType,
        duration,
        maxPrice,
        minCapacity,
        minArea,
        verifiedOnly,
        amenities: selectedAmenities.join(","),
        startDate,
        endDate,
        sort,
        page,
        ...overrides,
      };
      const params = new URLSearchParams();
      if (state.q) params.set("q", String(state.q));
      if (state.city && state.city !== "ALL") params.set("city", String(state.city));
      if (state.spaceType && state.spaceType !== "ALL") params.set("spaceType", String(state.spaceType));
      if (state.duration && state.duration !== "MONTHLY") params.set("duration", String(state.duration));
      if (state.maxPrice && Number(state.maxPrice) < 200000) params.set("maxPrice", String(state.maxPrice));
      if (state.minCapacity) params.set("minCapacity", String(state.minCapacity));
      if (state.minArea) params.set("minArea", String(state.minArea));
      if (state.verifiedOnly) params.set("verifiedOnly", "true");
      if (state.amenities) params.set("amenities", String(state.amenities));
      if (state.startDate) params.set("startDate", String(state.startDate));
      if (state.endDate) params.set("endDate", String(state.endDate));
      if (state.sort && state.sort !== "featured") params.set("sort", String(state.sort));
      if (Number(state.page) > 1) params.set("page", String(state.page));

      router.replace(`/explore?${params.toString()}`, { scroll: false });
    },
    [q, city, spaceType, duration, maxPrice, minCapacity, minArea, verifiedOnly, selectedAmenities, startDate, endDate, sort, page, router]
  );

  useEffect(() => {
    const t = setTimeout(() => syncUrl(), 250);
    return () => clearTimeout(t);
  }, [syncUrl]);

  const queryString = new URLSearchParams({
    ...(q ? { q } : {}),
    ...(city !== "ALL" ? { city } : {}),
    ...(spaceType !== "ALL" ? { spaceType } : {}),
    duration,
    ...(maxPrice ? { maxPrice } : {}),
    ...(minCapacity ? { minCapacity } : {}),
    ...(minArea ? { minArea } : {}),
    ...(verifiedOnly ? { verifiedOnly: "true" } : {}),
    ...(selectedAmenities.length > 0 ? { amenities: selectedAmenities.join(",") } : {}),
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
    sort,
    page: String(page),
    limit: "12",
  }).toString();

  const { data, isLoading } = useQuery<{
    listings: ListingSearchResult[];
    pagination: { page: number; total: number; totalPages: number };
  }>({
    queryKey: ["explore-listings", queryString],
    queryFn: async () => {
      const res = await fetch(`/api/listings?${queryString}`);
      if (!res.ok) throw new Error("Failed to fetch spaces");
      return res.json();
    },
  });

  const listings = data?.listings || [];
  const pagination = data?.pagination || { page: 1, total: 0, totalPages: 1 };

  const resetFilters = () => {
    setQ("");
    setCity("ALL");
    setSpaceType("ALL");
    setDuration("MONTHLY");
    setMaxPrice("200000");
    setMinCapacity("");
    setMinArea("");
    setVerifiedOnly(false);
    setSelectedAmenities([]);
    setStartDate("");
    setEndDate("");
    setSort("featured");
    setPage(1);
    router.replace("/explore");
  };

  const handleSaveSearch = async () => {
    if (!user) {
      toast("Sign in to save searches to your dashboard", "info");
      return;
    }
    const label = `${city === "ALL" ? "Delhi NCR" : city} · ${spaceType === "ALL" ? "All Spaces" : spaceType}`;
    const res = await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "SEARCH",
        name: label,
        queryParams: { q, city, spaceType, duration, maxPrice, minCapacity, verifiedOnly },
      }),
    });
    if (res.ok) toast("Search saved to your Business Dashboard!", "success");
    else toast("Could not save search", "error");
  };

  const durationSuffix =
    duration === "HOURLY" ? "/hr" : duration === "DAILY" ? "/day" : duration === "WEEKLY" ? "/wk" : "/mo";

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-6 space-y-6">
      {/* Top Bar */}
      <div className="glass-card-strong p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Explore Verified NCR Spaces</h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Showing {listings.length} of {pagination.total} seeded commercial listings across Delhi NCR
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileFilters((v) => !v)}
            className="lg:hidden inline-flex items-center gap-1.5 rounded-xl glass-input px-3 py-2 text-xs font-semibold"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="Sort spaces"
            className="glass-input rounded-xl px-3 py-2 text-xs font-semibold"
          >
            <option value="featured">Sort: Recommended</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="distance">Nearest to City Hub</option>
            <option value="newest">Newest Listed</option>
          </select>

          <div className="inline-flex rounded-xl border border-[var(--glass-border)] p-1 bg-white/50 dark:bg-white/5">
            {[
              { id: "grid", icon: LayoutGrid, label: "Grid" },
              { id: "list", icon: List, label: "List" },
              { id: "map", icon: MapIcon, label: "Split Map" },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id as "grid" | "list" | "map")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    viewMode === m.id ? "bg-[#123D2F] text-white" : "hover:bg-black/5 dark:hover:bg-white/10"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{m.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleSaveSearch}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#F28A1E]/15 border border-[#F28A1E]/40 text-[#b85f06] dark:text-[#F9E3D3] px-3 py-2 text-xs font-semibold hover:bg-[#F28A1E]/25"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            Save Search
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Filter Sidebar */}
        <aside
          className={`lg:col-span-3 glass-card p-5 space-y-5 ${
            mobileFilters ? "block" : "hidden lg:block"
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm uppercase tracking-wider">Filters</h2>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#F28A1E] hover:underline"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>

          {/* Search input */}
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-3 text-[var(--text-secondary)]" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Keyword, area, metro..."
              className="w-full glass-input rounded-xl pl-9 pr-3 py-2 text-sm"
            />
          </div>

          {/* City */}
          <label className="block space-y-1.5">
            <span className="text-xs font-bold">City</span>
            <select
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setPage(1);
              }}
              className="w-full glass-input rounded-xl px-3 py-2 text-sm"
            >
              <option value="ALL">All Delhi NCR</option>
              {NCR_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          {/* Space Type */}
          <label className="block space-y-1.5">
            <span className="text-xs font-bold">Space Type</span>
            <select
              value={spaceType}
              onChange={(e) => {
                setSpaceType(e.target.value);
                setPage(1);
              }}
              className="w-full glass-input rounded-xl px-3 py-2 text-sm"
            >
              <option value="ALL">All Categories</option>
              {SPACE_TYPES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
          </label>

          {/* Duration */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold">Pricing Basis</span>
            <div className="grid grid-cols-2 gap-1.5">
              {["HOURLY", "DAILY", "WEEKLY", "MONTHLY"].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setDuration(d);
                    setPage(1);
                  }}
                  className={`rounded-xl py-1.5 text-xs font-semibold border transition ${
                    duration === d
                      ? "bg-[#123D2F] text-white border-[#123D2F]"
                      : "border-[var(--glass-border)] hover:border-[#F28A1E]"
                  }`}
                >
                  {d.charAt(0) + d.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Price Slider */}
          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs font-bold">
              <span>Max Budget ({durationSuffix})</span>
              <span className="text-[#F28A1E]">₹{Number(maxPrice).toLocaleString("en-IN")}</span>
            </div>
            <input
              type="range"
              min={1000}
              max={200000}
              step={1000}
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              className="w-full accent-[#F28A1E]"
            />
          </label>

          {/* Capacity & Area */}
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-xs font-bold">Min Seats</span>
              <input
                type="number"
                min={1}
                placeholder="e.g. 10"
                value={minCapacity}
                onChange={(e) => {
                  setMinCapacity(e.target.value);
                  setPage(1);
                }}
                className="w-full glass-input rounded-xl px-2.5 py-1.5 text-xs"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold">Min Sq Ft</span>
              <input
                type="number"
                min={50}
                placeholder="e.g. 500"
                value={minArea}
                onChange={(e) => {
                  setMinArea(e.target.value);
                  setPage(1);
                }}
                className="w-full glass-input rounded-xl px-2.5 py-1.5 text-xs"
              />
            </label>
          </div>

          {/* Availability Date Range */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold">Availability Window</span>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                aria-label="Available from date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                className="glass-input rounded-xl px-2 py-1.5 text-[11px]"
              />
              <input
                type="date"
                aria-label="Available until date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
                className="glass-input rounded-xl px-2 py-1.5 text-[11px]"
              />
            </div>
          </div>

          {/* Verified Only */}
          <label className="flex items-center gap-2.5 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => {
                setVerifiedOnly(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 accent-[#1F6B4F] rounded"
            />
            <span className="text-xs font-semibold inline-flex items-center gap-1">
              <ShieldCheck className="h-4 w-4 text-[#1F6B4F] dark:text-[#F28A1E]" />
              Venora Verified Only
            </span>
          </label>

          {/* Amenities */}
          <div className="space-y-2">
            <span className="text-xs font-bold">Amenities</span>
            <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
              {AMENITIES_LIST.map((am) => {
                const checked = selectedAmenities.includes(am);
                return (
                  <label key={am} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setSelectedAmenities((prev) =>
                          checked ? prev.filter((x) => x !== am) : [...prev, am]
                        );
                        setPage(1);
                      }}
                      className="accent-[#F28A1E]"
                    />
                    <span>{am}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Results & Map */}
        <div className="lg:col-span-9 space-y-6">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="glass-card h-80 animate-pulse bg-white/40 dark:bg-white/5" />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="glass-card-strong p-10 text-center space-y-4">
              <h3 className="text-xl font-bold">No spaces matched those exact filters</h3>
              <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                Try increasing your max budget, expanding across Delhi NCR cities, or resetting filters to view all 40 seeded spaces.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl bg-[#F28A1E] text-white font-semibold px-5 py-2.5 text-sm"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className={viewMode === "map" ? "grid grid-cols-1 xl:grid-cols-12 gap-5 items-start" : ""}>
              <div
                className={
                  viewMode === "map"
                    ? "xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4"
                    : viewMode === "list"
                    ? "grid grid-cols-1 gap-4"
                    : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
                }
              >
                {listings.map((item) => (
                  <ListingCard
                    key={item.id}
                    listing={item}
                    durationLabel={durationSuffix}
                    onSelectPin={() => setActivePinId(item.id)}
                  />
                ))}
              </div>

              {viewMode === "map" && (
                <div className="xl:col-span-5 xl:sticky xl:top-24">
                  <LeafletMap
                    pins={listings.map((l) => ({
                      id: l.id,
                      slug: l.slug,
                      title: l.title,
                      area: l.area,
                      city: l.city,
                      latitude: l.latitude,
                      longitude: l.longitude,
                      monthlyPrice: l.activePrice ?? l.monthlyPrice,
                    }))}
                    activeId={activePinId}
                    heightClass="h-[520px]"
                  />
                </div>
              )}
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl glass-card px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs font-semibold px-3">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-xl glass-card px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 sm:px-8 py-10">
          <div className="glass-card h-96 animate-pulse" />
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
