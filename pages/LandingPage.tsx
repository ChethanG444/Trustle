import React from 'react';
import { ShieldCheckIcon } from '../components/icons/AgentIcons';

interface LandingPageProps {
    onNavigateToAuth: (initialState: 'login' | 'signup') => void;
}

const BinaryRainBackground: React.FC = () => {
    const canvasRef = React.useRef<HTMLCanvasElement>(null);

    React.useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;

        // Setting a smaller font size for a denser, more textured look like the image
        const fontSize = 14;
        let columns = Math.floor(window.innerWidth / fontSize);
        let drops: number[] = [];
        for (let i = 0; i < columns; i++) {
            drops[i] = 1;
        }
        
        const characters = '01';

        const draw = () => {
            const rootStyles = getComputedStyle(document.documentElement);
            const bgColor = rootStyles.getPropertyValue('--brand-bg').trim();
            const binaryColor = rootStyles.getPropertyValue('--brand-binary').trim();
            
            // Extract HSL values to construct hsla for the trail effect
            const [h, s, l] = bgColor.split(' ').map(val => val.replace('%', ''));
            
            // A semi-transparent fill creates the fading trail effect. Lower alpha = longer trails.
            ctx.fillStyle = `hsla(${h}, ${s}%, ${l}%, 0.1)`; 
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.fillStyle = `hsl(${binaryColor})`;
            ctx.font = `${fontSize}px "Roboto Mono", monospace`;

            // Add the glow effect
            ctx.shadowBlur = 6;
            ctx.shadowColor = `hsl(${binaryColor})`;

            for (let i = 0; i < drops.length; i++) {
                const text = characters.charAt(Math.floor(Math.random() * characters.length));
                ctx.fillText(text, i * fontSize, drops[i] * fontSize);

                if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
                    drops[i] = 0;
                }
                drops[i]++;
            }
            
            // Reset shadow to avoid affecting other potential drawings
            ctx.shadowBlur = 0;
        };

        let lastTime = 0;
        const fps = 20; // Capping FPS for a controlled, classic digital rain speed
        const interval = 1000 / fps;

        const animate = (timestamp: number) => {
            if (timestamp - lastTime > interval) {
                draw();
                lastTime = timestamp;
            }
            animationFrameId = requestAnimationFrame(animate);
        };
        
        const handleResize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            columns = Math.floor(window.innerWidth / fontSize);
            drops = [];
            for (let i = 0; i < columns; i++) {
                drops[i] = 1;
            }
        };

        window.addEventListener('resize', handleResize);
        handleResize(); // Initial setup
        
        animate(0); // Start animation loop

        return () => {
            cancelAnimationFrame(animationFrameId);
            window.removeEventListener('resize', handleResize);
        };
    }, []); // Empty dependency array ensures this runs only once on mount

    return (
        <div className="absolute inset-0 -z-10 overflow-hidden bg-brand-bg" aria-hidden="true">
            <canvas ref={canvasRef} />
        </div>
    );
};


const LandingPage: React.FC<LandingPageProps> = ({ onNavigateToAuth }) => {
    const features = [
        {
            name: "Deep Content Verification",
            description: "Our multi-agent system performs textual, visual, and emotional analysis to uncover hidden biases and manipulation tactics.",
            icon: (
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-8 w-8 text-brand-accent mb-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 7.5v1.5h1.5" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9h1.5" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 10.5h1.5v1.5" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 13.5h1.5" />
                </svg>
            )
        },
        {
            name: "Clear Intelligence Reports",
            description: "Receive synthesized briefs with at-a-glance risk scores, data visualizations, and evidence-based findings for quick comprehension.",
            icon: (
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-8 w-8 text-brand-accent mb-4">
                     <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
                </svg>
            )
        },
        {
            name: "AI-Powered Investigation",
            description: "Go beyond the initial report. Ask follow-up questions and use our AI chat to probe deeper into the data and gain more specific insights.",
            icon: (
                 <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-8 w-8 text-brand-accent mb-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193l-3.72 3.72a1.05 1.05 0 01-1.485 0l-3.72-3.72A2.1 2.1 0 016.75 15.286V10.608c0-.97.616-1.813 1.5-2.097L12 6.75l4.5 1.5-1.5 1.5" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h1.5v1.5h-1.5V6.75zM12 6.75h1.5v1.5h-1.5V6.75zM15.75 6.75h1.5v1.5h-1.5V6.75z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 15.75h7.5" />
                 </svg>
            )
        },
    ];

    return (
        <div className="min-h-screen bg-brand-bg text-brand-text-primary flex flex-col items-center justify-center p-4 isolate">
            <BinaryRainBackground />
            
            <div className="w-full max-w-5xl mx-auto text-center">
                <header className="mb-12">
                     <div className="inline-block p-4 bg-brand-accent/10 rounded-full mb-6 shadow-lg shadow-brand-accent/20">
                        <ShieldCheckIcon className="w-12 h-12 text-brand-accent" />
                    </div>
                    <h1 className="text-7xl md:text-8xl font-bold tracking-tighter text-brand-accent mb-4 title-glow">
                        Trustle
                    </h1>
                    <p className="text-2xl font-semibold text-brand-text-primary tracking-wide">
                        Your Digital Shield Against Misinformation
                    </p>
                    <p className="text-xl text-brand-text-primary/80 tracking-wider mt-6 max-w-3xl mx-auto">
                        Trustle’s advanced AI agents dissect web content, verify sources, and deliver clear, actionable intelligence, empowering you to make decisions with confidence.
                    </p>
                </header>

                <main>
                    <div className="grid md:grid-cols-3 gap-8 mb-16">
                        {features.map((feature) => (
                            <div key={feature.name} className="bg-brand-surface p-6 rounded-lg border border-brand-border transition-all duration-300 hover:border-brand-accent/70 hover:shadow-2xl hover:shadow-brand-accent/10 hover:-translate-y-1">
                                {feature.icon}
                                <h3 className="text-xl font-semibold text-brand-text-primary mb-2">{feature.name}</h3>
                                <p className="text-sm text-brand-text-secondary">{feature.description}</p>
                            </div>
                        ))}
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <button 
                            onClick={() => onNavigateToAuth('signup')}
                            className="w-full sm:w-auto px-8 py-3 bg-brand-accent text-slate-900 font-semibold rounded-md hover:opacity-90 transition-all duration-200 shadow-lg shadow-brand-accent/20 hover:shadow-brand-accent/40 transform hover:scale-105"
                        >
                            Get Started Free
                        </button>
                        <button 
                            onClick={() => onNavigateToAuth('login')}
                            className="w-full sm:w-auto px-8 py-3 bg-brand-surface text-brand-text-primary font-semibold rounded-md hover:bg-brand-border border border-brand-border transition duration-200"
                        >
                            Log In
                        </button>
                    </div>
                </main>
                
                <footer className="mt-20 text-sm text-brand-text-secondary">
                    <p>&copy; 2025 Trustle. All rights reserved.</p>
                </footer>
            </div>
        </div>
    );
};

export default LandingPage;