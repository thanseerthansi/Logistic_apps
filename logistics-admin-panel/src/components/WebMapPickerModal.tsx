'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Navigation, X, Check, Loader2 } from 'lucide-react';

interface WebMapPickerModalProps {
  isOpen: boolean;
  title: string;
  initialLat?: number;
  initialLng?: number;
  onClose: () => void;
  onConfirm: (location: { address: string; lat: number; lng: number }) => void;
}

interface SearchSuggestion {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export default function WebMapPickerModal({
  isOpen,
  title,
  initialLat = 37.7749,
  initialLng = -122.4194,
  onClose,
  onConfirm,
}: WebMapPickerModalProps) {
  const [lat, setLat] = useState(initialLat);
  const [lng, setLng] = useState(initialLng);
  const [address, setAddress] = useState('Resolving location...');
  const [geocoding, setGeocoding] = useState(false);

  // Search Autocomplete State
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const searchTimer = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isOpen) {
      setLat(initialLat);
      setLng(initialLng);
      setSearchQuery('');
      setSuggestions([]);
      setShowSuggestions(false);
      reverseGeocode(initialLat, initialLng);
    }
  }, [isOpen, initialLat, initialLng]);

  const reverseGeocode = async (targetLat: number, targetLng: number) => {
    setGeocoding(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${targetLat}&lon=${targetLng}&zoom=18&addressdetails=1`,
        { headers: { 'User-Agent': 'LogiFlow-TMS-AdminPanel/1.0' } },
      );
      const data = await res.json();
      if (data && data.display_name) {
        setAddress(data.display_name);
      } else {
        setAddress(`Location (${targetLat.toFixed(4)}, ${targetLng.toFixed(4)})`);
      }
    } catch {
      setAddress(`Pin Location (${targetLat.toFixed(4)}, ${targetLng.toFixed(4)})`);
    } finally {
      setGeocoding(false);
    }
  };

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);

    if (text.trim().length < 3) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    setSearching(true);
    searchTimer.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            text.trim(),
          )}&limit=5&addressdetails=1`,
          { headers: { 'User-Agent': 'LogiFlow-TMS-AdminPanel/1.0' } },
        );
        const data = await res.json();
        if (Array.isArray(data)) {
          setSuggestions(data);
          setShowSuggestions(true);
        }
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 400);
  };

  const handleSelectSuggestion = (item: SearchSuggestion) => {
    const targetLat = parseFloat(item.lat);
    const targetLng = parseFloat(item.lon);
    setLat(targetLat);
    setLng(targetLng);
    setAddress(item.display_name);
    setSearchQuery(item.display_name.split(',')[0]);
    setShowSuggestions(false);
    setSuggestions([]);
  };

  const handlePanMap = (deltaLat: number, deltaLng: number) => {
    const newLat = lat + deltaLat;
    const newLng = lng + deltaLng;
    setLat(newLat);
    setLng(newLng);
    reverseGeocode(newLat, newLng);
  };

  const handleUseCurrentLocation = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const userLat = pos.coords.latitude;
          const userLng = pos.coords.longitude;
          setLat(userLat);
          setLng(userLng);
          reverseGeocode(userLat, userLng);
        },
        () => {
          // Fallback if browser permission is blocked
          const userLat = 37.7833;
          const userLng = -122.4167;
          setLat(userLat);
          setLng(userLng);
          reverseGeocode(userLat, userLng);
        },
      );
    }
  };

  const handleConfirm = () => {
    if (!address) return;
    onConfirm({ address, lat, lng });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-800 text-base">{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar Overlay */}
        <div className="p-4 bg-white border-b border-slate-100 relative">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 absolute left-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search address, city, or warehouse landmark..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {searching && <Loader2 className="w-4 h-4 absolute right-3.5 text-indigo-600 animate-spin" />}
          </div>

          {/* Autocomplete Dropdown Suggestions */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-4 right-4 top-16 bg-white rounded-xl shadow-xl border border-slate-200 z-50 max-h-48 overflow-y-auto divide-y divide-slate-100">
              {suggestions.map((item) => (
                <button
                  key={item.place_id}
                  onClick={() => handleSelectSuggestion(item)}
                  className="w-full text-left px-4 py-3 hover:bg-indigo-50/60 transition-colors flex items-start gap-2.5"
                >
                  <MapPin className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span className="text-xs text-slate-700 font-medium leading-relaxed">
                    {item.display_name}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Map Canvas View */}
        <div className="relative flex-1 min-h-[320px] bg-slate-900 flex items-center justify-center overflow-hidden">
          {/* Grid Pattern */}
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:16px_16px]" />

          {/* Center Uber Target Pin */}
          <div className="relative z-10 flex flex-col items-center pointer-events-none">
            <div className="bg-slate-900 border border-indigo-500 text-indigo-400 px-3 py-1 rounded-lg text-[11px] font-bold shadow-lg mb-1">
              Uber Target Pin
            </div>
            <MapPin className="w-10 h-10 text-red-500 fill-red-500 drop-shadow-md animate-bounce" />
          </div>

          {/* Floating GPS Button */}
          <button
            onClick={handleUseCurrentLocation}
            className="absolute bottom-4 left-4 z-20 bg-white hover:bg-slate-50 text-indigo-600 px-3.5 py-2.5 rounded-xl font-semibold text-xs shadow-lg border border-slate-200 flex items-center gap-2 transition-all"
          >
            <Navigation className="w-4 h-4 text-indigo-600" />
            <span>Use Browser GPS</span>
          </button>

          {/* Interactive Pan Arrow Buttons */}
          <div className="absolute bottom-4 right-4 z-20 flex flex-col items-center gap-1.5 bg-slate-800/80 p-2 rounded-2xl backdrop-blur-md border border-slate-700">
            <button
              onClick={() => handlePanMap(0.005, 0)}
              className="w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600 text-white flex items-center justify-center font-bold text-xs"
            >
              ↑
            </button>
            <div className="flex gap-1.5">
              <button
                onClick={() => handlePanMap(0, -0.005)}
                className="w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600 text-white flex items-center justify-center font-bold text-xs"
              >
                ←
              </button>
              <button
                onClick={() => handlePanMap(0, 0.005)}
                className="w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600 text-white flex items-center justify-center font-bold text-xs"
              >
                →
              </button>
            </div>
            <button
              onClick={() => handlePanMap(-0.005, 0)}
              className="w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600 text-white flex items-center justify-center font-bold text-xs"
            >
              ↓
            </button>
          </div>
        </div>

        {/* Address Preview & Confirm Bar */}
        <div className="p-5 bg-white border-t border-slate-100 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold shrink-0 mt-0.5">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <div className="text-[11px] font-bold text-indigo-600">
                GPS: {lat.toFixed(5)}, {lng.toFixed(5)}
              </div>
              {geocoding ? (
                <div className="text-xs text-slate-400 font-medium flex items-center gap-2 mt-0.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Reverse geocoding address...</span>
                </div>
              ) : (
                <div className="text-xs font-semibold text-slate-800 mt-0.5 leading-relaxed">
                  {address}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-md shadow-indigo-600/20 transition-all"
            >
              <Check className="w-4 h-4" />
              <span>Confirm Location</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
