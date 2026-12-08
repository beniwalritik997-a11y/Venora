"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, ImagePlus, MapPin, ShieldCheck, Trash2, Upload } from "lucide-react";
import { AMENITIES_LIST, NCR_CITIES, SPACE_TYPES, UNSPLASH_POOL } from "@/lib/constants";
import { DELHI_NCR_CITIES } from "@/lib/engines/geo";
import { LeafletMap } from "@/components/ui/LeafletMap";
import { SafeImage } from "@/components/ui/SafeImage";
import { useToast } from "@/components/providers";

const WIZARD_STEPS = [
  "Basic Info",
  "Location Pin",
  "Photos",
  "Pricing & Rules",
  "Amenities",
  "Calendar Note",
  "Verification Docs",
  "Preview & Submit",
];

async function compressImageFile(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const maxW = 1400;
    const scale = Math.min(1, maxW / bitmap.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export function AddListingWizard({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Form fields
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [spaceType, setSpaceType] = useState("OFFICE");
  const [city, setCity] = useState("Gurugram");
  const [area, setArea] = useState("DLF Cyber City");
  const [address, setAddress] = useState("");
  const [pincode, setPincode] = useState("122002");
  const [lat, setLat] = useState(28.4595);
  const [lng, setLng] = useState(77.0266);
  const [areaSqFt, setAreaSqFt] = useState(1000);
  const [capacity, setCapacity] = useState(12);

  const [images, setImages] = useState<string[]>([UNSPLASH_POOL.OFFICE[0]]);
  const [uploadingImg, setUploadingImg] = useState(false);

  const [monthlyPrice, setMonthlyPrice] = useState(55000);
  const [dailyPrice, setDailyPrice] = useState(3200);
  const [hourlyPrice, setHourlyPrice] = useState(650);
  const [securityDeposit, setSecurityDeposit] = useState(25000);
  const [minDurationType, setMinDurationType] = useState("DAILY");
  const [cancellationPolicy, setCancellationPolicy] = useState("FLEXIBLE");
  const [visibilityTier, setVisibilityTier] = useState("STANDARD");
  const [rules, setRules] = useState("Commercial hours 8 AM - 10 PM. No structural changes without consent.");

  const [amenities, setAmenities] = useState<string[]>(["High-Speed Wi-Fi", "24/7 Power Backup", "Central AC"]);
  const [documents, setDocuments] = useState<Array<{ docType: string; fileName: string; fileUrl: string }>>([]);

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    const coords = DELHI_NCR_CITIES[nextCity];
    if (coords) {
      setLat(coords.latitude);
      setLng(coords.longitude);
    }
  };

  const handleImageFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingImg(true);
    try {
      for (const file of Array.from(files)) {
        const compressed = await compressImageFile(file);
        const fd = new FormData();
        fd.append("file", compressed);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (res.ok && data.url) {
          setImages((prev) => [...prev, data.url]);
        } else {
          toast(data.error || "Upload failed", "error");
        }
      }
      toast("Image compressed & uploaded!", "success");
    } finally {
      setUploadingImg(false);
    }
  };

  const handleDocUpload = async (file: File | undefined, docType: string) => {
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok && data.url) {
      setDocuments((prev) => [...prev, { docType, fileName: data.fileName || file.name, fileUrl: data.url }]);
      toast(`${docType} uploaded!`, "success");
    } else {
      toast(data.error || "Document upload failed", "error");
    }
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setImages(copy);
  };

  const handleSubmit = async () => {
    if (title.trim().length < 5 || description.trim().length < 20 || address.trim().length < 5) {
      toast("Please fill title (5+ chars), address, and description (20+ chars).", "error");
      setStep(0);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          tagline,
          description,
          spaceType,
          city,
          area,
          address,
          pincode,
          latitude: lat,
          longitude: lng,
          areaSqFt: Number(areaSqFt),
          capacity: Number(capacity),
          monthlyPrice: Number(monthlyPrice),
          dailyPrice: Number(dailyPrice),
          hourlyPrice: Number(hourlyPrice),
          securityDeposit: Number(securityDeposit),
          minDurationType,
          cancellationPolicy,
          visibilityTier,
          rules,
          images,
          amenities,
          documents,
          submitForReview: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Failed to publish listing", "error");
        return;
      }
      toast("Listing submitted for Venora 5-Point Verification!", "success");
      onCreated();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="glass-card-strong p-6 sm:p-8 space-y-6">
      {/* Stepper */}
      <div className="flex flex-wrap gap-1.5">
        {WIZARD_STEPS.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(idx)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              step === idx
                ? "bg-[#F28A1E] text-white"
                : idx < step
                ? "bg-[#1F6B4F]/20 text-[#123D2F] dark:text-[#DDE8DF]"
                : "bg-white/50 dark:bg-white/5 text-[var(--text-secondary)]"
            }`}
          >
            {idx + 1}. {label}
          </button>
        ))}
      </div>

      {/* Step 0: Basic Info */}
      {step === 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-extrabold">1. Basic Space Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-bold">Listing Title</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. CyberHub Glass Team Suite" className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold">Space Category</span>
              <select value={spaceType} onChange={(e) => setSpaceType(e.target.value)} className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm">
                {SPACE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-bold">Short Tagline</span>
            <input value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Plug-and-play 12-seat glass suite near Metro" className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-bold">Area (sq ft)</span>
              <input type="number" min={40} value={areaSqFt} onChange={(e) => setAreaSqFt(Number(e.target.value))} className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold">Max Capacity (seats/people)</span>
              <input type="number" min={1} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-bold">Full Description (min 20 chars)</span>
            <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe natural light, access hours, nearby metro, ideal use cases..." className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
          </label>
        </div>
      )}

      {/* Step 1: Location + Pin */}
      {step === 1 && (
        <div className="space-y-4">
          <h2 className="text-xl font-extrabold flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[#F28A1E]" /> 2. Location &amp; Interactive Map Pin
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-bold">NCR City</span>
              <select value={city} onChange={(e) => handleCityChange(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm">
                {NCR_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold">Micro-Market / Sector</span>
              <input value={area} onChange={(e) => setArea(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold">Pincode</span>
              <input value={pincode} onChange={(e) => setPincode(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-bold">Street Address</span>
            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Building / Plot / Floor details" className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm" />
          </label>
          <LeafletMap
            pins={[{ id: "new-pin", title: title || "Your Space", area, city, latitude: lat, longitude: lng }]}
            center={[lat, lng]}
            zoom={12}
            heightClass="h-[300px]"
            pickerMode
            onPickLocation={(newLat, newLng) => {
              setLat(newLat);
              setLng(newLng);
            }}
          />
          <p className="text-xs text-[var(--text-secondary)]">
            Pinned Coordinates: <strong>{lat}, {lng}</strong>
          </p>
        </div>
      )}

      {/* Step 2: Photos */}
      {step === 2 && (
        <div className="space-y-4">
          <h2 className="text-xl font-extrabold flex items-center gap-2">
            <ImagePlus className="h-5 w-5 text-[#F28A1E]" /> 3. Photos (Compressed &amp; Reorderable)
          </h2>
          <label className="block border-2 border-dashed border-[var(--glass-border)] rounded-2xl p-6 text-center cursor-pointer hover:border-[#F28A1E] transition">
            <Upload className="h-6 w-6 mx-auto text-[#F28A1E] mb-2" />
            <span className="text-sm font-bold block">
              {uploadingImg ? "Compressing & uploading..." : "Click or drag photos here (JPEG, PNG, WebP)"}
            </span>
            <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleImageFiles(e.target.files)} />
          </label>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {images.map((url, idx) => (
              <div key={`${url}-${idx}`} className="glass-card p-2 space-y-2">
                <div className="aspect-[16/10] rounded-xl overflow-hidden">
                  <SafeImage src={url} spaceType={spaceType} alt={`Preview ${idx + 1}`} className="h-full w-full object-cover" />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div className="flex gap-1">
                    <button type="button" onClick={() => moveImage(idx, -1)} aria-label="Move up" className="p-1 rounded bg-white/40 dark:bg-white/10">
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button type="button" onClick={() => moveImage(idx, 1)} aria-label="Move down" className="p-1 rounded bg-white/40 dark:bg-white/10">
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>
                  {images.length > 1 && (
                    <button type="button" onClick={() => setImages(images.filter((_, i) => i !== idx))} aria-label="Remove image" className="text-rose-500 p-1">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Step 3: Pricing & Rules */}
      {step === 3 && (
        <div className="space-y-4">
          <h2 className="text-xl font-extrabold">4. Pricing, Duration &amp; Visibility Tier</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-bold">Monthly (INR)</span>
              <input type="number" value={monthlyPrice} onChange={(e) => setMonthlyPrice(Number(e.target.value))} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold">Daily (INR)</span>
              <input type="number" value={dailyPrice} onChange={(e) => setDailyPrice(Number(e.target.value))} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold">Hourly (INR)</span>
              <input type="number" value={hourlyPrice} onChange={(e) => setHourlyPrice(Number(e.target.value))} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold">Deposit (Monthly)</span>
              <input type="number" value={securityDeposit} onChange={(e) => setSecurityDeposit(Number(e.target.value))} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-bold">Minimum Duration</span>
              <select value={minDurationType} onChange={(e) => setMinDurationType(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm">
                <option value="HOURLY">Hourly</option>
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold">Cancellation Policy</span>
              <select value={cancellationPolicy} onChange={(e) => setCancellationPolicy(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm">
                <option value="FLEXIBLE">Flexible (24h full refund)</option>
                <option value="MODERATE">Moderate (72h full refund)</option>
                <option value="STRICT">Strict (7d 50% refund)</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold">Visibility Tier (Pilot)</span>
              <select value={visibilityTier} onChange={(e) => setVisibilityTier(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm">
                <option value="STANDARD">Standard (₹0)</option>
                <option value="FEATURED">Featured (₹1,499 pilot)</option>
                <option value="SPOTLIGHT">Spotlight (₹3,499 pilot)</option>
              </select>
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-bold">House Rules</span>
            <textarea rows={2} value={rules} onChange={(e) => setRules(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-sm" />
          </label>
        </div>
      )}

      {/* Step 4: Amenities */}
      {step === 4 && (
        <div className="space-y-4">
          <h2 className="text-xl font-extrabold">5. Select Space Amenities</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {AMENITIES_LIST.map((am) => {
              const selected = amenities.includes(am);
              return (
                <button
                  key={am}
                  type="button"
                  onClick={() =>
                    setAmenities((prev) => (selected ? prev.filter((x) => x !== am) : [...prev, am]))
                  }
                  className={`rounded-xl p-3 text-left text-xs font-semibold border transition flex items-center gap-2 ${
                    selected ? "bg-[#123D2F] text-white border-[#123D2F]" : "glass-card"
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#F28A1E]" />
                  {am}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 5: Availability Note */}
      {step === 5 && (
        <div className="space-y-3">
          <h2 className="text-xl font-extrabold">6. Availability Calendar Ready</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Once created, your listing opens with an open availability schedule. You can block maintenance or private dates anytime from the <strong>Calendar</strong> tab in your Host Hub.
          </p>
        </div>
      )}

      {/* Step 6: Verification Docs */}
      {step === 6 && (
        <div className="space-y-4">
          <h2 className="text-xl font-extrabold flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#F28A1E]" /> 7. Verification Documents
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Upload ownership/sublet authorization and KYC so Admin Ops can verify your space quickly.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="glass-card p-4 cursor-pointer space-y-1">
              <span className="text-xs font-bold block">Ownership Deed / Sublet NOC</span>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handleDocUpload(e.target.files?.[0], "OWNERSHIP_DEED")} className="text-xs" />
            </label>
            <label className="glass-card p-4 cursor-pointer space-y-1">
              <span className="text-xs font-bold block">Host Identity KYC (PAN/Aadhaar)</span>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handleDocUpload(e.target.files?.[0], "OWNER_KYC")} className="text-xs" />
            </label>
          </div>
          {documents.length > 0 && (
            <ul className="text-xs space-y-1">
              {documents.map((d, i) => (
                <li key={i} className="text-[#1F6B4F] dark:text-[#DDE8DF] font-semibold">
                  &bull; {d.docType}: {d.fileName}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Step 7: Preview & Submit */}
      {step === 7 && (
        <div className="space-y-4">
          <h2 className="text-xl font-extrabold">8. Preview &amp; Submit for Verification</h2>
          <div className="rounded-2xl bg-white/60 dark:bg-white/5 border border-[var(--glass-border)] p-5 space-y-2 text-sm">
            <p><strong>Title:</strong> {title || "Untitled Space"}</p>
            <p><strong>Category:</strong> {spaceType} in {area}, {city}</p>
            <p><strong>Size &amp; Capacity:</strong> {areaSqFt} sq ft · {capacity} seats</p>
            <p><strong>Rates:</strong> ₹{monthlyPrice.toLocaleString("en-IN")}/mo · ₹{dailyPrice.toLocaleString("en-IN")}/day · ₹{hourlyPrice.toLocaleString("en-IN")}/hr</p>
            <p><strong>Amenities:</strong> {amenities.join(", ")}</p>
          </div>
        </div>
      )}

      {/* Wizard Navigation */}
      <div className="flex justify-between pt-4 border-t border-[var(--glass-border)]">
        <button
          type="button"
          disabled={step === 0}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          className="rounded-xl glass-card px-4 py-2 text-xs font-bold disabled:opacity-40"
        >
          Back
        </button>

        {step < WIZARD_STEPS.length - 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(WIZARD_STEPS.length - 1, s + 1))}
            className="rounded-xl bg-[#123D2F] text-white px-5 py-2 text-xs font-bold"
          >
            Next Step
          </button>
        ) : (
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="rounded-xl bg-[#F28A1E] hover:bg-[#dc7912] text-white px-6 py-2.5 text-xs font-bold"
          >
            {submitting ? "Submitting..." : "Submit Listing for Verification"}
          </button>
        )}
      </div>
    </div>
  );
}
