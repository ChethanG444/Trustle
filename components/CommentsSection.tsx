import React, { useState, useRef, useEffect } from 'react';
import { Comment } from '../types';
import { UserIcon, ChatBubbleOvalLeftEllipsisIcon } from './icons/ChatIcons';

interface CommentsSectionProps {
    comments: Comment[];
    currentUser: string;
    onAddComment: (text: string) => Promise<void>;
    isLoading: boolean;
}

const CommentsSection: React.FC<CommentsSectionProps> = ({ comments, currentUser, onAddComment, isLoading }) => {
    const [newComment, setNewComment] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
        }
    }, [newComment]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim() || isSubmitting) return;

        setIsSubmitting(true);
        try {
            await onAddComment(newComment.trim());
            setNewComment('');
        } catch (error) {
            console.error("Failed to add comment:", error);
            // Optionally, show an error message to the user
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="w-full max-w-4xl mx-auto my-8 bg-brand-surface border border-brand-border rounded-lg shadow-2xl flex flex-col animate-fade-in">
            <div className="p-4 border-b border-brand-border flex items-center gap-3">
                <ChatBubbleOvalLeftEllipsisIcon className="w-6 h-6 text-brand-accent" />
                <h3 className="text-xl font-bold text-brand-text-primary">Human Insights & Discussion</h3>
            </div>

            <div className="flex-1 p-4 overflow-y-auto max-h-[60vh] space-y-6">
                {isLoading ? (
                    <div className="text-center text-brand-text-secondary py-8">
                        <p>Loading comments...</p>
                    </div>
                ) : comments.length === 0 ? (
                    <div className="text-center text-brand-text-secondary py-8">
                        <p>No comments yet.</p>
                        <p className="text-sm">Be the first to share your insights.</p>
                    </div>
                ) : (
                    comments.map(comment => (
                        <div key={comment.id} className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-full bg-brand-border flex items-center justify-center shrink-0">
                                <UserIcon className="w-5 h-5 text-brand-text-secondary" />
                            </div>
                            <div className="flex-1">
                                <div className="flex items-baseline gap-2">
                                    <p className="font-semibold text-sm text-brand-text-primary">{comment.author}</p>
                                    <p className="text-xs text-brand-text-secondary">{new Date(comment.timestamp).toLocaleString()}</p>
                                </div>
                                <p className="text-sm text-brand-text-secondary mt-1 whitespace-pre-wrap">{comment.text}</p>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <div className="p-4 border-t border-brand-border bg-brand-surface/50">
                <form onSubmit={handleSubmit} className="flex items-start gap-3">
                     <div className="w-8 h-8 rounded-full bg-brand-accent flex items-center justify-center shrink-0">
                        <UserIcon className="w-5 h-5 text-white dark:text-black" />
                    </div>
                    <div className="flex-1">
                        <textarea
                            ref={textareaRef}
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            placeholder={`Commenting as ${currentUser}...`}
                            className="w-full bg-brand-bg border border-brand-border rounded-lg p-2 text-sm resize-none focus:ring-2 focus:ring-brand-accent focus:outline-none transition duration-200 max-h-40"
                            rows={1}
                            disabled={isSubmitting || isLoading}
                        />
                         <button
                            type="submit"
                            disabled={isSubmitting || isLoading || !newComment.trim()}
                            className="mt-2 px-4 py-1.5 bg-brand-accent text-white dark:text-black font-semibold text-sm rounded-md hover:opacity-90 disabled:bg-slate-500 disabled:cursor-not-allowed transition duration-200"
                        >
                            {isSubmitting ? 'Submitting...' : 'Submit Insight'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CommentsSection;
