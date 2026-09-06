'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Search, Clock, Star, ArrowRight, MapPin, Sparkles, AlertCircle, X } from 'lucide-react';
import { api } from '@/services/api';
import { Train } from '@railpulse/types';
import { useTrainStore } from '@/stores/useTrainStore';

interface SearchHeroProps {
  onSelectTrain: (train: Train) => void;
}

export const SearchHero: React.FC<SearchHeroProps> = ({ onSelectTrain }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Train[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    recentSearches,
    favouriteTrains,
    addRecentSearch,
    clearRecentSearches,
    isFavourite,
    toggleFavourite,
    loadPersistedData
  } = useTrainStore();

  useEffect(() => {
    loadPersistedData();
  }, [loadPersistedData]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    // Phase 2.1: Reduce debounce to 200ms as per plan
    const timeout = setTimeout(async () => {
      try {
        const data = await api.searchTrains(query);
        if (cancelled) return;
        setResults(data);
        setActiveIndex(0);
        setIsOpen(true);
      } catch {
        if (cancelled) return;
        setResults([]);
        setError('Search unavailable. Check your connection and try again.');
        setIsOpen(true);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = async (train: Train) => {
    addRecentSearch(train);
    setIsOpen(false);
    setQuery('');
    try {
      const details = await api.getTrain(train.number);
      onSelectTrain(details);
    } catch {
      onSelectTrain(train);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'Enter') && results.length) {
      setIsOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      handleSelect(results[activeIndex]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <section className="relative py-12 md:py-20 px-4 max-w-4xl mx-auto text-center">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-rail-blue/5 blur-[100px] pointer-events-none -z-10 rounded-full" />

      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rail-blue/10 border border-rail-blue/20 text-rail-blue text-xs font-semibold mb-6">
        <Sparkles className="w-3.5 h-3.5" />
        <span>Live Indian Railways search</span>
      </div>

      <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-slate-900 mb-4">
        Where is your train?
      </h1>
      <p className="text-slate-600 text-sm md:text-base max-w-xl mx-auto mb-8">
        Search any train number or name across India. Track live position, ETA, delay, weather, and the route map.
      </p>

      <div ref={containerRef} className="relative max-w-2xl mx-auto mb-10 text-left">
        <div className="relative flex items-center shadow-floating rounded-2xl bg-white border border-slate-200 focus-within:border-rail-blue focus-within:ring-4 focus-within:ring-rail-blue/10 transition-all">
          <div className="pl-4 text-slate-400">
            <Search className="w-5 h-5" />
          </div>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value.slice(0, 100))}
            onFocus={() => { if (results.length > 0 || error) setIsOpen(true); }}
            onKeyDown={onKeyDown}
            placeholder="Train number or name (e.g. 12951, Rajdhani, Vande Bharat)"
            className="w-full py-4 pl-3 pr-20 text-sm md:text-base bg-transparent rounded-2xl text-slate-900 placeholder:text-slate-400 focus:outline-none"
            aria-label="Search trains"
            autoComplete="off"
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(''); setResults([]); setIsOpen(false); inputRef.current?.focus(); }}
              className="absolute right-12 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          {isLoading && (
            <div className="absolute right-4 w-5 h-5 border-2 border-rail-blue border-t-transparent rounded-full animate-spin" />
          )}
        </div>

        {isOpen && (
          <div className="absolute top-full mt-2 left-0 right-0 z-50 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-xl shadow-2xl overflow-hidden">
            {error ? (
              <div className="p-6 text-center text-sm">
                <AlertCircle className="w-6 h-6 mx-auto mb-2 text-amber-500" />
                <p className="font-medium text-slate-800">Search is temporarily unavailable</p>
                <p className="text-xs text-slate-500 mt-1">{error}</p>
              </div>
            ) : results.length > 0 ? (
              <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100" role="listbox">
                {results.map((train, index) => (
                  <div
                    key={`${train.number}-${train.id}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => handleSelect(train)}
                    className={`p-4 cursor-pointer flex items-center justify-between transition-colors group ${
                      index === activeIndex ? 'bg-rail-blue-light' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-rail-blue-light text-rail-blue flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                        {train.number}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-semibold text-sm text-slate-900 group-hover:text-rail-blue truncate">
                          {train.name}
                        </h4>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">
                            {train.originStationName} ({train.originStationCode}) → {train.destinationStationName} ({train.destinationStationCode})
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavourite(train);
                        }}
                        className="p-2 rounded-full hover:bg-white min-h-11 min-w-11 flex items-center justify-center"
                        aria-label={isFavourite(train.id) ? 'Remove favourite' : 'Add favourite'}
                      >
                        <Star className={`w-4 h-4 ${isFavourite(train.id) ? 'fill-amber-500 text-amber-500' : 'text-slate-300'}`} />
                      </button>
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-rail-blue group-hover:text-white">
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : query.trim().length >= 2 && !isLoading ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                <AlertCircle className="w-6 h-6 mx-auto mb-2 text-slate-400" />
                <p className="font-medium text-slate-700">No trains found. Try a train number or a different name.</p>
              </div>
            ) : null}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              Recent Searches
            </h3>
            {recentSearches.length > 0 && (
              <button type="button" onClick={clearRecentSearches} className="text-[11px] text-rail-blue font-semibold">
                Clear
              </button>
            )}
          </div>
          <div className="space-y-2">
            {recentSearches.length > 0 ? (
              recentSearches.slice(0, 5).map((train) => (
                <div
                  key={`recent-${train.number}`}
                  onClick={() => handleSelect(train)}
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-200"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">{train.number}</span>
                    <span className="text-xs font-medium text-slate-800 truncate">{train.name}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0 ml-2">
                    {train.originStationCode} → {train.destinationStationCode}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 py-3 text-center">Search a train to start tracking. Recents stay on this device.</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              Favourite Trains
            </h3>
            <span className="text-[11px] text-slate-400">{favouriteTrains.length} pinned</span>
          </div>
          <div className="space-y-2">
            {favouriteTrains.length > 0 ? (
              favouriteTrains.slice(0, 5).map((train) => (
                <div
                  key={`fav-${train.number}`}
                  onClick={() => handleSelect(train)}
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-200"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">{train.number}</span>
                    <span className="text-xs font-medium text-slate-800 truncate">{train.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); toggleFavourite(train); }}
                    className="text-amber-500 p-2 min-h-11 min-w-11 flex items-center justify-center"
                    aria-label="Unpin favourite"
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-500" />
                  </button>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 py-3 text-center">Pin frequent trains with the star in search results.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
