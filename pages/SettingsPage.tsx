import React, { useState } from 'react';
import ThemeToggle from '../components/ThemeToggle';
import { UserIcon, EnvelopeIcon } from '../components/icons/AuthIcons';
import { TrashIcon } from '../components/icons/HistoryIcons';

interface SettingsPageProps {
    currentUser: string;
    onLogout: () => void;
    onClearHistory: () => void;
    onUpdatePassword: (newPassword: string) => Promise<void>;
    onDeleteAccount: () => Promise<void>;
    onBack: () => void;
}

// Icons needed for this page
const KeyIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
    </svg>
);
const CheckCircleIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);
const ExclamationTriangleIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
);

const SettingsPage: React.FC<SettingsPageProps> = ({ currentUser, onLogout, onClearHistory, onUpdatePassword, onDeleteAccount, onBack }) => {
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error', message: string } | null>(null);
    const [isUpdating, setIsUpdating] = useState(false);

    const users = JSON.parse(localStorage.getItem('users') || '{}');
    const userEmail = users[currentUser]?.email || 'No email on file';

    const handlePasswordUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        setFeedback(null);
        if (newPassword.length < 8) {
            setFeedback({ type: 'error', message: 'Password must be at least 8 characters long.' });
            return;
        }
        if (newPassword !== confirmPassword) {
            setFeedback({ type: 'error', message: 'Passwords do not match.' });
            return;
        }

        setIsUpdating(true);
        try {
            await onUpdatePassword(newPassword);
            setFeedback({ type: 'success', message: 'Password updated successfully!' });
            setNewPassword('');
            setConfirmPassword('');
        } catch (error: any) {
            setFeedback({ type: 'error', message: error.message || 'Failed to update password.' });
        } finally {
            setIsUpdating(false);
            setTimeout(() => setFeedback(null), 5000);
        }
    };
    
    const handleDelete = () => {
        if (window.confirm("Are you absolutely sure you want to delete your account? This will permanently erase your account and all associated analysis history. This action cannot be undone.")) {
            onDeleteAccount()
                .then(() => {
                    setFeedback({ type: 'success', message: 'Account deleted. Logging out...' });
                    setTimeout(() => {
                        onLogout();
                    }, 2000);
                })
                .catch(err => {
                    setFeedback({ type: 'error', message: err.message || 'Failed to delete account.' });
                });
        }
    };

    const handleClear = () => {
        if (window.confirm("Are you sure you want to clear all analysis history? This action cannot be undone.")) {
            onClearHistory();
            setFeedback({ type: 'success', message: 'Analysis history has been cleared.' });
            setTimeout(() => setFeedback(null), 3000);
        }
    }
    
    return (
        <div className="w-full max-w-4xl mx-auto my-8 animate-fade-in">
            <div className="mb-8">
                <button onClick={onBack} className="flex items-center gap-2 text-brand-text-secondary hover:text-brand-accent transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                    </svg>
                    Back to Analysis
                </button>
            </div>

            <header className="text-center mb-8">
                <h1 className="text-3xl sm:text-4xl font-bold text-brand-text-primary">Profile & Settings</h1>
                <p className="text-lg text-brand-text-secondary mt-2">Manage your account and application preferences.</p>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Profile Management Card */}
                <div className="bg-brand-surface border border-brand-border p-6 rounded-lg shadow-lg">
                    <h2 className="text-xl font-bold text-brand-text-primary mb-6">Profile Management</h2>
                    
                    <div className="space-y-4 mb-8">
                        <div className="flex items-center gap-3">
                            <UserIcon className="w-5 h-5 text-brand-text-secondary" />
                            <span className="font-semibold">{currentUser}</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <EnvelopeIcon className="w-5 h-5 text-brand-text-secondary" />
                            <span className="text-brand-text-secondary">{userEmail}</span>
                        </div>
                    </div>
                    
                    <form onSubmit={handlePasswordUpdate} className="space-y-4">
                         <h3 className="text-lg font-semibold text-brand-text-primary border-t border-brand-border pt-6">Change Password</h3>
                         <div className="relative">
                            <KeyIcon className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-brand-text-secondary" />
                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="New Password"
                                className="w-full bg-brand-bg border border-brand-border text-brand-text-primary rounded-md py-2 pl-10 pr-4 focus:ring-2 focus:ring-brand-accent focus:outline-none transition"
                                required
                            />
                        </div>
                         <div className="relative">
                            <KeyIcon className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-brand-text-secondary" />
                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Confirm New Password"
                                className="w-full bg-brand-bg border border-brand-border text-brand-text-primary rounded-md py-2 pl-10 pr-4 focus:ring-2 focus:ring-brand-accent focus:outline-none transition"
                                required
                            />
                        </div>
                        <button type="submit" disabled={isUpdating} className="w-full px-4 py-2 bg-brand-accent text-white dark:text-black font-semibold rounded-md hover:opacity-90 disabled:bg-slate-500 transition">
                            {isUpdating ? 'Updating...' : 'Update Password'}
                        </button>
                    </form>
                </div>

                {/* Application Settings & Danger Zone */}
                 <div className="space-y-8">
                    <div className="bg-brand-surface border border-brand-border p-6 rounded-lg shadow-lg">
                         <h2 className="text-xl font-bold text-brand-text-primary mb-6">Application Settings</h2>
                         <div className="flex items-center justify-between">
                            <span className="font-semibold text-brand-text-secondary">Theme</span>
                            <ThemeToggle />
                         </div>
                    </div>
                    <div className="bg-brand-surface border-2 border-brand-error/50 p-6 rounded-lg shadow-lg">
                        <h2 className="text-xl font-bold text-brand-error mb-4">Danger Zone</h2>
                        <div className="space-y-4">
                           <button onClick={handleClear} className="w-full text-left p-3 rounded-md border border-brand-warning hover:bg-brand-warning/10 flex items-start gap-3">
                                <TrashIcon className="w-6 h-6 text-brand-warning shrink-0" />
                                <div>
                                    <p className="font-bold text-brand-warning">Clear Analysis History</p>
                                    <p className="text-sm text-brand-text-secondary">Permanently delete all of your past analysis reports.</p>
                                </div>
                            </button>
                             <button onClick={handleDelete} className="w-full text-left p-3 rounded-md border border-brand-error hover:bg-brand-error/10 flex items-start gap-3">
                                <ExclamationTriangleIcon className="w-6 h-6 text-brand-error shrink-0" />
                                <div>
                                    <p className="font-bold text-brand-error">Delete Account</p>
                                    <p className="text-sm text-brand-text-secondary">Permanently delete your account and all associated data.</p>
                                </div>
                            </button>
                        </div>
                    </div>
                 </div>
            </div>
            {/* Feedback Toast */}
             {feedback && (
                <div className={`fixed bottom-5 right-5 flex items-center gap-3 p-4 rounded-lg shadow-2xl animate-fade-in ${feedback.type === 'success' ? 'bg-brand-success/90 text-white' : 'bg-brand-error/90 text-white'}`}>
                    {feedback.type === 'success' ? <CheckCircleIcon className="w-6 h-6"/> : <ExclamationTriangleIcon className="w-6 h-6"/>}
                    <p className="font-semibold">{feedback.message}</p>
                </div>
            )}
        </div>
    );
};

export default SettingsPage;