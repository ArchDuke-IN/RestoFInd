import Link from 'next/link';
import { useState } from 'react';
import dynamic from 'next/dynamic';

const Map = dynamic(() => import('./Map'), { ssr: false });

const VenueList = ({ places, location, favorites = [], onToggleFavorite }) => {
    const [hoveredPlace, setHoveredPlace] = useState(null);
    const [shareMessage, setShareMessage] = useState('');

    const sharePlace = (place) => {
        const placeName = place.properties?.name || 'Amazing Place';
        const placeAddress = place.properties?.formatted || '';
        const shareText = `Check out ${placeName}!\n${placeAddress}\nView on RestoFind: ${window.location.origin}`;

        // Direct clipboard copy - more reliable
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(shareText)
                .then(() => {
                    setShareMessage('📋 Copied to clipboard!');
                    setTimeout(() => setShareMessage(''), 3000);
                })
                .catch(() => {
                    fallbackCopy(shareText);
                });
        } else {
            fallbackCopy(shareText);
        }
    };

    const fallbackCopy = (text) => {
        try {
            const textArea = document.createElement('textarea');
            textArea.value = text;
            textArea.style.position = 'fixed';
            textArea.style.left = '-999999px';
            textArea.style.top = '-999999px';
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();

            const successful = document.execCommand('copy');
            document.body.removeChild(textArea);

            if (successful) {
                setShareMessage('📋 Copied to clipboard!');
            } else {
                setShareMessage('❌ Could not copy');
            }
        } catch (err) {
            setShareMessage('❌ Could not copy');
        }
        setTimeout(() => setShareMessage(''), 3000);
    };

    if (!places || places.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-64 text-gray-400 animate-fade-in">
                <svg className="w-20 h-20 mb-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <p className="text-lg font-medium text-gray-300">No places found nearby</p>
                <p className="text-sm text-gray-500">Try adjusting your filters or search location</p>
            </div>
        );
    }

    const getPlaceImage = (place) => {
        if (place.properties?.datasource?.raw?.image) {
            return place.properties.datasource.raw.image;
        }
        if (place.properties?.website) {
            try {
                const domain = new URL(place.properties.website).hostname;
                return `https://www.google.com/s2/favicons?domain=${domain}&sz=256`;
            } catch (e) {
                // Invalid URL, continue to fallback
            }
        }
        const placeName = place.properties?.name || 'restaurant';
        const categories = place.properties?.categories || [];
        let searchTerm = placeName;
        if (categories.some(cat => cat.includes('restaurant') || cat.includes('catering'))) {
            searchTerm = `${placeName} restaurant interior`;
        } else if (categories.some(cat => cat.includes('accommodation') || cat.includes('hotel'))) {
            searchTerm = `${placeName} hotel room`;
        }
        const encodedSearch = encodeURIComponent(searchTerm);
        return `https://source.unsplash.com/400x300/?${encodedSearch}`;
    };

    const getCategoryIcon = (categories) => {
        if (categories.some(cat => cat.includes('restaurant') || cat.includes('catering'))) return '🍽️';
        if (categories.some(cat => cat.includes('accommodation') || cat.includes('hotel'))) return '🏨';
        if (categories.some(cat => cat.includes('cafe'))) return '☕';
        return '📍';
    };

    const getCategoryColor = (categories) => {
        if (categories.some(cat => cat.includes('restaurant') || cat.includes('catering'))) return 'from-orange-600 to-red-600';
        if (categories.some(cat => cat.includes('accommodation') || cat.includes('hotel'))) return 'from-purple-600 to-pink-600';
        if (categories.some(cat => cat.includes('cafe'))) return 'from-amber-600 to-orange-600';
        return 'from-blue-600 to-cyan-600';
    };

    const formatOpeningHours = (hours) => {
        if (!hours) return null;
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        const today = new Date().getDay();
        const todayIndex = today === 0 ? 6 : today - 1;

        if (typeof hours === 'string') {
            return hours;
        }

        if (hours[days[todayIndex]]) {
            return `Today: ${hours[days[todayIndex]]}`;
        }

        return null;
    };

    return (
        <>
            {shareMessage && (
                <div className="fixed top-24 right-4 glass-card px-6 py-3 rounded-xl text-white font-medium z-50 animate-scale-in">
                    {shareMessage}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 relative">
                {places.map((place, index) => {
                    const categories = place.properties?.categories || [];
                    const contact = place.properties?.contact;
                    const openingHours = place.properties?.opening_hours;
                    const coords = place.geometry?.coordinates;
                    const placeId = place.properties?.place_id;
                    const isFavorite = favorites.includes(placeId);

                    return (
                        <div
                            key={index}
                            onMouseEnter={() => setHoveredPlace(place)}
                            onMouseLeave={() => setHoveredPlace(null)}
                            className="group glass-card rounded-2xl overflow-hidden transform hover:-translate-y-2 animate-slide-up neon-border relative"
                            style={{ animationDelay: `${index * 50}ms` }}
                        >
                            {/* Favorite and Share Buttons */}
                            <div className="absolute top-3 left-3 z-20 flex gap-2">
                                <button
                                    onClick={() => onToggleFavorite(place)}
                                    className={`glass-light p-2 rounded-full backdrop-blur-md transition-all ${isFavorite ? 'text-red-500 scale-110' : 'text-gray-400 hover:text-red-400'
                                        }`}
                                >
                                    <svg className="w-6 h-6" fill={isFavorite ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                                    </svg>
                                </button>

                                <button
                                    onClick={() => sharePlace(place)}
                                    className="glass-light p-2 rounded-full backdrop-blur-md text-gray-400 hover:text-blue-400 transition-all"
                                    title="Copy to clipboard"
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                                    </svg>
                                </button>
                            </div>

                            {/* Hover Map Preview */}
                            {hoveredPlace === place && coords && (
                                <div className="absolute -top-2 -right-2 w-64 h-48 z-50 glass rounded-2xl overflow-hidden shadow-2xl glow-blue animate-scale-in border-2 border-blue-500/50">
                                    <Map
                                        location={{ loaded: true, coordinates: { lng: coords[0], lat: coords[1] } }}
                                        places={[place]}
                                    />
                                    <div className="absolute bottom-2 left-2 right-2 glass-light px-3 py-1.5 rounded-lg text-xs text-white font-medium">
                                        📍 Location Preview
                                    </div>
                                </div>
                            )}

                            <div className="relative h-48 overflow-hidden">
                                <img
                                    src={getPlaceImage(place)}
                                    alt={place.properties?.name || "Place"}
                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                                    onError={(e) => {
                                        e.target.src = 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400&h=300&fit=crop';
                                    }}
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-gray-900/80 to-transparent"></div>
                                <div className="absolute top-3 right-3 glass-light px-3 py-1.5 rounded-full text-2xl backdrop-blur-md">
                                    {getCategoryIcon(categories)}
                                </div>
                                <div className={`absolute bottom-3 left-3 bg-gradient-to-r ${getCategoryColor(categories)} px-3 py-1 rounded-full text-xs font-bold text-white shadow-lg`}>
                                    {categories[0]?.split('.').pop().replace(/_/g, ' ').toUpperCase() || 'PLACE'}
                                </div>
                            </div>

                            <div className="p-5">
                                <h3 className="font-bold text-xl text-white mb-2 line-clamp-1">
                                    {place.properties?.name || "Unknown Place"}
                                </h3>

                                <p className="text-gray-400 text-sm mb-3 line-clamp-2">
                                    {place.properties?.address_line2 || place.properties?.formatted || 'Address not available'}
                                </p>

                                {/* Contact and Hours Info */}
                                <div className="space-y-2 mb-4 text-sm">
                                    {contact?.phone && (
                                        <div className="flex items-center gap-2 text-gray-300">
                                            <svg className="w-4 h-4 text-blue-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                            </svg>
                                            <a href={`tel:${contact.phone}`} className="hover:text-blue-400 transition">
                                                {contact.phone}
                                            </a>
                                        </div>
                                    )}

                                    {contact?.website && (
                                        <div className="flex items-center gap-2 text-gray-300">
                                            <svg className="w-4 h-4 text-blue-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                                            </svg>
                                            <a href={contact.website} target="_blank" rel="noopener noreferrer" className="hover:text-blue-400 transition truncate">
                                                Visit Website
                                            </a>
                                        </div>
                                    )}

                                    {openingHours && formatOpeningHours(openingHours) && (
                                        <div className="flex items-center gap-2 text-gray-300">
                                            <svg className="w-4 h-4 text-green-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            <span className="text-green-400 font-medium">
                                                {formatOpeningHours(openingHours)}
                                            </span>
                                        </div>
                                    )}

                                    {!contact?.phone && !contact?.website && !openingHours && (
                                        <div className="text-xs text-gray-500 italic">
                                            Contact info not available
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-0 pt-3 border-t border-gray-700/50">
                                    <button
                                        onClick={() => {
                                            const url = `https://www.google.com/maps/dir/?api=1&destination=${coords[1]},${coords[0]}`;
                                            window.open(url, '_blank');
                                        }}
                                        className="glass-light px-4 py-2.5 sm:py-2 rounded-xl text-sm text-gray-300 hover:text-blue-400 active:scale-95 transition flex items-center justify-center gap-2"
                                        title="Get Directions"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                                        </svg>
                                        <span>Directions</span>
                                    </button>

                                    <Link
                                        href={`/booking?placeId=${placeId}&name=${encodeURIComponent(place.properties?.name || 'Place')}`}
                                        className={`group/btn bg-gradient-to-r ${getCategoryColor(categories)} text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:shadow-2xl active:scale-95 transition-all flex items-center justify-center gap-2 btn-glow`}
                                    >
                                        <span>Book Now</span>
                                        <svg className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                        </svg>
                                    </Link>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </>
    );
};

export default VenueList;
