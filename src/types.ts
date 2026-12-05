export type AppLanguage = "en" | "hi";

export interface VoiceConfig {
  language: AppLanguage;
  speechCode: "en-US" | "hi-IN";
  voiceId: string;
  label: string;
  nativeLabel: string;
  flag: string;
  displayOption: string;
}

export type AppMode =
  | "home"
  | "profile-setup"
  | "accessibility-tracker"
  | "voice-ai"
  | "speech-to-text"
  | "sign-language"
  | "easy-reader"
  | "sound-detector"
  | "guide"
  | "info";

export interface VoiceAIChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
  suggestedReplies?: string[];
  isSpeaking?: boolean;
}

export interface PhraseItem {
  id: string;
  text: string;
  textHi?: string;
  category: "everyday" | "medical" | "pharmacy" | "shopping" | "bank" | "emergency";
  gesture: string;
  gestureHi?: string;
  icon?: string;
  tips?: string;
  tipsHi?: string;
}

export interface SignDetectionResult {
  matched: boolean;
  phraseId?: string;
  phraseText?: string;
  category?: string;
  confidence: number;
  detectedGesture?: string;
  timestamp?: number;
  summary?: string;
}

export interface DyslexiaChunk {
  id: number;
  text: string;
  symbol: string;
  focusWord?: string;
}

export interface EasyReaderResult {
  originalText?: string;
  extractedFullText?: string;
  documentType?: string;
  readingTimeSeconds?: number;
  complexityLevel?: string;
  chunks: DyslexiaChunk[];
}

export interface SpeechTranscriptSegment {
  id: string;
  text: string;
  isFinal: boolean;
  timestamp: string;
  speaker?: string;
}

export type PlaybackSpeed = 0.75 | 1.0 | 1.25 | 1.5 | 2.0;

export type DisabilityCategory =
  | "visual"
  | "deaf"
  | "dyslexia"
  | "motor"
  | "cognitive"
  | "speech"
  | "general"
  | "elderly"
  | "other";

export type TintColorOverlay = "none" | "yellow" | "peach" | "mint" | "blue" | "rose";

export interface UserProfile {
  name: string;
  disabilityCategory: DisabilityCategory; // primary
  disabilities: DisabilityCategory[]; // multi-select support
  disabilityLabel: string;
  onboardingCompleted: boolean;
  age?: string;
  ageGroup?: string;
  gender?: string;
  pronouns?: string;
  preferredInputMethod?: "voice" | "symbol" | "text";
  needsVoiceAssistance?: boolean;
  audioFeedbackEnabled?: boolean;
  visualVibrationAlerts?: boolean;
  focusModeEnabled?: boolean;
  gestureCalibrated?: boolean;
}

export type FontChoice = "opendyslexic" | "atkinson" | "lexend" | "comic-neue" | "system";

export interface AccessibilitySettings {
  fontSize: "normal" | "large" | "extra-large";
  textScale: number; // 0.85 to 1.5 slider multiplier
  highContrast: boolean;
  darkMode: boolean; // Direct dark/light mode toggle
  dyslexicFont: boolean;
  fontChoice?: FontChoice;
  speechSpeed: PlaybackSpeed;
  hapticFeedback: boolean;
  symbolMode: boolean;
  audioCueSounds: boolean;
  lineSpacing: "normal" | "relaxed" | "loose";
  colorOverlay: TintColorOverlay;
  reduceMotion: boolean;
  focusMode: boolean; // Hide extraneous elements for cognitive mode
  gestureSensitivity: "high" | "medium" | "low";
  motorLargeTargets: boolean; // Extra large 56px+ tap targets
  visualVibrationAlerts: boolean; // Visual flashes and vibrations instead of sounds
}

// ==========================================
// Accessibility Tracker Types
// ==========================================

export type FacilityCategory =
  | "landmarks"
  | "washrooms"
  | "parking"
  | "restaurants"
  | "hospitals"
  | "public-places"
  | "transport";

export type AccessibilityFeatureStatus = "verified_yes" | "verified_no" | "unverified";

export type VerificationBadgeStatus =
  | "google_verified"
  | "community_verified"
  | "community_pending"
  | "unverified";

export interface WashroomAccessibilityFeatures {
  wheelchairAccessibleEntrance: AccessibilityFeatureStatus;
  stepFreeAccess: AccessibilityFeatureStatus;
  wheelchairAccessibleStall: AccessibilityFeatureStatus;
  grabBars: AccessibilityFeatureStatus;
  accessibleSink: AccessibilityFeatureStatus;
  adequateManoeuvringSpace: AccessibilityFeatureStatus;
  accessibleDoor: AccessibilityFeatureStatus;
  genderNeutralWashroom: AccessibilityFeatureStatus;
}

export interface AccessibilityOptionsSummary {
  wheelchairAccessibleParking?: boolean | null;
  wheelchairAccessibleEntrance?: boolean | null;
  wheelchairAccessibleRestroom?: boolean | null;
  wheelchairAccessibleSeating?: boolean | null;
}

export type CommunityReportType =
  | "not_accessible"
  | "temporarily_closed"
  | "incorrect_info"
  | "feature_update";

export interface CommunityAccessibilityReport {
  id: string;
  placeId: string;
  placeName?: string;
  reportType: CommunityReportType;
  note: string;
  features?: Partial<WashroomAccessibilityFeatures>;
  moderationStatus: "pending_verification" | "verified" | "rejected";
  createdAt: string;
  reviewedAt?: string;
}

export interface AccessiblePlace {
  id: string;
  name: string;
  category: FacilityCategory;
  primaryType?: string;
  primaryTypeDisplayName?: string;
  formattedAddress: string;
  shortFormattedAddress?: string;
  location: { lat: number; lng: number };
  distanceMeters: number;
  businessStatus?: string;
  isOpenNow?: boolean | null;
  weekdayDescriptions?: string[];
  rating?: number | null;
  userRatingCount?: number | null;
  nationalPhoneNumber?: string | null;
  internationalPhoneNumber?: string | null;
  websiteUri?: string | null;
  googleMapsUri?: string | null;
  directionsUri?: string | null;
  hasRestroomFlag?: boolean | null;
  accessibilityOptions: AccessibilityOptionsSummary;
  washroomFeatures: WashroomAccessibilityFeatures;
  verificationStatus: VerificationBadgeStatus;
  verificationSourceLabel: string;
  accessibilityCompletenessScore: number;
  lastUpdated?: string | null;
  pendingReportsCount?: number;
  verifiedCommunityReportsCount?: number;
  reports?: CommunityAccessibilityReport[];
}

export interface TrackerFilters {
  wheelchairAccessible: boolean;
  stepFreeEntrance: boolean;
  grabBars: boolean;
  accessibleStall: boolean;
  verifiedOnly: boolean;
  openNowOnly: boolean;
  maxDistanceMeters: number;
}

export type TrackerSortBy = "nearest" | "completeness" | "rating";

export type RouteTravelMode = "WALK" | "DRIVE" | "TRANSIT";

export interface RouteDirectionsStep {
  instruction: string;
  maneuver?: string;
  distanceMeters?: number;
  durationText?: string;
}

export interface RouteDirectionsResult {
  distanceMeters: number;
  durationSeconds: number;
  durationText: string;
  encodedPolyline: string;
  travelMode: RouteTravelMode;
  steps: RouteDirectionsStep[];
  accessibilityNote: string;
  warnings: string[];
}

export interface GeocodeLocationResult {
  placeId?: string;
  formattedAddress: string;
  lat: number;
  lng: number;
}
