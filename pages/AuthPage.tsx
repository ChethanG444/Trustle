import React, { useState } from 'react';
import { UserIcon, LockIcon, LoginIcon, EnvelopeIcon, GoogleIcon } from '../components/icons/AuthIcons';
import { auth } from '../firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  updateProfile,
  signInAnonymously,
  signInWithPopup,
  GoogleAuthProvider,
  User
} from 'firebase/auth';

interface AuthPageProps {
    onLoginSuccess: (user: User) => void;
    onNavigateToLanding: () => void;
}

const AuthPage: React.FC<AuthPageProps> = ({ onLoginSuccess, onNavigateToLanding }) => {
    const [isLoginView, setIsLoginView] = useState(true);
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleAuthAction = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);
        setIsLoading(true);

        if (!auth) {
            // Firebase not initialized - use localStorage fallback for local development
            console.warn('Firebase not initialized. Using localStorage fallback for authentication.');
            try {
                const users = JSON.parse(localStorage.getItem('users') || '{}');
                const loginEmail = email || `${username}@trustle.local`;
                
                if (isLoginView) {
                    if (users[loginEmail] || users[username] || username === 'demo') {
                        // Create a mock user object
                        const mockUser = { uid: username || loginEmail, displayName: username || 'User' } as User;
                        onLoginSuccess(mockUser);
                    } else {
                        setError("Invalid username or password.");
                    }
                } else {
                    if (users[loginEmail] || users[username]) {
                        setError("Username already exists.");
                    } else {
                        users[loginEmail] = { email: loginEmail, displayName: username || 'User' };
                        localStorage.setItem('users', JSON.stringify(users));
                        setSuccess("Account created successfully! Please log in.");
                        setIsLoginView(true);
                    }
                }
            } catch (error) {
                setError("A local storage error occurred.");
            }
            setIsLoading(false);
            return;
        }

        if (!password) {
            setError("Password is required.");
            setIsLoading(false);
            return;
        }

        if (!isLoginView && !email) {
            setError("Email is required for signup.");
            setIsLoading(false);
            return;
        }

        try {
            if (isLoginView) {
                // Handle Login
                if (!email && !username) {
                    setError("Email or username is required for login.");
                    setIsLoading(false);
                    return;
                }
                
                // For login, use email if provided, otherwise use username as email
                const loginEmail = email || `${username}@trustle.local`;
                
                const userCredential = await signInWithEmailAndPassword(auth, loginEmail, password);
                await onLoginSuccess(userCredential.user);
            } else {
                // Handle Signup
                if (!email) {
                    setError("Email is required for signup.");
                    setIsLoading(false);
                    return;
                }
                
                const normalizedEmail = email.toLowerCase();
                if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
                    setError("Please enter a valid email address.");
                    setIsLoading(false);
                    return;
                }

                if (password.length < 6) {
                    setError("Password must be at least 6 characters long.");
                    setIsLoading(false);
                    return;
                }

                // Create new user account
                const userCredential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
                
                // Update profile with username if provided
                if (username) {
                    await updateProfile(userCredential.user, {
                        displayName: username
                    });
                }
                
                setSuccess("Account created successfully! Redirecting...");
                await onLoginSuccess(userCredential.user);
            }
        } catch (error: any) {
            console.error("Auth Error:", error);
            let errorMessage = "An authentication error occurred.";
            
            if (error.code === 'auth/email-already-in-use') {
                errorMessage = "An account with this email already exists.";
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = "Please enter a valid email address.";
            } else if (error.code === 'auth/weak-password') {
                errorMessage = "Password is too weak. Please use at least 6 characters.";
            } else if (error.code === 'auth/user-not-found') {
                errorMessage = "No account found with this email.";
            } else if (error.code === 'auth/wrong-password') {
                errorMessage = "Incorrect password.";
            } else if (error.code === 'auth/too-many-requests') {
                errorMessage = "Too many failed attempts. Please try again later.";
            }
            
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDemoLogin = async () => {
        setError(null);
        setSuccess(null);
        setIsLoading(true);
        
        if (!auth) {
            // Firebase not initialized - use localStorage fallback
            const mockUser = { uid: 'demo', displayName: 'demo' } as User;
            await onLoginSuccess(mockUser);
            setIsLoading(false);
            return;
        }
        
        try {
            // Sign in anonymously for demo
            const userCredential = await signInAnonymously(auth);
            await updateProfile(userCredential.user, {
                displayName: 'demo'
            });
            await onLoginSuccess(userCredential.user);
            setSuccess("Demo login successful!");
        } catch (error: any) {
            console.error("Demo login error:", error);
            setError("Failed to log in as demo user. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleSignIn = async () => {
        setError(null);
        setSuccess(null);
        setIsLoading(true);

        if (!auth) {
            setError("Authentication service is not available. Please check your connection.");
            setIsLoading(false);
            return;
        }

        try {
            const googleProvider = new GoogleAuthProvider();
            const userCredential = await signInWithPopup(auth, googleProvider);
            await onLoginSuccess(userCredential.user);
            setSuccess('Google login successful!');
        } catch (error: any) {
            console.error('Google OAuth error:', error);
            let errorMessage = 'Failed to sign in with Google.';
            
            if (error.code === 'auth/popup-closed-by-user') {
                errorMessage = 'Sign-in popup was closed. Please try again.';
            } else if (error.code === 'auth/account-exists-with-different-credential') {
                errorMessage = 'An account already exists with this email. Please use email/password login.';
            } else if (error.code === 'auth/popup-blocked') {
                errorMessage = 'Pop-up was blocked by your browser. Please allow pop-ups and try again.';
            }
            
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div className="min-h-screen bg-brand-bg flex flex-col justify-center items-center p-4">
             <div className="w-full max-w-sm">
                <div className="text-center mb-8">
                    <div className="inline-block p-3 bg-brand-accent/10 rounded-full mb-4">
                       <LoginIcon className="w-8 h-8 text-brand-accent" />
                    </div>
                    <h1 className="text-3xl font-bold text-brand-text-primary">
                        {isLoginView ? 'Welcome Back' : 'Create an Account'}
                    </h1>
                    <p className="text-brand-text-secondary mt-2">
                        {isLoginView ? 'Log in to access your Trustle dashboard.' : 'Sign up to start analyzing.'}
                    </p>
                </div>
            
                <form onSubmit={handleAuthAction} className="bg-brand-surface border border-brand-border p-8 rounded-lg shadow-lg space-y-6">
                    {error && <p className="text-sm text-brand-error bg-brand-error/10 p-3 rounded-md">{error}</p>}
                    {success && <p className="text-sm text-brand-success bg-brand-success/10 p-3 rounded-md">{success}</p>}
                    
                    {!isLoginView && (
                         <div className="relative">
                            <UserIcon className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-brand-text-secondary" />
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Username (optional)"
                                className="w-full bg-brand-bg border border-brand-border text-brand-text-primary rounded-md py-3 pl-10 pr-4 focus:ring-2 focus:ring-brand-accent focus:outline-none transition duration-200"
                            />
                        </div>
                    )}
                    
                    <div className="relative">
                        <EnvelopeIcon className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-brand-text-secondary" />
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder={isLoginView ? "Email" : "Email Address"}
                            className="w-full bg-brand-bg border border-brand-border text-brand-text-primary rounded-md py-3 pl-10 pr-4 focus:ring-2 focus:ring-brand-accent focus:outline-none transition duration-200"
                            required={!isLoginView}
                        />
                    </div>
                    
                    {isLoginView && !email && (
                        <div className="relative">
                            <UserIcon className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-brand-text-secondary" />
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Username (optional - use email instead)"
                                className="w-full bg-brand-bg border border-brand-border text-brand-text-primary rounded-md py-3 pl-10 pr-4 focus:ring-2 focus:ring-brand-accent focus:outline-none transition duration-200"
                            />
                        </div>
                    )}
                    
                    <div className="relative">
                        <LockIcon className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-brand-text-secondary" />
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Password"
                            className="w-full bg-brand-bg border border-brand-border text-brand-text-primary rounded-md py-3 pl-10 pr-4 focus:ring-2 focus:ring-brand-accent focus:outline-none transition duration-200"
                            required
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full px-6 py-3 bg-brand-accent text-white dark:text-black font-semibold rounded-md hover:opacity-90 disabled:bg-slate-500 disabled:opacity-50 transition duration-200"
                    >
                        {isLoading ? 'Loading...' : (isLoginView ? 'Log In' : 'Sign Up')}
                    </button>

                    <div className="relative flex items-center">
                        <div className="flex-grow border-t border-brand-border"></div>
                        <span className="flex-shrink mx-4 text-brand-text-secondary text-xs">OR</span>
                        <div className="flex-grow border-t border-brand-border"></div>
                    </div>

                    <div className="space-y-3">
                        <button
                            type="button"
                            onClick={handleGoogleSignIn}
                            disabled={isLoading}
                            className="w-full px-6 py-3 bg-brand-bg border border-brand-border text-brand-text-primary font-semibold rounded-md hover:border-brand-accent disabled:opacity-50 transition duration-200 flex items-center justify-center gap-3"
                        >
                            <GoogleIcon className="w-5 h-5" />
                            Continue with Google
                        </button>

                        <button
                            type="button"
                            onClick={handleDemoLogin}
                            disabled={isLoading}
                            className="w-full px-6 py-3 bg-brand-bg border border-brand-border text-brand-text-primary font-semibold rounded-md hover:border-brand-accent disabled:opacity-50 transition duration-200"
                        >
                            Log In as Demo User
                        </button>
                    </div>
                    
                    <p className="text-center text-sm text-brand-text-secondary pt-4 border-t border-brand-border">
                        {isLoginView ? "Don't have an account?" : "Already have an account?"}{' '}
                        <button
                            type="button"
                            onClick={() => {
                                setIsLoginView(!isLoginView);
                                setError(null);
                                setSuccess(null);
                                setUsername('');
                                setEmail('');
                                setPassword('');
                            }}
                            className="font-semibold text-brand-accent hover:underline focus:outline-none"
                        >
                            {isLoginView ? 'Sign up' : 'Log in'}
                        </button>
                    </p>
                </form>
                <div className="text-center mt-6">
                    <button onClick={onNavigateToLanding} className="text-sm text-brand-text-secondary hover:text-brand-accent transition-colors">
                        &larr; Back to Home
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AuthPage;
