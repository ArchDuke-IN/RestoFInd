import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/router';

export default function Dashboard() {
    const { user, loading } = useAuth();
    const [bookings, setBookings] = useState([]);
    const [error, setError] = useState(null);
    const router = useRouter();

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        } else if (user) {
            const fetchBookings = async () => {
                try {
                    const response = await axios.get(`/api/bookings?userId=${user.uid}`);
                    setBookings(response.data);
                    setError(null);
                } catch (error) {
                    console.error("Error fetching bookings:", error);
                    setError("Unable to connect to database. Your bookings will appear here once the database connection is configured.");
                }
            };
            fetchBookings();
        }
    }, [user, loading, router]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center animated-bg">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600"></div>
            </div>
        );
    }

    if (!user) {
        return null;
    }

    return (
        <div className="min-h-screen animated-bg">
            <header className="glass sticky top-0 z-10 border-b border-gray-700/50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <div className="flex items-center gap-3">
                            <img src="/logo.png" alt="RestoFind Logo" className="h-12 w-auto" />
                            <h1 className="text-2xl font-bold gradient-text">Dashboard</h1>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-3">
                                <img
                                    src={user.photoURL || '/logo.png'}
                                    alt={user.displayName || 'User'}
                                    className="w-10 h-10 rounded-full border-2 border-pink-500/50"
                                />
                                <div className="hidden sm:block">
                                    <p className="text-sm font-medium text-white">{user.displayName}</p>
                                    <p className="text-xs text-gray-400">{user.email}</p>
                                </div>
                            </div>
                            <Link href="/" className="text-pink-400 hover:text-pink-300 font-medium transition text-sm">
                                ← Home
                            </Link>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="glass-card rounded-2xl shadow-xl overflow-hidden">
                    <div className="p-6 border-b border-gray-700/50">
                        <h2 className="text-xl font-semibold text-white">Your Bookings</h2>
                    </div>

                    {error ? (
                        <div className="p-12 text-center">
                            <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">⚠️</div>
                            <h3 className="text-lg font-medium text-white mb-2">Database Connection Issue</h3>
                            <p className="text-gray-400 mb-6 max-w-md mx-auto">{error}</p>
                            <div className="glass-light border border-pink-500/50 rounded-lg p-4 max-w-md mx-auto text-left">
                                <p className="text-sm text-pink-300 mb-2"><strong>To fix this:</strong></p>
                                <ol className="text-sm text-gray-300 space-y-1 list-decimal list-inside">
                                    <li>Verify your MongoDB Atlas cluster is running</li>
                                    <li>Check the MONGODB_URI in .env.local</li>
                                    <li>Ensure your IP is whitelisted in MongoDB Atlas</li>
                                    <li>Restart the server after fixing</li>
                                </ol>
                            </div>
                        </div>
                    ) : bookings.length === 0 ? (
                        <div className="p-12 text-center">
                            <div className="w-16 h-16 bg-gray-700/50 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">📅</div>
                            <h3 className="text-lg font-medium text-white mb-2">No bookings yet</h3>
                            <p className="text-gray-400 mb-6">Explore nearby places and make your first reservation.</p>
                            <Link href="/" className="inline-block bg-gradient-to-r from-pink-500 to-purple-600 text-white px-6 py-2 rounded-lg hover:from-pink-600 hover:to-purple-700 transition btn-glow">
                                Find Places
                            </Link>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
                            {bookings.map((booking) => (
                                <div key={booking._id} className="glass-light border border-gray-700/50 rounded-xl p-5 hover:shadow-md transition-shadow relative overflow-hidden">
                                    <div className="absolute top-0 right-0 bg-green-500/20 text-green-400 text-xs font-bold px-3 py-1 rounded-bl-xl border-l border-b border-green-500/50">
                                        CONFIRMED
                                    </div>
                                    <h3 className="font-bold text-lg text-white mb-2 pr-8">{booking.placeName}</h3>

                                    <div className="space-y-2 text-sm text-gray-300">
                                        <div className="flex items-center gap-2">
                                            <span>📅</span>
                                            <span>{new Date(booking.date).toLocaleDateString()}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span>⏰</span>
                                            <span>{new Date(booking.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span>👥</span>
                                            <span>{booking.guests} guests</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
