"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useRegion } from "@/context/RegionContext";
import {
  Search,
  MapPin,
  GraduationCap,
  CalendarDays,
  Filter,
  X,
  ArrowRight,
  ShieldCheck,
  Loader2
} from "lucide-react";
import { getDoctors, getStudentsForMap } from "@/app/(public)/directory/actions";
import { getSeminarsForMap } from "@/app/(public)/seminars/actions";
import { pinsToFeatures, type SeminarMapPin } from "@/lib/seminars/map-pins";
import { isPracticeListing, listingCardCopy, listingPhotos } from "@/lib/listing-display";
import { Doctor } from "@/types/directory";

interface GlobalNetworkMapProps {
  defaultLayer?: "all" | "student" | "seminar";
  externalSearchQuery?: string;
  onSearchChange?: (q: string) => void;
  externalLocationQuery?: string;
  initialDoctors?: Doctor[];
  listDoctors?: Doctor[];
  highlightedDoctorId?: string | null;
  onMarkerClick?: (doctor: Record<string, any>) => void;
  onMarkerDeselect?: () => void;
  patientMode?: boolean;
  seminarPins?: SeminarMapPin[];
  userLocation?: { lat: number; lng: number } | null;
  emptyLabel?: string;
  onUserMove?: (bounds: [number, number, number, number]) => void;
}

export default function GlobalNetworkMap({
  defaultLayer = "all",
  externalSearchQuery = "",
  onSearchChange,
  externalLocationQuery = "",
  initialDoctors = [],
  listDoctors = [],
  highlightedDoctorId = null,
  onMarkerClick,
  onMarkerDeselect,
  patientMode = false,
  seminarPins,
  userLocation = null,
  emptyLabel = "",
  onUserMove,
}: GlobalNetworkMapProps) {
  const router = useRouter();
  const { region } = useRegion();
  const seminarOnly = defaultLayer === "seminar";
  const [activeLayer, setActiveLayer] = useState<"all" | "student" | "seminar">(defaultLayer);
  const [selectedPin, setSelectedPin] = useState<Record<string, any> | null>(null);
  const [internalSearchQuery, setInternalSearchQuery] = useState("");

  const searchQuery = externalSearchQuery || internalSearchQuery;

  const handleSearchChange = (val: string) => {
    if (onSearchChange) onSearchChange(val);
    else setInternalSearchQuery(val);
  };

  const [doctors, setDoctors] = useState<Doctor[]>(initialDoctors);
  const [seminars, setSeminars] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Send highlight command to iframe
  useEffect(() => {
    if (!iframeRef.current?.contentWindow) return;
    iframeRef.current.contentWindow.postMessage({
      type: 'highlight-marker',
      doctorId: highlightedDoctorId || null
    }, window.location.origin);
  }, [highlightedDoctorId]);

  // Map centering is handled exclusively by force-raw-markers → fitToFeatures.
  // When doctors change from a new search, the marker sync effect sends
  // force-raw-markers which auto-zooms the map to fit all result pins.
  // No separate geocode/set-view — one mechanism, no race.

  const currentBounds = useRef<[number, number, number, number] | null>(null);
  const currentZoom = useRef<number>(4);

  const updateMapData = useCallback(async (bounds: [number, number, number, number], zoom: number) => {
    currentBounds.current = bounds;
    currentZoom.current = zoom;
    if ((seminarOnly && seminarPins) || (initialDoctors.length > 0 && activeLayer === 'all')) return;

    setLoading(true);
    try {
      if (activeLayer === 'seminar') {
        const result = await getSeminarsForMap();
        setSeminars(result);
      } else if (activeLayer === 'student') {
        const result = await getStudentsForMap({ bounds, limit: 100 });
        setStudents(result);
      } else {
        const result = await getDoctors({ bounds, regionCode: region.code, limit: 500 });
        setDoctors(result.doctors);
      }
    } catch (e) {
      console.error("Error updating map data:", e);
    } finally {
      setLoading(false);
    }
  }, [activeLayer, region.code, initialDoctors.length, seminarOnly, seminarPins]);

  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    if (mapReady) return;
    const interval = setInterval(() => {
      iframeRef.current?.contentWindow?.postMessage({ type: 'is-ready' }, window.location.origin);
    }, 1000);
    return () => clearInterval(interval);
  }, [mapReady]);

  // Set initial view when map is ready (only once per region change)
  const initialViewSent = useRef(false);
  useEffect(() => {
    if (!mapReady || !iframeRef.current?.contentWindow || seminarOnly) return;
    // Only send initial view once — markers handle fit-to-bounds
    if (!initialViewSent.current) {
      initialViewSent.current = true;
      iframeRef.current.contentWindow.postMessage({
        type: 'set-view',
        center: region.mapDefaults.center,
        zoom: region.mapDefaults.zoom
      }, window.location.origin);
    }
  }, [mapReady, region.code, seminarOnly]);

  // Build marker data — include extra props for preview card
  const buildMarkerData = useCallback(() => {
    const source = patientMode ? listDoctors : (initialDoctors || []);
    return source.map(doc => {
      const lat = Number(doc.latitude);
      const lng = Number(doc.longitude);
      if (!lat || !lng || isNaN(lat) || isNaN(lng)) return null;
      if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
      const matched = (externalSearchQuery || externalLocationQuery) && listDoctors.length > 0
        ? listDoctors.some(ld => ld.id === doc.id)
        : true;
      return {
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [lng, lat] },
        properties: {
          doctorId: String(doc.id),
          name: listingCardCopy(doc).title,
          slug: doc.slug || '',
          clinic: isPracticeListing(doc) ? listingCardCopy(doc).detail : (doc.clinic_name || ''),
          city: doc.city || '',
          state: doc.state || '',
          photo_url: isPracticeListing(doc) ? (listingPhotos(doc).length === 1 ? listingPhotos(doc)[0].src : '') : (doc.photo_url || ''),
          membership_tier: doc.membership_tier || '',
          matched: matched ? 1 : 0
        }
      };
    }).filter((f): f is NonNullable<typeof f> => f !== null);
  }, [initialDoctors, listDoctors, externalSearchQuery, externalLocationQuery, patientMode]);

  // Sync markers to iframe
  // force-raw-markers (with fit-to-bounds) when the doctor list changes from a new search
  // update-markers (no re-fitting) when only the filter/highlight changes
  const prevDoctorIds = useRef<string>('');
  const seminarFeatures = useMemo(() => {
    const source = seminarPins ?? seminars;
    return pinsToFeatures(source as SeminarMapPin[]);
  }, [seminarPins, seminars]);

  useEffect(() => {
    if (!mapReady || !iframeRef.current?.contentWindow) return;
    if (seminarOnly) {
      iframeRef.current.contentWindow.postMessage({
        type: "force-raw-markers",
        data: seminarFeatures,
      }, window.location.origin);
      return;
    }
    const dataToSend = buildMarkerData();

    // Detect if the underlying doctor set changed (new search) vs just filter changes
    const newIds = (patientMode ? listDoctors : initialDoctors).map(d => d.id).sort().join(',');
    const doctorsChanged = newIds !== prevDoctorIds.current;
    prevDoctorIds.current = newIds;

    iframeRef.current.contentWindow.postMessage({
      type: doctorsChanged ? 'force-raw-markers' : 'update-markers',
      data: dataToSend,
    }, window.location.origin);
  }, [initialDoctors, listDoctors, mapReady, buildMarkerData, seminarOnly, seminarFeatures]);

  useEffect(() => {
    if (!mapReady || !iframeRef.current?.contentWindow) return;
    const frame = iframeRef.current.contentWindow;
    frame.postMessage({
      type: "set-user-location",
      lat: userLocation?.lat ?? null,
      lng: userLocation?.lng ?? null,
    }, window.location.origin);
    const postMobile = () => {
      iframeRef.current?.contentWindow?.postMessage({
        type: "set-mobile",
        mobile: patientMode && window.innerWidth < 1024,
      }, window.location.origin);
    };
    postMobile();
    window.addEventListener("resize", postMobile);
    return () => window.removeEventListener("resize", postMobile);
  }, [mapReady, userLocation, patientMode]);

  // Handle iframe messages
  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || !e.data?.type) return;
      if (e.data.type === 'MAP_INITIALIZED' || e.data.type === 'map-ready') {
        setMapReady(true);
      } else if (e.data.type === 'open-seminar') {
        const slug = String(e.data.slug || "");
        if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) router.push(`/seminars/${slug}`);
      } else if (e.data.type === 'map-move') {
        currentBounds.current = e.data.bounds;
        currentZoom.current = e.data.zoom;
        if (patientMode) onUserMove?.(e.data.bounds);
        else updateMapData(e.data.bounds, e.data.zoom);
      } else if (e.data.type === 'marker-click') {
        setSelectedPin(e.data.data);
        onMarkerClick?.(e.data.data);
      } else if (e.data.type === 'marker-deselect') {
        setSelectedPin(null);
        onMarkerDeselect?.();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [updateMapData, onMarkerClick, onMarkerDeselect, patientMode, onUserMove, router]);

  useEffect(() => {
    if (initialDoctors && initialDoctors.length > 0) setDoctors(initialDoctors);
  }, [initialDoctors]);

  // Public method: fly to a doctor on the map
  const flyToDoctor = useCallback((doctorId: string) => {
    iframeRef.current?.contentWindow?.postMessage({
      type: 'select-marker',
      doctorId
    }, window.location.origin);
  }, []);

  // Expose flyToDoctor via ref — but we'll use postMessage from parent instead

  return (
    <div className="relative w-full h-full overflow-hidden rounded-xl">
      {loading && (
        <div className="absolute inset-0 z-50 bg-white/40 backdrop-blur-sm flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-neuro-orange animate-spin" />
        </div>
      )}

      {/* Map iframe */}
      <iframe
        ref={iframeRef}
        id="network-map-iframe"
        src={seminarOnly ? "/network-map.html?layer=seminar" : "/network-map.html"}
        loading="lazy"
        className="absolute inset-0 w-full h-full border-none"
        title="Global Network Map"
      />

      {emptyLabel && (
        <div className="absolute left-1/2 top-16 z-20 -translate-x-1/2 rounded-xl bg-[#1c1c1e]/95 px-4 py-3 text-sm font-semibold text-white">
          {emptyLabel}
        </div>
      )}

      {/* Layer toggles stay off the patient directory. */}
      {!patientMode && !seminarOnly && <div className="absolute bottom-6 right-6 z-10 hidden lg:flex flex-col gap-2">
        {[
          { id: "all", label: "Doctors", icon: MapPin, bg: "bg-neuro-orange" },
          { id: "student", label: "Students", icon: GraduationCap, bg: "bg-blue-500" },
          { id: "seminar", label: "Seminars", icon: CalendarDays, bg: "bg-purple-500" }
        ].map(layer => (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            key={layer.id}
            onClick={() => setActiveLayer(layer.id as any)}
            className="flex items-center justify-end gap-2 group"
          >
            <span className="text-[10px] font-bold text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 px-2 py-1 rounded-md shadow-sm">
              {layer.label}
            </span>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-all border-2 border-white ${activeLayer === layer.id ? layer.bg + ' text-white' : 'bg-white text-gray-400'}`}>
              <layer.icon className="w-4 h-4" />
            </div>
          </motion.button>
        ))}
      </div>}

      {/* Selected pin slide-out stays on internal maps. Patient search uses the list and peek card. */}
      <AnimatePresence>
        {!patientMode && !seminarOnly && selectedPin && (
          <motion.div
            initial={{ x: "100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="absolute top-0 right-0 w-[360px] h-full bg-white/95 backdrop-blur-xl border-l border-gray-200 z-20 shadow-2xl hidden lg:flex flex-col"
          >
            <div className="p-6 flex-1 overflow-y-auto">
              <div className="flex justify-end mb-4">
                <button onClick={() => { setSelectedPin(null); onMarkerDeselect?.(); }} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-full text-gray-500 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Avatar */}
              <div className="w-16 h-16 bg-neuro-navy rounded-2xl flex items-center justify-center text-white text-xl font-black shadow-lg mb-4 overflow-hidden">
                {selectedPin.photo_url ? (
                  <img src={selectedPin.photo_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  (selectedPin.name || "NC").replace(/^Dr\.\s*/i, '').split(' ').filter(Boolean).map((n: string) => n[0]).join('').substring(0, 2)
                )}
              </div>

              <div className="flex items-center gap-1 text-[10px] font-bold text-neuro-orange uppercase tracking-widest mb-2">
                <ShieldCheck className="w-3 h-3" /> Verified
              </div>

              <h2 className="text-xl font-black text-neuro-navy">{selectedPin.name}</h2>
              <p className="text-gray-500 font-medium text-sm">{selectedPin.clinic}</p>

              <div className="flex items-center gap-2 text-sm text-gray-400 mt-2 mb-6">
                <MapPin className="w-4 h-4" />
                {[selectedPin.city, selectedPin.state].filter(Boolean).join(', ') || 'Location available on profile'}
              </div>

              <p className="text-gray-600 text-sm leading-relaxed">
                Expert in nervous-system-first chiropractic care. View the full profile to see techniques, reviews, and clinic hours.
              </p>
            </div>

            <div className="p-6 border-t border-gray-100">
              <button
                onClick={() => router.push(`/directory/${selectedPin.slug || selectedPin.doctorId}`)}
                className="w-full py-4 bg-neuro-orange hover:bg-neuro-orange/90 text-white font-black uppercase tracking-widest text-xs rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg"
              >
                View Full Profile <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
