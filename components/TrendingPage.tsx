import React from 'react';
import { HistoryItem } from '../types';
import { FireIcon } from './icons/TrendingIcons';
import { TrendingTopic } from '../App';

interface TrendingPageProps {
    topics: TrendingTopic[];
    onSelectItem: (id: string) => void;
    onBack: () => void;
}

const TrendingPage: React.FC<TrendingPageProps> = ({ topics, onSelectItem, onBack }) => {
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
                 <div className="inline-block p-3 bg-brand-surface border border-brand-border rounded-full mb-4 shadow-lg">
                    <FireIcon className="w-10 h-10 text-brand-error" />
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold text-brand-text-primary">Trending Misinformation</h1>
                <p className="text-lg text-brand-text-secondary mt-2">Top 10 reports based on community relevance ratings and discussion.</p>
            </header>

            <div className="bg-brand-surface border border-brand-border rounded-lg shadow-lg">
                {topics.length === 0 ? (
                    <div className="p-8 text-center text-brand-text-secondary">
                        <p>No trending topics available right now.</p>
                        <p className="text-sm">Rate reports to help identify trends!</p>
                    </div>
                ) : (
                    <ul className="divide-y divide-brand-border">
                        {topics.map(({ report }, index) => {
                             const trustScore = report.analysisResults.source?.trust_score;
                             const scoreColor = trustScore === undefined ? 'text-brand-text-secondary' : trustScore < 40 ? 'text-brand-error' : trustScore < 80 ? 'text-brand-warning' : 'text-brand-success';

                            return (
                                <li key={report.id}>
                                    <button
                                        onClick={() => onSelectItem(report.id)}
                                        className="w-full text-left p-4 hover:bg-brand-accent/5 transition-colors flex items-center gap-4"
                                    >
                                        <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center bg-brand-bg border border-brand-border rounded-full">
                                            <span className="text-xl font-bold text-brand-text-secondary">{index + 1}</span>
                                        </div>
                                        <div className="flex-1 overflow-hidden">
                                            <p className="font-semibold text-brand-text-primary truncate">{report.url}</p>
                                            <p className={`text-sm font-mono mt-1 ${scoreColor}`}>
                                                Trust Score: {trustScore ?? 'N/A'}/100
                                            </p>
                                        </div>
                                        <div className="ml-auto text-brand-text-secondary">
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                                            </svg>
                                        </div>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </div>
    );
};

export default TrendingPage;
