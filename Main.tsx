import React, { useState, useEffect, useCallback } from 'react';
import App from './App';
import AuthPage from './pages/AuthPage';
import LandingPage from './pages/LandingPage';
import { ThemeProvider } from './contexts/ThemeContext';
import { auth } from './firebase';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';

type Page = 'landing' | 'auth';

const Main: React.FC = () => {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [currentPage, setCurrentPage] = useState<Page>('landing');
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!auth) {
            // Firebase not initialized - use localStorage fallback
            try {
                const loggedInUser = localStorage.getItem('currentUser');
                if (loggedInUser) {
                    // Create a mock user object for compatibility
                    setCurrentUser({ uid: loggedInUser, displayName: loggedInUser } as User);
                }
            } catch (error) {
                console.error("Failed to access localStorage:", error);
            }
            setIsLoading(false);
            return;
        }
        
        // Listen for authentication state changes
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            setCurrentUser(user);
            setIsLoading(false);
        });

        // Cleanup subscription on unmount
        return () => unsubscribe();
    }, []);

    const handleLoginSuccess = useCallback((user: User) => {
        setCurrentUser(user);
        setCurrentPage('landing');
    }, []);

    const handleLogout = useCallback(async () => {
        if (!auth) {
            // Firebase not initialized - use localStorage fallback
            try {
                localStorage.removeItem('currentUser');
                setCurrentUser(null);
                setCurrentPage('landing');
            } catch (error) {
                console.error("Failed to clear user from localStorage:", error);
            }
            return;
        }
        
        try {
            await signOut(auth);
            setCurrentUser(null);
            setCurrentPage('landing');
        } catch (error) {
            console.error("Failed to sign out:", error);
        }
    }, []);

    const navigateToAuth = (initialState: 'login' | 'signup' = 'login') => {
        setCurrentPage('auth');
    };
    
    // Show loading state while checking auth
    if (isLoading) {
        return (
            <ThemeProvider>
                <div className="min-h-screen bg-brand-bg flex items-center justify-center">
                    <div className="text-brand-text-primary">Loading...</div>
                </div>
            </ThemeProvider>
        );
    }
    
    const renderPage = () => {
        if (currentUser) {
            // Use displayName if available, otherwise use email, otherwise use uid
            const userIdentifier = currentUser.displayName || 
                                  currentUser.email?.split('@')[0] || 
                                  currentUser.uid.substring(0, 8);
            return <App currentUser={userIdentifier} onLogout={handleLogout} />;
        }

        if (currentPage === 'auth') {
            return <AuthPage onLoginSuccess={handleLoginSuccess} onNavigateToLanding={() => setCurrentPage('landing')} />;
        }
        
        return <LandingPage onNavigateToAuth={navigateToAuth} />;
    };

    return (
        <ThemeProvider>
            {renderPage()}
        </ThemeProvider>
    );
};

export default Main;
