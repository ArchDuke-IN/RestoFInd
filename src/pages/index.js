import Head from 'next/head';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import useGeoLocation from '../hooks/useGeoLocation';
import VenueList from '../components/VenueList';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Link from 'next/link';
import { useRouter } from 'next/router';

const Map = dynamic(() => import('../components/Map'), { ssr: false });

export default function Home() {
  const location = useGeoLocation();
  const [places, setPlaces] = useState([]);
  const [filter, setFilter] = useState('restaurants'); // Default to restaurants
  const [searchLocation, setSearchLocation] = useState('');
  const [searchCoords, setSearchCoords] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sortBy, setSortBy] = useState('distance'); // distance, name, rating
  const [showFilters, setShowFilters] = useState(false);
  const [priceFilter, setPriceFilter] = useState('all');
  const [distanceFilter, setDistanceFilter] = useState(10);
  const [theme, setTheme] = useState('dark');
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);
  const { user, logOut } = useAuth();
  const router = useRouter();

  // Load theme from localStorage
  useEffect(() => {
    const savedTheme = localStorage.getItem('restoFindTheme') || 'dark';
    setTheme(savedTheme);
    document.documentElement.classList.toggle('light-theme', savedTheme === 'light');
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('restoFindTheme', newTheme);
    document.documentElement.classList.toggle('light-theme', newTheme === 'light');
  };

  // Load favorites from localStorage
  useEffect(() => {
    const savedFavorites = localStorage.getItem('restoFindFavorites');
    if (savedFavorites) {
      setFavorites(JSON.parse(savedFavorites));
    }
  }, []);

  // Save favorites to localStorage
  const toggleFavorite = (place) => {
    const placeId = place.properties?.place_id;
    const newFavorites = favorites.includes(placeId)
      ? favorites.filter(id => id !== placeId)
      : [...favorites, placeId];

    setFavorites(newFavorites);
    localStorage.setItem('restoFindFavorites', JSON.stringify(newFavorites));
  };

  useEffect(() => {
    const coords = searchCoords || location.coordinates;
    if ((location.loaded && !location.error) || searchCoords) {
      const fetchPlaces = async () => {
        setLoading(true);
        try {
          const apiKey = process.env.NEXT_PUBLIC_GEOAPIFY_API_KEY || 'YOUR_GEOAPIFY_KEY';

          // Determine categories based on filter - NO "all" option
          let categories = 'catering.restaurant,catering.cafe,catering.fast_food,catering.pub'; // Default to restaurants
          if (filter === 'hotels') {
            categories = 'accommodation.hotel,accommodation.motel,accommodation.hostel,accommodation.guest_house,accommodation.apartment,accommodation.chalet';
          }

          // Default 10km radius, expand to 15km for custom searches
          const radius = searchCoords ? 15000 : (distanceFilter * 1000);
          const response = await axios.get(`https://api.geoapify.com/v2/places?categories=${categories}&filter=circle:${coords.lng},${coords.lat},${radius}&limit=100&apiKey=${apiKey}`);

          // Fetch additional details including photos for each place
          const placesWithPhotos = await Promise.all(
            response.data.features.map(async (place) => {
              try {
                // Try to get place details with photos using place_id
                const placeId = place.properties.place_id;
                const detailsResponse = await axios.get(`https://api.geoapify.com/v2/place-details?id=${placeId}&apiKey=${apiKey}`);

                // Merge the photo data if available
                if (detailsResponse.data?.features?.[0]?.properties) {
                  place.properties = {
                    ...place.properties,
                    ...detailsResponse.data.features[0].properties
                  };
                }
              } catch (error) {
                console.log("Could not fetch details for place:", place.properties.name);
              }
              return place;
            })
          );

          // Sort places
          let sortedPlaces = placesWithPhotos;
          if (sortBy === 'name') {
            sortedPlaces = placesWithPhotos.sort((a, b) =>
              (a.properties?.name || '').localeCompare(b.properties?.name || '')
            );
          } else if (sortBy === 'distance' && coords) {
            sortedPlaces = placesWithPhotos.sort((a, b) => {
              const distA = Math.sqrt(
                Math.pow(a.geometry.coordinates[0] - coords.lng, 2) +
                Math.pow(a.geometry.coordinates[1] - coords.lat, 2)
              );
              const distB = Math.sqrt(
                Math.pow(b.geometry.coordinates[0] - coords.lng, 2) +
                Math.pow(b.geometry.coordinates[1] - coords.lat, 2)
              );
              return distA - distB;
            });
          }

          setPlaces(sortedPlaces);
        } catch (error) {
          console.error("Error fetching places:", error);
        } finally {
          setLoading(false);
        }
      };
      fetchPlaces();
    }
  }, [location, filter, searchCoords, sortBy, distanceFilter]);

  const handleLocationSearch = async (e) => {
    e.preventDefault();
    if (!searchLocation.trim()) return;

    try {
      const apiKey = process.env.NEXT_PUBLIC_GEOAPIFY_API_KEY;
      const response = await axios.get(`https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(searchLocation)}&apiKey=${apiKey}`);

      if (response.data.features && response.data.features.length > 0) {
        const coords = response.data.features[0].geometry.coordinates;
        setSearchCoords({ lng: coords[0], lat: coords[1] });
      }
    } catch (error) {
      console.error("Error geocoding location:", error);
    }
  };

  return (
    <div className="h-screen flex flex-col animated-bg">
      <Head>
        <title>RestoFind - Discover Amazing Places</title>
        <meta name="description" content="Find and book restaurants and hotels" />
      </Head>

      {/* Dark Glassmorphism Header */}
      <header className="glass sticky top-0 z-10 border-b border-gray-700/50">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
          <div className="flex justify-between items-center h-14 sm:h-16">
            <div className="flex items-center gap-2 sm:gap-3">
              <img
                src="/logo.png"
                alt="RestoFind Logo"
                className="h-12 sm:h-14 w-auto"
              />
              <h1 className="text-xl sm:text-2xl font-bold gradient-text hidden xs:block">RestoFind</h1>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              {/* Theme Switcher */}
              <button
                onClick={toggleTheme}
                className="glass-light p-1.5 sm:p-2 rounded-lg sm:rounded-xl hover:bg-gray-700/50 transition text-lg sm:text-xl"
                title="Toggle theme"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? '🌞' : '🌙'}
              </button>

              {user ? (
                <>
                  <div className="hidden sm:flex items-center gap-3 glass-light px-3 py-1.5 rounded-full">
                    <img
                      src={user.photoURL || '/logo.png'}
                      alt={user.displayName || 'User'}
                      className="w-8 h-8 rounded-full border-2 border-blue-500/50"
                    />
                    <div className="text-left">
                      <p className="text-sm font-medium text-white leading-tight">{user.displayName}</p>
                      <p className="text-xs text-gray-400 leading-tight">{user.email}</p>
                    </div>
                  </div>
                  <img
                    src={user.photoURL || '/logo.png'}
                    alt={user.displayName || 'User'}
                    className="w-8 h-8 rounded-full border-2 border-blue-500/50 sm:hidden"
                  />
                  <Link href="/dashboard" className="text-blue-400 hover:text-blue-300 font-medium transition text-sm sm:text-base hidden md:inline">
                    Dashboard
                  </Link>
                  <Link href="/dashboard" className="text-blue-400 hover:text-blue-300 font-medium transition text-sm md:hidden" aria-label="Dashboard">
                    📊
                  </Link>
                  <button onClick={logOut} className="text-gray-400 hover:text-gray-300 font-medium transition text-sm sm:text-base">
                    <span className="hidden sm:inline">Logout</span>
                    <span className="sm:hidden">🚪</span>
                  </button>
                </>
              ) : (
                <Link href="/login" className="px-3 py-1.5 sm:px-4 sm:py-2 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-full text-xs sm:text-sm font-semibold hover:from-pink-600 hover:to-purple-700 transition glow-purple btn-glow">
                  Sign In
                </Link>
              )}
            </div>
          </div>

          {/* Glassmorphism Segmented Control */}
          <div className="pb-3 sm:pb-4">
            <div className="inline-flex glass-light rounded-lg sm:rounded-xl p-0.5 sm:p-1 w-full sm:w-auto">
              <button
                onClick={() => setFilter('restaurants')}
                className={`flex-1 sm:flex-none px-4 sm:px-6 py-1.5 sm:py-2 rounded-md sm:rounded-lg text-xs sm:text-sm font-semibold transition-all ${filter === 'restaurants'
                  ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-lg glow-purple'
                  : 'text-gray-300 hover:text-white'
                  }`}
              >
                🍽️ <span className="hidden xs:inline">Restaurants</span>
              </button>
              <button
                onClick={() => setFilter('hotels')}
                className={`flex-1 sm:flex-none px-4 sm:px-6 py-1.5 sm:py-2 rounded-md sm:rounded-lg text-xs sm:text-sm font-semibold transition-all ${filter === 'hotels'
                  ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg glow-purple'
                  : 'text-gray-300 hover:text-white'
                  }`}
              >
                🏨 <span className="hidden xs:inline">Hotels</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-grow overflow-hidden">
        {/* Full Width Content Area */}
        <div className="w-full h-full overflow-y-auto">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6">
            {/* Search Bar with Better Spacing */}
            <form onSubmit={handleLocationSearch} className="mb-6 sm:mb-8 animate-scale-in">
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                <div className="flex-grow relative">
                  <input
                    type="text"
                    value={searchLocation}
                    onChange={(e) => setSearchLocation(e.target.value)}
                    placeholder="Search any location..."
                    className="w-full px-4 sm:px-5 py-3 sm:py-4 pl-10 sm:pl-12 glass-light rounded-xl sm:rounded-2xl border-0 text-gray-200 placeholder-gray-500 focus:ring-2 focus:ring-blue-500/50 focus:outline-none transition text-sm"
                  />
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 absolute left-3 sm:left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                {searchCoords && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchCoords(null);
                      setSearchLocation('');
                    }}
                    className="px-4 sm:px-6 py-3 sm:py-4 glass-light text-gray-300 rounded-xl sm:rounded-2xl text-sm font-medium hover:bg-gray-700/50 transition"
                  >
                    Reset
                  </button>
                )}
              </div>
            </form>

            {/* Results Header with Filters and Sort */}
            <div className="mb-6 sm:mb-8 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0 mb-3 sm:mb-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2 sm:gap-3">
                  {filter === 'restaurants' ? (
                    <>
                      <span className="text-3xl sm:text-4xl">🍽️</span>
                      <span>Nearby Restaurants</span>
                    </>
                  ) : (
                    <>
                      <span className="text-3xl sm:text-4xl">🏨</span>
                      <span>Nearby Hotels</span>
                    </>
                  )}
                </h2>

                {/* Sort and Filter Buttons */}
                <div className="flex items-center gap-2">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="glass-light px-3 sm:px-4 py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm text-gray-300 border-0 focus:ring-2 focus:ring-blue-500/50 cursor-pointer flex-1 sm:flex-none"
                  >
                    <option value="distance">Sort: Distance</option>
                    <option value="name">Sort: Name</option>
                  </select>

                  <button
                    onClick={() => setShowFilters(!showFilters)}
                    className={`glass-light px-3 sm:px-4 py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-medium transition ${showFilters ? 'text-blue-400' : 'text-gray-300'
                      }`}
                  >
                    🎛️ <span className="hidden xs:inline">Filters</span>
                  </button>
                </div>
              </div>

              {/* Advanced Filters Panel */}
              {showFilters && (
                <div className="glass-card p-4 rounded-2xl mb-4 animate-scale-in">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Distance (km)</label>
                      <input
                        type="range"
                        min="1"
                        max="50"
                        value={distanceFilter}
                        onChange={(e) => setDistanceFilter(parseInt(e.target.value))}
                        className="w-full"
                      />
                      <div className="text-blue-400 text-sm mt-1">{distanceFilter} km</div>
                    </div>

                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Favorites Filter</label>
                      <button
                        onClick={() => setShowOnlyFavorites(!showOnlyFavorites)}
                        className={`glass-light px-4 py-2 rounded-xl text-sm transition ${showOnlyFavorites ? 'text-yellow-400 font-bold' : 'text-gray-300 hover:text-blue-400'
                          }`}
                      >
                        {showOnlyFavorites ? '⭐ Showing Favorites Only' : `⭐ Show ${favorites.length} Favorites`}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                <div className="glass-light px-3 sm:px-4 py-1.5 sm:py-2 rounded-full">
                  <span className="text-blue-400 font-bold">
                    {loading ? '...' : showOnlyFavorites ? places.filter(p => favorites.includes(p.properties?.place_id)).length : places.length}
                  </span>
                  <span className="text-gray-400 ml-1">{showOnlyFavorites ? 'favorites' : 'found'}</span>
                </div>
                <div className="glass-light px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-gray-400">
                  {searchCoords ? '📍 Custom' : `📍 ${distanceFilter}km`}
                </div>
                {favorites.length > 0 && (
                  <div className="glass-light px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-yellow-400">
                    ⭐ {favorites.length}
                  </div>
                )}
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="glass-card rounded-2xl overflow-hidden animate-pulse">
                    <div className="h-48 bg-gray-700/50"></div>
                    <div className="p-5 space-y-3">
                      <div className="h-6 bg-gray-700/50 rounded w-3/4"></div>
                      <div className="h-4 bg-gray-700/50 rounded w-full"></div>
                      <div className="h-4 bg-gray-700/50 rounded w-2/3"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <VenueList
                places={showOnlyFavorites ? places.filter(p => favorites.includes(p.properties?.place_id)) : places}
                location={searchCoords || location.coordinates}
                favorites={favorites}
                onToggleFavorite={toggleFavorite}
              />
            )}
          </div>
        </div>
      </main>

      {/* Floating Chat Widget */}
      <button
        onClick={() => alert('Chat feature coming soon! For now, please contact us at support@restofind.com')}
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-full shadow-2xl hover:scale-110 active:scale-95 transition-transform z-50 flex items-center justify-center pulse-glow"
        title="Chat with us"
        aria-label="Chat with us"
      >
        <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      </button>
    </div>
  );
}
