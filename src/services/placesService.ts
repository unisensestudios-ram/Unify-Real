import {
  AccessibilityFeatureStatus,
  AccessiblePlace,
  AppLanguage,
  CommunityAccessibilityReport,
  CommunityReportType,
  FacilityCategory,
  GeocodeLocationResult,
  RouteDirectionsResult,
  RouteTravelMode,
  WashroomAccessibilityFeatures,
} from "../types";
import { getSpeechLanguage } from "./speechService";

const GMP_ATTRIBUTION_IDS = ["gmp_mcp_codeassist_v1_aistudio"];

function dispatchQuotaIfNeeded(errOrStatus: unknown, messageStr = ""): boolean {
  if (typeof window === "undefined") return false;
  const errLower = `${String(errOrStatus || "")} ${messageStr}`.toLowerCase();
  if (
    errOrStatus === 429 ||
    errLower.includes("429") ||
    errLower.includes("resource_exhausted") ||
    errLower.includes("quota") ||
    errLower.includes("over_query_limit")
  ) {
    window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
    return true;
  }
  return false;
}

function checkQuotaExceeded(res: Response, data: any): void {
  if (typeof window === "undefined") return;
  if (res.status === 429 || data?.quotaExceeded === true) {
    window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
    return;
  }
  dispatchQuotaIfNeeded(res.status, String(data?.error || data?.message || ""));
}

function haversineDistanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

const JS_PLACE_FIELDS = [
  "id",
  "displayName",
  "primaryType",
  "primaryTypeDisplayName",
  "formattedAddress",
  "shortFormattedAddress",
  "location",
  "businessStatus",
  "rating",
  "userRatingCount",
  "googleMapsURI",
  "websiteURI",
  "nationalPhoneNumber",
  "internationalPhoneNumber",
  "regularOpeningHours",
  "accessibilityOptions",
  "hasRestroom",
];

function applyCommunityReportsToPlace(
  place: AccessiblePlace,
  reports: CommunityAccessibilityReport[],
  language: AppLanguage
): AccessiblePlace {
  if (!reports || reports.length === 0) return place;
  const washroomFeatures = { ...place.washroomFeatures };
  const verifiedReports = reports.filter((r) => r.moderationStatus === "verified");
  const pendingReports = reports.filter((r) => r.moderationStatus === "pending_verification");

  let latestVerifiedAt: string | null = place.lastUpdated || null;
  for (const rep of verifiedReports) {
    if (rep.features) {
      for (const [k, v] of Object.entries(rep.features)) {
        if (k in washroomFeatures && (v === "verified_yes" || v === "verified_no")) {
          (washroomFeatures as any)[k] = v;
        }
      }
    }
    const ts = rep.reviewedAt || rep.createdAt;
    if (!latestVerifiedAt || ts > latestVerifiedAt) {
      latestVerifiedAt = ts;
    }
  }

  let verificationStatus = place.verificationStatus;
  let verificationSourceLabel = place.verificationSourceLabel;

  if (verifiedReports.length > 0) {
    verificationStatus = "community_verified";
    verificationSourceLabel =
      language === "hi"
        ? `समुदाय द्वारा सत्यापित (${verifiedReports.length})`
        : `Community Verified (${verifiedReports.length})`;
  } else if (pendingReports.length > 0 && verificationStatus === "unverified") {
    verificationStatus = "community_pending";
    verificationSourceLabel =
      language === "hi"
        ? `समुदाय द्वारा रिपोर्ट किया गया (${pendingReports.length} लंबित)`
        : `Community Reported (${pendingReports.length} pending)`;
  }

  const featureValues = Object.values(washroomFeatures);
  const confirmedCount = featureValues.filter((v) => v !== "unverified").length;
  const accessibilityCompletenessScore = Math.round((confirmedCount / featureValues.length) * 100);

  return {
    ...place,
    washroomFeatures,
    verificationStatus,
    verificationSourceLabel,
    accessibilityCompletenessScore,
    lastUpdated: latestVerifiedAt,
    pendingReportsCount: pendingReports.length,
    verifiedCommunityReportsCount: verifiedReports.length,
    reports: reports.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

export function mapSdkPlaceToAccessibleFacility(
  sdkPlace: google.maps.places.Place,
  category: FacilityCategory,
  originLat: number,
  originLng: number,
  language: AppLanguage
): AccessiblePlace {
  const loc = sdkPlace.location;
  const lat = loc ? (typeof loc.lat === "function" ? loc.lat() : Number(loc.lat)) : originLat;
  const lng = loc ? (typeof loc.lng === "function" ? loc.lng() : Number(loc.lng)) : originLng;
  const distanceMeters = haversineDistanceMeters(originLat, originLng, lat, lng);

  const acc = sdkPlace.accessibilityOptions;
  const toStatus = (val: boolean | null | undefined): AccessibilityFeatureStatus =>
    val === true ? "verified_yes" : val === false ? "verified_no" : "unverified";

  const washroomFeatures: WashroomAccessibilityFeatures = {
    wheelchairAccessibleEntrance: toStatus(acc?.hasWheelchairAccessibleEntrance),
    stepFreeAccess: toStatus(acc?.hasWheelchairAccessibleEntrance),
    wheelchairAccessibleStall: toStatus(acc?.hasWheelchairAccessibleRestroom),
    grabBars: "unverified",
    accessibleSink: "unverified",
    adequateManoeuvringSpace: "unverified",
    accessibleDoor: toStatus(acc?.hasWheelchairAccessibleEntrance),
    genderNeutralWashroom: "unverified",
  };

  const hasGoogleAccessibilityInfo =
    acc?.hasWheelchairAccessibleEntrance !== null && acc?.hasWheelchairAccessibleEntrance !== undefined ||
    acc?.hasWheelchairAccessibleRestroom !== null && acc?.hasWheelchairAccessibleRestroom !== undefined ||
    acc?.hasWheelchairAccessibleParking !== null && acc?.hasWheelchairAccessibleParking !== undefined ||
    acc?.hasWheelchairAccessibleSeating !== null && acc?.hasWheelchairAccessibleSeating !== undefined;

  const featureValues = Object.values(washroomFeatures);
  const confirmedCount = featureValues.filter((v) => v !== "unverified").length;
  const accessibilityCompletenessScore = Math.round((confirmedCount / featureValues.length) * 100);

  return {
    id: sdkPlace.id || `${lat.toFixed(5)}_${lng.toFixed(5)}`,
    name: sdkPlace.displayName || (language === "hi" ? "अनाम स्थान" : "Point of Interest"),
    category,
    primaryType: sdkPlace.primaryType || undefined,
    primaryTypeDisplayName: sdkPlace.primaryTypeDisplayName || undefined,
    formattedAddress: sdkPlace.formattedAddress || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    shortFormattedAddress: sdkPlace.shortFormattedAddress || sdkPlace.formattedAddress || undefined,
    location: { lat, lng },
    distanceMeters,
    businessStatus: sdkPlace.businessStatus || undefined,
    isOpenNow: null,
    weekdayDescriptions: sdkPlace.regularOpeningHours?.weekdayDescriptions || undefined,
    rating: typeof sdkPlace.rating === "number" ? sdkPlace.rating : null,
    userRatingCount: typeof sdkPlace.userRatingCount === "number" ? sdkPlace.userRatingCount : null,
    nationalPhoneNumber: sdkPlace.nationalPhoneNumber || null,
    internationalPhoneNumber: sdkPlace.internationalPhoneNumber || null,
    websiteUri: sdkPlace.websiteURI || null,
    googleMapsUri: sdkPlace.googleMapsURI || null,
    directionsUri: `https://www.google.com/maps/dir/?api=1&origin=${originLat},${originLng}&destination=${lat},${lng}`,
    hasRestroomFlag: typeof sdkPlace.hasRestroom === "boolean" ? sdkPlace.hasRestroom : null,
    accessibilityOptions: {
      wheelchairAccessibleParking:
        typeof acc?.hasWheelchairAccessibleParking === "boolean"
          ? acc.hasWheelchairAccessibleParking
          : null,
      wheelchairAccessibleEntrance:
        typeof acc?.hasWheelchairAccessibleEntrance === "boolean"
          ? acc.hasWheelchairAccessibleEntrance
          : null,
      wheelchairAccessibleRestroom:
        typeof acc?.hasWheelchairAccessibleRestroom === "boolean"
          ? acc.hasWheelchairAccessibleRestroom
          : null,
      wheelchairAccessibleSeating:
        typeof acc?.hasWheelchairAccessibleSeating === "boolean"
          ? acc.hasWheelchairAccessibleSeating
          : null,
    },
    washroomFeatures,
    verificationStatus: hasGoogleAccessibilityInfo ? "google_verified" : "unverified",
    verificationSourceLabel: hasGoogleAccessibilityInfo
      ? language === "hi"
        ? "गूगल सुगम्यता जानकारी"
        : "Google Accessibility Info"
      : language === "hi"
      ? "सुगम्यता जानकारी सत्यापित नहीं है।"
      : "Accessibility information not verified.",
    accessibilityCompletenessScore,
    lastUpdated: null,
    pendingReportsCount: 0,
    verifiedCommunityReportsCount: 0,
    reports: [],
  };
}

const JS_CATEGORY_NEARBY_TYPES: Record<FacilityCategory, string[]> = {
  landmarks: ["tourist_attraction", "museum", "historical_landmark", "park", "art_gallery"],
  washrooms: [],
  parking: ["parking"],
  restaurants: ["restaurant", "cafe"],
  hospitals: ["hospital", "pharmacy", "medical_clinic"],
  "public-places": ["park", "library", "museum", "shopping_mall"],
  transport: ["train_station", "subway_station", "bus_station", "transit_station"],
};

const JS_CATEGORY_TEXT_QUERY: Record<FacilityCategory, string> = {
  landmarks: "landmarks tourist attractions monuments museums points of interest",
  washrooms: "public restroom wheelchair accessible washroom toilet",
  parking: "wheelchair accessible parking lot",
  restaurants: "wheelchair accessible restaurant cafe",
  hospitals: "hospital clinic pharmacy",
  "public-places": "public park library museum community center",
  transport: "metro station railway station bus station",
};

export async function searchPlacesWithJsSdk(
  placesLib: google.maps.PlacesLibrary,
  params: {
    lat: number;
    lng: number;
    category: FacilityCategory;
    radiusMeters?: number;
    query?: string;
    openNow?: boolean;
    language?: AppLanguage;
  }
): Promise<AccessiblePlace[]> {
  const language = params.language || getSpeechLanguage();
  const clampedRadius = Math.max(250, Math.min(25000, Number(params.radiusMeters) || 3000));
  const qText = (params.query || "").trim();
  const useTextSearch = params.category === "washrooms" || Boolean(qText) || Boolean(params.openNow);

  try {
    let rawPlaces: google.maps.places.Place[] = [];

    if (!useTextSearch && JS_CATEGORY_NEARBY_TYPES[params.category]?.length > 0) {
      const nearbyRes = await placesLib.Place.searchNearby({
        fields: JS_PLACE_FIELDS,
        includedPrimaryTypes: JS_CATEGORY_NEARBY_TYPES[params.category],
        maxResultCount: 20,
        rankPreference: placesLib.SearchNearbyRankPreference?.DISTANCE ?? "DISTANCE",
        locationRestriction: {
          center: { lat: params.lat, lng: params.lng },
          radius: clampedRadius,
        },
        language,
        internalUsageAttributionIds: GMP_ATTRIBUTION_IDS,
      });
      rawPlaces = Array.isArray(nearbyRes?.places) ? nearbyRes.places : [];
    }

    // Fallback to text search for washrooms, keyword queries, openNow, or sparse landmark regions
    if (useTextSearch || (params.category === "landmarks" && rawPlaces.length === 0)) {
      const baseQuery = JS_CATEGORY_TEXT_QUERY[params.category] || "landmarks points of interest";
      const textRes = await placesLib.Place.searchByText({
        fields: JS_PLACE_FIELDS,
        textQuery: qText ? `${qText} ${baseQuery}`.trim() : baseQuery,
        maxResultCount: 20,
        rankPreference: placesLib.SearchByTextRankPreference?.DISTANCE ?? "DISTANCE",
        locationBias: {
          center: { lat: params.lat, lng: params.lng },
          radius: clampedRadius,
        },
        language,
        ...(params.openNow ? { isOpenNow: true } : {}),
        internalUsageAttributionIds: GMP_ATTRIBUTION_IDS,
      });
      rawPlaces = Array.isArray(textRes?.places) ? textRes.places : [];
    }

    return rawPlaces
      .map((p) =>
        mapSdkPlaceToAccessibleFacility(p, params.category, params.lat, params.lng, language)
      )
      .sort((a, b) => a.distanceMeters - b.distanceMeters);
  } catch (err: any) {
    const isQuota = dispatchQuotaIfNeeded(err?.code, err?.message || "");
    if (isQuota) {
      const quotaErr = new Error(
        language === "hi"
          ? "गूगल मैप्स कोटा सीमा समाप्त हो गई है। कृपया बाद में पुनः प्रयास करें।"
          : "Google Maps quota limit exceeded. Please try again later."
      );
      (quotaErr as any).quotaExceeded = true;
      throw quotaErr;
    }
    throw err;
  }
}

export async function getPlaceDetailsWithJsSdk(
  placesLib: google.maps.PlacesLibrary,
  placeId: string,
  originLat: number,
  originLng: number,
  category: FacilityCategory,
  language: AppLanguage = getSpeechLanguage()
): Promise<AccessiblePlace> {
  const sdkPlace = new placesLib.Place({ id: placeId, requestedLanguage: language });
  try {
    const { place } = await sdkPlace.fetchFields({ fields: JS_PLACE_FIELDS });
    const mapped = mapSdkPlaceToAccessibleFacility(
      place,
      category,
      originLat,
      originLng,
      language
    );
    const reports = await fetchPlaceReports(placeId).catch(() => []);
    return applyCommunityReportsToPlace(mapped, reports, language);
  } catch (err: any) {
    dispatchQuotaIfNeeded(err?.code, err?.message || "");
    throw err;
  }
}

export async function geocodeLocation(address: string): Promise<GeocodeLocationResult> {
  const language = getSpeechLanguage();
  const res = await fetch(
    `/api/maps/geocode?address=${encodeURIComponent(address)}&language=${encodeURIComponent(language)}`
  );
  const data = await res.json().catch(() => ({}));
  checkQuotaExceeded(res, data);
  if (!res.ok) {
    throw new Error(
      data?.error ||
        (language === "hi"
          ? "उस स्थान को खोजा नहीं जा सका। कृपया दूसरा क्षेत्र या पता लिखें।"
          : "Could not locate that address.")
    );
  }
  return data;
}

export async function reverseGeocodeLocation(
  lat: number,
  lng: number
): Promise<GeocodeLocationResult> {
  const language = getSpeechLanguage();
  const res = await fetch(
    `/api/maps/reverse-geocode?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(
      String(lng)
    )}&language=${encodeURIComponent(language)}`
  );
  const data = await res.json().catch(() => ({}));
  checkQuotaExceeded(res, data);
  if (!res.ok) {
    throw new Error(
      data?.error ||
        (language === "hi" ? "वर्तमान पते का पता नहीं लगाया जा सका।" : "Could not reverse-geocode coordinates.")
    );
  }
  return data;
}

export async function searchAccessiblePlaces(params: {
  lat: number;
  lng: number;
  category: FacilityCategory;
  radiusMeters?: number;
  query?: string;
  openNow?: boolean;
  language?: AppLanguage;
}): Promise<AccessiblePlace[]> {
  const language = params.language || getSpeechLanguage();
  const res = await fetch("/api/places/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...params, language }),
  });
  const data = await res.json().catch(() => ({}));
  checkQuotaExceeded(res, data);
  if (!res.ok) {
    throw new Error(
      data?.error ||
        (language === "hi"
          ? "आस-पास के स्थान खोजने में समस्या आई।"
          : "Failed to search nearby accessible facilities.")
    );
  }
  return Array.isArray(data?.places) ? data.places : [];
}

export async function getPlaceDetails(
  placeId: string,
  lat?: number,
  lng?: number,
  category: FacilityCategory = "landmarks"
): Promise<AccessiblePlace> {
  const language = getSpeechLanguage();
  const query = new URLSearchParams();
  if (lat !== undefined && lng !== undefined) {
    query.set("lat", String(lat));
    query.set("lng", String(lng));
  }
  query.set("category", category);
  query.set("language", language);
  const res = await fetch(`/api/places/${encodeURIComponent(placeId)}?${query.toString()}`);
  const data = await res.json().catch(() => ({}));
  checkQuotaExceeded(res, data);
  if (!res.ok || !data?.place) {
    throw new Error(
      data?.error ||
        (language === "hi" ? "स्थान का विवरण लोड नहीं हो सका।" : "Could not load place details.")
    );
  }
  return data.place;
}

export async function computeAccessibleRoute(params: {
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  travelMode: RouteTravelMode;
  language?: AppLanguage;
}): Promise<RouteDirectionsResult> {
  const language = params.language || getSpeechLanguage();
  const res = await fetch("/api/routes/compute", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...params, language }),
  });
  const data = await res.json().catch(() => ({}));
  checkQuotaExceeded(res, data);
  if (!res.ok || !data?.route) {
    throw new Error(
      data?.error ||
        (language === "hi"
          ? "इस यात्रा माध्यम के लिए मार्ग नहीं निकाला जा सका।"
          : "Could not compute route directions.")
    );
  }
  return data.route;
}

export async function fetchPlaceReports(
  placeId: string
): Promise<CommunityAccessibilityReport[]> {
  const language = getSpeechLanguage();
  const res = await fetch(
    `/api/accessibility-reports/${encodeURIComponent(placeId)}?language=${encodeURIComponent(language)}`
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return [];
  return Array.isArray(data?.reports) ? data.reports : [];
}

export async function submitAccessibilityReport(params: {
  placeId: string;
  placeName?: string;
  reportType: CommunityReportType;
  note: string;
  features?: Partial<WashroomAccessibilityFeatures>;
}): Promise<CommunityAccessibilityReport> {
  const language = getSpeechLanguage();
  const res = await fetch("/api/accessibility-reports", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...params, language }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.report) {
    throw new Error(
      data?.error ||
        (language === "hi" ? "सामुदायिक रिपोर्ट भेजी नहीं जा सकी।" : "Failed to submit community report.")
    );
  }
  return data.report;
}

export async function moderateAccessibilityReport(
  reportId: string,
  decision: "verified" | "rejected"
): Promise<CommunityAccessibilityReport> {
  const language = getSpeechLanguage();
  const res = await fetch(`/api/accessibility-reports/${encodeURIComponent(reportId)}/moderate`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ decision, language }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.report) {
    throw new Error(
      data?.error ||
        (language === "hi" ? "रिपोर्ट की समीक्षा करने में त्रुटि हुई।" : "Failed to moderate report.")
    );
  }
  return data.report;
}

export function formatDistance(
  meters: number,
  language: AppLanguage = getSpeechLanguage()
): string {
  if (!Number.isFinite(meters) || meters < 0) return "—";
  if (language === "hi") {
    if (meters < 1000) return `${Math.round(meters)} मी.`;
    return `${(meters / 1000).toFixed(1)} कि.मी.`;
  }
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

