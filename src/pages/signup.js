import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from 'next/router';
import Link from 'next/link';

export default function Signup() {
    const { googleSignIn } = useAuth();
    const router = useRouter();
    const [error, setError] = useState('');

    const handleGoogleSignIn = async () => {
        try {
            await googleSignIn();
            router.push('/dashboard');
        } catch (error) {
            setError('Failed to create account');
            console.error(error);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4 animated-bg">
            <div className="glass-card rounded-3xl p-8 sm:p-12 w-full max-w-md shadow-2xl animate-scale-in">
                <div className="flex justify-center mb-6">
                    <img src="/logo.png" alt="RestoFind Logo" className="h-20 w-auto" />
                </div>
                <h1 className="text-4xl font-bold text-center mb-2 gradient-text">RestoFind</h1>
                <p className="text-gray-400 text-center mb-8">Create your account</p>

                {error && (
                    <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-xl mb-6 text-sm text-center">
                        {error}
                    </div>
                )}

                <button
                    onClick={handleGoogleSignIn}
                    className="w-full flex items-center justify-center gap-3 glass-light text-white p-4 rounded-xl hover:bg-pink-500/10 transition-all duration-200 font-medium border border-pink-500/50"
                >
                    <img
                        src="https://www.svgrepo.com/show/475656/google-color.svg"
                        alt="Google"
                        width={24}
                        height={24}
                        className="w-6 h-6"
                    />
                    <span>Sign up with Google</span>
                </button>

                <div className="mt-8 text-center">
                    <p className="text-gray-400">
                        Already have an account?{' '}
                        <Link href="/login" className="text-pink-400 font-semibold hover:text-pink-300 transition">
                            Log in
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
