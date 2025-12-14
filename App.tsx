/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, ChangeEvent, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { generateStyledImage, analyzeImageAttributes } from './services/geminiService';
import { optimizeImage } from './lib/imageOptimizer';
import { saveCoverImage, getAllCoverImages } from './lib/db';
import PolaroidCard, { ImageStatus } from './components/PolaroidCard';
import { createAlbumPage } from './lib/albumUtils';
import Footer from './components/Footer';
import InteractiveBackground from './components/InteractiveBackground';

// --- Icons (Refined for cleaner UI) ---
const Icons = {
    Plus: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>,
    Trash: () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>,
    Grid: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>,
    Download: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>,
    Sparkles: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>,
    ArrowLeft: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>,
    FolderOpen: () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 14 1.45-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-3.25 7a2 2 0 0 1-1.94 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/></svg>,
    Album: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>,
    Check: () => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
    Home: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
    Magic: () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
};

// --- Components ---

const BioSlider = ({ 
    label, 
    value, 
    min, 
    max, 
    onChange, 
    unit,
    isActive
}: { 
    label: string, 
    value: number | null, 
    min: number, 
    max: number, 
    onChange: (val: number) => void, 
    unit: string,
    isActive: boolean
}) => {
    return (
        <div className={`flex flex-col items-center mx-1 transition-opacity ${isActive ? 'opacity-100' : 'opacity-40 pointer-events-none grayscale'}`}>
            <div className="flex justify-between w-full mb-1">
                <span className="text-[10px] uppercase text-neutral-400 font-bold">{label}</span>
                <span className="text-[10px] text-yellow-400 font-mono ml-2">{value || min}{unit}</span>
            </div>
            <input 
                type="range" 
                min={min} 
                max={max} 
                value={value || min} 
                onChange={(e) => onChange(parseInt(e.target.value))}
                className="w-24 h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-yellow-400"
            />
        </div>
    );
};

// Define the structure for an Album Theme
interface Theme {
    id: string;
    title: string;
    tagline?: string; // Cinematic tagline
    description: string;
    items: string[];
    gradientClass: string; // CSS class for the cover gradient
    coverImage?: string; // Path to local asset for persistent cover
    getPrompt: (label: string) => string;
}

const CONSISTENCY_THEME: Theme = {
    id: 'consistency',
    title: 'THE PROTOTYPE',
    tagline: 'ORIGIN STORY',
    description: 'Generate reference poses',
    items: ['Front Face Portrait', 'Right Profile (Lineup)', '45 Degree Angle', 'Full Body (Lineup)', 'Close Up Face'], 
    gradientClass: 'bg-gradient-to-br from-indigo-500 to-blue-500', 
    coverImage: '/album-covers/consistency.jpg',
    getPrompt: (label) => {
        const branding = "The subject is wearing a high-quality fitted t-shirt. The word 'HIVA' is printed on the chest in a simple sans-serif font.";
        const commonStudio = `Professional character reference photography. Infinite white studio background. ${branding} Softbox lighting, 50mm lens, f/8, sharp focus, 8k resolution, photorealistic.`;
        
        if (label === 'Full Body (Lineup)') {
            return `${commonStudio} Full-body shot. Subject standing straight, facing forward, arms at sides. Background has metric height lines.`;
        }
        if (label === 'Right Profile (Lineup)') {
            return `${commonStudio} Side profile shot (90 degree turn to right). Subject looking straight ahead. Background has metric height lines.`;
        }
        if (label === 'Front Face Portrait') {
            return `${commonStudio} Passport-style ID portrait. Head and shoulders. Neutral expression, mouth closed. Even lighting.`;
        }
        if (label === 'Close Up Face') {
             return `${commonStudio} Extreme close-up of the face, capturing skin texture and facial features. Shallow depth of field.`;
        }
        if (label === '45 Degree Angle') {
            return `${commonStudio} Upper body shot, body turned 45 degrees to the side. Dynamic portrait lighting.`;
        }
        return `${commonStudio} ${label} pose.`;
    }
};

// Initial static themes
const INITIAL_THEMES: Theme[] = [
    {
        id: 'comics',
        title: 'THE ORIGIN ISSUE',
        tagline: 'MARVELOUS',
        description: 'Your own comic book story',
        items: ['The Ordinary World', 'The Accident', 'Discovery of Powers', 'The First Flight', 'Battle with Villain', 'Victory Pose'],
        gradientClass: 'bg-gradient-to-br from-yellow-400 to-red-600',
        coverImage: '/album-covers/comics.jpg',
        getPrompt: (label) => `Generate a Marvel-style comic book panel of the person. ${label}. Vibrant ink coloring, dramatic action angle, bold outlines. Include a speech bubble with a short, funny, random text related to the scene. The person should look like a superhero version of themselves.`
    },
    {
        id: 'hats',
        title: 'THE MILLINER',
        tagline: 'A THOUSAND FACES',
        description: 'Try on hats from around the world',
        items: ['Headband', 'Brimmed hat', 'Victorian hat', 'English hat', 'French hat', 'Knitted', 'Fur', 'Faux fur'],
        gradientClass: 'bg-gradient-to-br from-orange-400 to-red-500',
        coverImage: '/album-covers/hats.jpg',
        getPrompt: (label) => {
            if (label === 'Headband') return `Generate a photorealistic portrait of the person wearing a stylish headband. Focus on how it frames their face.`;
            if (label === 'Brimmed hat') return `Generate a photorealistic portrait of the person wearing a brimmed hat (like a baseball cap or sun hat).`;
            if (label === 'Victorian hat') return `Generate a photorealistic portrait of the person wearing an intricate Victorian bonnet. Period appropriate styling.`;
            if (label === 'English hat') return `Generate a photorealistic portrait of the person wearing a formal English bowler hat or top hat.`;
            if (label === 'French hat') return `Generate a photorealistic portrait of the person wearing a classic French Beret.`;
            if (label === 'Knitted') return `Generate a photorealistic portrait of the person wearing a cozy knitted beanie hat.`;
            if (label === 'Fur') return `Generate a photorealistic portrait of the person wearing a large, fluffy fur hat (Ushanka style).`;
            if (label === 'Faux fur') return `Generate a photorealistic portrait of the person wearing a fashionable faux fur hat.`;
            return `Generate a photorealistic portrait of the person wearing a ${label}.`;
        }
    },
    {
        id: 'decades',
        title: 'TIMELESS',
        tagline: 'EVERY ERA HAS AN ICON',
        description: 'Yourself through the 20th century',
        items: ['1950s', '1960s', '1970s', '1980s', '1990s', '2000s'],
        gradientClass: 'bg-gradient-to-br from-sepia-200 to-sepia-800',
        coverImage: '/album-covers/decades.jpg',
        getPrompt: (label) => `Reimagine the person in these photos in the style of the ${label}. This includes clothing, hairstyle, photo quality, and the overall aesthetic of that decade. The output must be a photorealistic image showing the person clearly.`
    },
    {
        id: 'birthday',
        title: 'THE CELEBRATION',
        tagline: 'MAKE A WISH',
        description: 'Celebrate your special day',
        items: ['Blowing Candles', 'Opening Presents', 'Party Hat Portrait', 'Cake Smash', 'Piñata Time', 'Surprise!'],
        gradientClass: 'bg-gradient-to-br from-pink-400 to-purple-600',
        coverImage: '/album-covers/birthday.jpg',
        getPrompt: (label) => `Generate a photorealistic image of the person at a lively birthday party. They are ${label === 'Party Hat Portrait' ? 'wearing a colorful party hat and smiling' : label.toLowerCase()}. Festive atmosphere, balloons, confetti, and happy lighting. Face recognizable.`
    },
    {
        id: 'iran',
        title: 'PERSIA',
        tagline: 'ECHOES OF AN EMPIRE',
        description: 'Visit the wonders of Iran',
        items: ['Persepolis', 'Naqsh-e Jahan', 'Pink Mosque', 'Golestan Palace', 'Azadi Tower', 'Lut Desert'],
        gradientClass: 'bg-gradient-to-br from-rose-400 to-indigo-900',
        coverImage: '/album-covers/iran.jpg',
        getPrompt: (label) => `Generate a photorealistic travel photograph of the person in these photos visiting ${label} in Iran. Ensure the background is authentic to the landmark. The person should be naturally integrated into the scene with realistic lighting and perspective.`
    },
    {
        id: 'nature',
        title: 'WILD EARTH',
        tagline: 'INTO THE UNKNOWN',
        description: 'Explore the beauty of Earth',
        items: ['Coral Reef', 'Niagara Falls', 'Desert Oasis', 'Amazon Rainforest', 'Mount Everest', 'Aurora Borealis'],
        gradientClass: 'bg-gradient-to-br from-emerald-400 to-cyan-900',
        coverImage: '/album-covers/nature.jpg',
        getPrompt: (label) => `Generate a photorealistic travel photograph of the person in these photos at ${label}. The person should be wearing appropriate gear (e.g., scuba gear for underwater, winter gear for Everest) and integrated naturally into the environment.`
    },
    {
        id: 'surreal',
        title: 'LUCID DREAM',
        tagline: 'REALITY IS OVERRATED',
        description: 'Step into surreal worlds',
        items: ['Neon Forest', 'Floating Islands', 'Butterfly World', 'Candy Land', 'Crystal World', 'Cloud Kingdom'],
        gradientClass: 'bg-gradient-to-br from-fuchsia-400 to-purple-900',
        coverImage: '/album-covers/surreal.jpg',
        getPrompt: (label) => `Create a surreal, artistic image of the person in these photos in a ${label}. The style should be dreamlike, high quality, and visually stunning, while keeping the person's facial features recognizable and realistic.`
    },
    {
        id: 'characters',
        title: 'ALTER EGO',
        tagline: 'WHO WILL YOU BE TODAY?',
        description: 'Become a legend',
        items: ['Royal Monarch', 'Clay Animation', 'Road Runner Style', 'Kung Fu Warrior', 'Noir Detective', 'Space Ranger'],
        gradientClass: 'bg-gradient-to-br from-blue-400 to-slate-900',
        coverImage: '/album-covers/characters.jpg',
        getPrompt: (label) => {
            if (label === 'Clay Animation') return `Reimagine the person in the style of 'Pat & Mat' stop-motion clay animation. IMPORTANT: The person's face must remain realistic and recognizable, essentially a "real" person inside a clay world.`;
            if (label === 'Road Runner Style') return `Reimagine the person as a character in the style of the Road Runner cartoons (Looney Tunes), but keep the facial features realistic and recognizable.`;
            if (label === 'Kung Fu Warrior') return `Reimagine the person as a martial arts master in the style of Kung Fu Panda (3D animation). Keep the face realistic.`;
            return `Reimagine the person as a ${label}. Maintain facial resemblance and realism but change costume, setting, and art style to match the character archetype.`;
        }
    },
    {
        id: 'lifestages',
        title: 'THE LEGACY',
        tagline: 'THE STORY OF A LIFETIME',
        description: 'From infancy to golden years',
        items: ['Toddler', 'Child', 'Teenager', 'Young Adult', 'Parent with Child', 'Elderly'],
        gradientClass: 'bg-gradient-to-br from-amber-200 to-orange-900',
        coverImage: '/album-covers/lifestages.jpg',
        getPrompt: (label) => {
            if (label === 'Parent with Child') return `Generate a photorealistic image of the person as a parent posing with their child.`;
            return `Generate a photorealistic portrait of the person at the life stage of: ${label}. Maintain their key facial features but adjust skin texture and hair to match the age authentically.`;
        }
    },
    {
        id: 'animals',
        title: 'UNTAMED',
        tagline: 'WALK ON THE WILD SIDE',
        description: 'Encounters with rare creatures',
        items: ['Snow Leopard', 'White Peacock', 'Spirit Bear', 'Fennec Fox', 'White Tiger', 'Pink Dolphin'],
        gradientClass: 'bg-gradient-to-br from-stone-400 to-stone-800',
        coverImage: '/album-covers/animals.jpg',
        getPrompt: (label) => `Generate a photorealistic image of the person posing with a ${label}. The animal should look majestic and rare. The person should be interacting gently or posing respectfully. Natural lighting and environment.`
    },
    {
        id: 'toys',
        title: 'PLAYLAND',
        tagline: 'SMALL WORLD. BIG DREAMS.',
        description: 'A playful world of toys',
        items: ['Giant Teddy Bear', 'Vintage Robot', 'Wooden Rocking Horse', 'Tin Soldier Army', 'Dollhouse', 'Electric Train'],
        gradientClass: 'bg-gradient-to-br from-yellow-200 to-red-500',
        coverImage: '/album-covers/toys.jpg',
        getPrompt: (label) => `Generate a photorealistic, whimsical image of the person playfully interacting with a large ${label}. The style should be vibrant and colorful.`;
    },
    {
        id: 'yarn',
        title: 'UNRAVELED',
        tagline: 'A SOFT APOCALYPSE',
        description: 'A world entirely made of yarn',
        items: ['Yarn Forest', 'Woolen Mountains', 'Knitted Beach', 'Crochet City', 'Yarn Clouds', 'Button Moon'],
        gradientClass: 'bg-gradient-to-br from-indigo-300 to-pink-500',
        coverImage: '/album-covers/yarn.jpg',
        getPrompt: (label) => `Generate a photorealistic image of the person in a ${label}. IMPORTANT: The entire environment (trees, ground, sky, objects) must be made of yarn, wool, and knitted textures. The person should remain a realistic human, contrasting with the yarn world.`
    },
    {
        id: 'minirides',
        title: 'JOYRIDE',
        tagline: 'LIFE IN THE FAST LANE',
        description: 'Cruising in 1/6 scale classics',
        items: ['Mini Cooper Toy', 'Pickup Truck', 'Off-Road Jeep', 'Classic Muscle Car', 'Vintage VW Beetle', 'Motorcycle'],
        gradientClass: 'bg-gradient-to-br from-red-600 to-gray-900',
        coverImage: '/album-covers/minirides.jpg',
        getPrompt: (label) => `Generate a photorealistic image of the person riding a realistic 1/6 scale electric ride-on toy version of a ${label} (fit for a child). The vehicle should look like a high-quality miniature replica. The person fits in/on it playfully.`
    },
    {
        id: 'fashion',
        title: 'VOGUE',
        tagline: 'STRIKE A POSE',
        description: 'Try on iconic outfits',
        items: ['Wedding Dress', 'Fantasy Dress', 'Top and Shorts', 'Stylish Hat', 'Masquerade Mask', 'Gala Gown'],
        gradientClass: 'bg-gradient-to-br from-pink-200 to-rose-400',
        coverImage: '/album-covers/fashion.jpg',
        getPrompt: (label) => `Generate a photorealistic high-fashion photograph of the person wearing a ${label}. The person's face must be realistic and recognizable. The clothing should be detailed and fit perfectly. Studio or appropriate thematic lighting.`
    },
    {
        id: 'professions',
        title: 'THE SPECIALIST',
        tagline: 'ONE PERSON. MANY LIVES.',
        description: 'Step into a new job',
        items: ['Astronaut', 'Head Chef', 'Surgeon', 'Firefighter', 'Airline Pilot', 'Detective'],
        gradientClass: 'bg-gradient-to-br from-slate-300 to-slate-700',
        coverImage: '/album-covers/professions.jpg',
        getPrompt: (label) => `Generate a photorealistic image of the person working as a ${label}. They should be wearing the authentic uniform and gear associated with the profession. The setting should be realistic (e.g., space, kitchen, hospital).`
    },
    {
        id: 'warriors',
        title: 'VALHALLA',
        tagline: 'GLORY AWAITS',
        description: 'Legends of the battlefield',
        items: ['Viking Warrior', 'Samurai', 'Medieval Knight', 'Spartan', 'Gladiator', 'Ninja'],
        gradientClass: 'bg-gradient-to-br from-red-800 to-orange-900',
        coverImage: '/album-covers/warriors.jpg',
        getPrompt: (label) => `Generate a photorealistic portrait of the person as a ${label}. They should be wearing authentic period armor and carrying appropriate weaponry. Cinematic lighting, heroic pose. The face must be clearly recognizable.`
    },
    {
        id: 'art',
        title: 'CANVAS',
        tagline: 'YOU ARE THE MASTERPIECE',
        description: 'Masterpieces come to life',
        items: ['Oil Painting', 'Charcoal Sketch', 'Watercolor', 'Pop Art', 'Marble Statue', 'Street Graffiti'],
        gradientClass: 'bg-gradient-to-br from-teal-200 to-lime-500',
        coverImage: '/album-covers/art.jpg',
        getPrompt: (label) => `Generate an image of the person in the style of ${label}. IMPORTANT: The face must remain recognizable as the specific person provided, even within the artistic style. It should look like a high-quality piece of art featuring them.`
    },
    {
        id: 'cyberpunk',
        title: 'NEON SOUL',
        tagline: 'HIGH TECH. LOW LIFE.',
        description: 'High tech, low life',
        items: ['Cybernetic Implant', 'Neon Street', 'Hacker Den', 'Flying Car Pilot', 'Mech Suit', 'Hologram Call'],
        gradientClass: 'bg-gradient-to-br from-cyan-400 to-fuchsia-600',
        coverImage: '/album-covers/cyberpunk.jpg',
        getPrompt: (label) => `Generate a photorealistic cyberpunk style image of the person involving ${label}. Neon lighting, futuristic clothing, high-tech environment. The person's face should be realistic.`
    },
    {
        id: 'sports',
        title: 'VICTORY',
        tagline: 'FOR THE LOVE OF THE GAME',
        description: 'Peak performance',
        items: ['Soccer Player', 'Basketball Dunk', 'Surfing', 'Alpine Skiing', 'Tennis Pro', 'Formula 1 Driver'],
        gradientClass: 'bg-gradient-to-br from-green-400 to-blue-600',
        coverImage: '/album-covers/sports.jpg',
        getPrompt: (label) => `Generate a photorealistic action shot of the person ${label === 'Soccer Player' ? 'playing soccer' : label}. They should be wearing professional athletic gear. Dynamic pose, sports photography style. Face recognizable.`
    },
    {
        id: 'luxury',
        title: 'GOLD RUSH',
        tagline: 'THE PRICE OF FAME',
        description: 'Life of luxury',
        items: ['Red Carpet', 'Private Jet', 'Superyacht', 'Met Gala', 'Magazine Cover', 'Mansion Pool'],
        gradientClass: 'bg-gradient-to-br from-yellow-100 to-yellow-600',
        coverImage: '/album-covers/luxury.jpg',
        getPrompt: (label) => `Generate a photorealistic image of the person at a ${label}. They should be wearing glamorous, expensive clothing. The atmosphere is wealthy and exclusive. Lighting is flattering and high-end.`
    },
    {
        id: 'music',
        title: 'ENCORE',
        tagline: 'THE WORLD IS YOUR STAGE',
        description: 'Musical icons',
        items: ['Rock Star', 'Jazz Singer', 'DJ Set', 'K-Pop Idol', 'Country Singer', 'Classical Soloist'],
        gradientClass: 'bg-gradient-to-br from-violet-500 to-purple-800',
        coverImage: '/album-covers/music.jpg',
        getPrompt: (label) => `Generate a photorealistic image of the person performing as a ${label}. Dramatic stage lighting, holding an instrument or microphone. They look like a famous musician in their element.`
    },
    {
        id: 'dark',
        title: 'MIDNIGHT',
        tagline: 'DON\'T TURN OUT THE LIGHTS',
        description: 'Spooky and mysterious',
        items: ['Vampire Noble', 'Zombie Hunter', 'Haunted Mansion', 'Witchcraft', 'Gothic Castle', 'Ghostly Figure'],
        gradientClass: 'bg-gradient-to-br from-gray-900 to-black',
        coverImage: '/album-covers/dark.jpg',
        getPrompt: (label) => `Generate a photorealistic image of the person in a ${label} theme. The atmosphere should be dark, moody, and mysterious, but the person's face must be clear and recognizable.`
    },
    {
        id: 'wasteland',
        title: 'SURVIVOR',
        tagline: 'AFTER THE END',
        description: 'Surviving the end',
        items: ['Desert Scavenger', 'Overgrown City', 'Nuclear Bunker', 'Mad Max Style', 'Frozen World', 'Cyber Ruins'],
        gradientClass: 'bg-gradient-to-br from-yellow-700 to-stone-900',
        coverImage: '/album-covers/wasteland.jpg',
        getPrompt: (label) => `Generate a photorealistic image of the person in a post-apocalyptic ${label} setting. They should be wearing weathered, survivalist clothing. Gritty texture, cinematic composition.`
    }
];

// Define the "Meta Gallery" theme separately so we can dynamically list items
const META_GALLERY_THEME_ID = 'meta-covers';

// Use a deterministic seed for initial positions to avoid hydration mismatch
const GHOST_POLAROIDS_CONFIG = [
  { initial: { x: "-150%", y: "-100%", rotate: -30 }, transition: { delay: 0.2 } },
  { initial: { x: "150%", y: "-80%", rotate: 25 }, transition: { delay: 0.4 } },
  { initial: { x: "-120%", y: "120%", rotate: 45 }, transition: { delay: 0.6 } },
  { initial: { x: "180%", y: "90%", rotate: -20 }, transition: { delay: 0.8 } },
  { initial: { x: "0%", y: "-200%", rotate: 0 }, transition: { delay: 0.5 } },
  { initial: { x: "100%", y: "150%", rotate: 10 }, transition: { delay: 0.3 } },
];

interface GeneratedImage {
    status: ImageStatus;
    url?: string;
    error?: string;
}

interface UploadedImage {
    id: string;
    url: string;
    description?: string;
}

const controlButtonClasses = "p-3 bg-neutral-900/90 text-white rounded-full shadow-lg border border-white/10 hover:bg-neutral-800 hover:scale-105 transition-all flex items-center justify-center";
const actionButtonClasses = "p-3 bg-yellow-400 text-black rounded-full shadow-lg border border-white/10 hover:bg-yellow-300 hover:scale-105 transition-all flex items-center justify-center";

const useMediaQuery = (query: string) => {
    const [matches, setMatches] = useState(false);
    useEffect(() => {
        const media = window.matchMedia(query);
        if (media.matches !== matches) {
            setMatches(media.matches);
        }
        const listener = () => setMatches(media.matches);
        window.addEventListener('resize', listener);
        return () => window.removeEventListener('resize', listener);
    }, [matches, query]);
    return matches;
};

function App() {
    // --- STATE ---
    // Initialize themes in state so we can modify their covers
    const [themes, setThemes] = useState<Theme[]>(INITIAL_THEMES);
    
    // Header state: Initially closed (false)
    const [isHeaderExpanded, setIsHeaderExpanded] = useState(false);

    // --- Persistence: Load covers from IndexedDB on mount ---
    useEffect(() => {
        const loadCovers = async () => {
            try {
                const storedCovers = await getAllCoverImages();
                if (Object.keys(storedCovers).length > 0) {
                    setThemes(prev => prev.map(theme => {
                        if (storedCovers[theme.id]) {
                            return { ...theme, coverImage: storedCovers[theme.id] };
                        }
                        return theme;
                    }));
                }
            } catch (err) {
                console.warn("Failed to load covers from IndexedDB", err);
            }
        };
        loadCovers();
    }, []);

    useEffect(() => {
         const galleryTheme: Theme = {
            id: META_GALLERY_THEME_ID,
            title: 'THE GALLERY',
            tagline: 'THE DIRECTOR\'S CUT',
            description: 'Regenerate all album covers',
            items: INITIAL_THEMES.map(t => t.id),
            gradientClass: 'bg-gradient-to-br from-neutral-800 to-black',
            coverImage: '/album-covers/gallery.jpg', 
            getPrompt: (label) => {
                const targetTheme = INITIAL_THEMES.find(t => t.id === label) || { title: label, description: 'Album' };
                return `Create a cinematic, high-quality movie poster style cover image for a photo album titled "${targetTheme.title}". The main subject is the person in the uploaded photos. Theme: ${targetTheme.description}. The text "${targetTheme.title}" should be artistically integrated or the image should be so iconic it doesn't need text.`;
            }
        };
        
        setThemes(prev => {
            if (prev.find(t => t.id === META_GALLERY_THEME_ID)) return prev;
            return [galleryTheme, ...prev];
        });
    }, []);


    const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
    const [generatedImages, setGeneratedImages] = useState<Record<string, GeneratedImage>>({});
    const [consistencyImages, setConsistencyImages] = useState<Record<string, GeneratedImage>>({});
    const [customPrompts, setCustomPrompts] = useState<Record<string, string>>({});
    const [flippedCardId, setFlippedCardId] = useState<string | null>(null);
    const [fullScreenImage, setFullScreenImage] = useState<string | null>(null);
    
    // Bio Stats for Consistency
    const [subjectAge, setSubjectAge] = useState<number | null>(25);
    const [subjectHeight, setSubjectHeight] = useState<number | null>(170);
    const [isBioStatsActive, setIsBioStatsActive] = useState<boolean>(false);
    const [consistencyGenerationStarted, setConsistencyGenerationStarted] = useState<boolean>(false);
    
    // Grid alignment trigger (just a counter to force re-render/effect)
    const [gridResetTrigger, setGridResetTrigger] = useState(0);

    const [customThemes, setCustomThemes] = useState<Theme[]>([]);
    const [selectedInputImages, setSelectedInputImages] = useState<Set<string>>(new Set());
    
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isDownloading, setIsDownloading] = useState<boolean>(false);
    const [activeTheme, setActiveTheme] = useState<Theme | null>(null);
    const [appState, setAppState] = useState<'idle' | 'image-uploaded' | 'generating' | 'results-shown'>('idle');
    
    const dragAreaRef = useRef<HTMLDivElement>(null);
    const isMobile = useMediaQuery('(max-width: 768px)');
    
    // Tracks the highest z-index to bring dragging cards to front
    const [zIndexMap, setZIndexMap] = useState<Record<string, number>>({});
    const [topZIndex, setTopZIndex] = useState(100);

    // Helper to read multiple files and return them as base64 strings
    const readFiles = (files: File[]): Promise<string[]> => {
        return Promise.all(files.map(file => {
            return new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result as string);
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
        }));
    };

    const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const files = Array.from(e.target.files) as File[];
            try {
                const images = await readFiles(files);
                const newUploads = images.map(url => ({ id: `upload-${Date.now()}-${Math.random()}`, url, description: '' }));
                
                // Analyze the first image if it's the first upload batch
                if (uploadedImages.length === 0 && images.length > 0) {
                    try {
                        const analysis = await analyzeImageAttributes(images[0]);
                        setSubjectAge(analysis.age);
                        setSubjectHeight(analysis.height);
                        // Also update the description of this first image
                        newUploads[0].description = analysis.description;
                    } catch (err) {
                        console.error("Analysis failed", err);
                    }
                }

                setUploadedImages(prev => [...prev, ...newUploads]);
                
                // Automatically select new uploads
                const newSelection = new Set(selectedInputImages);
                newUploads.forEach(img => newSelection.add(img.url));
                setSelectedInputImages(newSelection);

                if (appState === 'idle') {
                    setAppState('image-uploaded');
                }
                
                // Auto-open header on upload
                setIsHeaderExpanded(true);

            } catch (error) {
                console.error("Error reading files:", error);
            }
        }
    };

    const toggleImageSelection = (url: string) => {
        const newSelection = new Set(selectedInputImages);
        if (newSelection.has(url)) {
            newSelection.delete(url);
        } else {
            newSelection.add(url);
        }
        setSelectedInputImages(newSelection);
    };

    const handleThemeEnter = (theme: Theme) => {
        setActiveTheme(theme);
        // Initialize images as idle (empty/pending) but do NOT start generation
        const isConsistency = theme.id === 'consistency';
        const targetStateSetter = isConsistency ? setConsistencyImages : setGeneratedImages;
        
        const initialImages: Record<string, GeneratedImage> = {};
        theme.items.forEach(item => {
             // Preserve existing if consistency, otherwise reset to idle
             if (isConsistency && consistencyImages[item]?.status === 'done') {
                 initialImages[item] = consistencyImages[item];
             } else {
                 const existing = isConsistency ? consistencyImages[item] : undefined;
                 if (existing) {
                    initialImages[item] = existing;
                 } else {
                    // For Meta-Gallery, check if we already have a cover image in the themes state
                    if (theme.id === META_GALLERY_THEME_ID) {
                        const existingCover = themes.find(t => t.id === item)?.coverImage;
                        if (existingCover && existingCover.startsWith('data:')) {
                             initialImages[item] = { status: 'done', url: existingCover };
                             return;
                        }
                    }
                    initialImages[item] = { status: 'idle' };
                 }
             }
        });
        targetStateSetter(prev => isConsistency ? ({...prev, ...initialImages}) : initialImages);
        
        setAppState('results-shown');
    };
    
    const generateConsistencyBackground = async () => {
        setConsistencyGenerationStarted(true);
        const theme = CONSISTENCY_THEME;
        
        const sourceImages = Array.from(selectedInputImages);
        if (sourceImages.length === 0) {
             alert("Please select input photos from the header first.");
             return;
        }

        // Initialize pending state for consistency images
        setConsistencyImages(prev => {
            const updates: Record<string, GeneratedImage> = {};
            theme.items.forEach(item => {
                if (prev[item]?.status !== 'done') {
                    updates[item] = { status: 'pending' };
                }
            });
            return { ...prev, ...updates };
        });

        const concurrencyLimit = 2; 
        const itemsQueue = theme.items.filter(item => consistencyImages[item]?.status !== 'done');

        const processItem = async (item: string) => {
            try {
                let basePrompt = customPrompts[item] || theme.getPrompt(item);
                let bioContext = "";
                if (isBioStatsActive) {
                    if (subjectAge) bioContext += ` The subject is exactly ${subjectAge} years old.`;
                    if (subjectHeight) bioContext += ` The subject is exactly ${subjectHeight}cm tall.`;
                }
                
                if (bioContext) {
                    basePrompt += ` ${bioContext} Maintain accurate body proportions and age features according to these stats.`;
                }

                const resultUrl = await generateStyledImage(sourceImages, basePrompt);
                
                // Update image state
                setConsistencyImages(prev => ({
                    ...prev,
                    [item]: { status: 'done', url: resultUrl },
                }));

                // Auto-select the generated image
                setSelectedInputImages(prev => {
                    const newSet = new Set(prev);
                    newSet.add(resultUrl);
                    return newSet;
                });

            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : "Error";
                setConsistencyImages(prev => ({
                    ...prev,
                    [item]: { status: 'error', error: errorMessage },
                }));
            }
        };

        const workers = Array(concurrencyLimit).fill(null).map(async () => {
            while (itemsQueue.length > 0) {
                const item = itemsQueue.shift();
                if (item) await processItem(item);
            }
        });

        await Promise.all(workers);
    }

    const handleGenerateItem = async (itemLabel: string) => {
        const sourceImages = Array.from(selectedInputImages);
        if (sourceImages.length === 0) {
            alert("Please select input photos from the header first.");
            return;
        }
        
        // Handling Regen for Uploaded Images
        const uploadedImg = uploadedImages.find(u => u.id === itemLabel);
        
        if (!activeTheme) return;

        const isConsistency = activeTheme.id === 'consistency';
        const targetSetter = isConsistency ? setConsistencyImages : setGeneratedImages;

        targetSetter(prev => ({
            ...prev,
            [itemLabel]: { status: 'pending' },
        }));

        try {
            let basePrompt = customPrompts[itemLabel] || activeTheme.getPrompt(itemLabel);
            
            // For uploaded images, use description as prompt
            if (uploadedImg && uploadedImg.description) {
                basePrompt = uploadedImg.description;
            } else if (uploadedImg && !uploadedImg.description) {
                 basePrompt = "Reimagine this person in a professional studio setting. Infinite white background.";
            }
            
            // For Meta-Gallery (Album Covers)
            if (activeTheme.id === META_GALLERY_THEME_ID) {
                const targetTheme = themes.find(t => t.id === itemLabel);
                if (targetTheme) {
                    basePrompt = customPrompts[itemLabel] || activeTheme.getPrompt(itemLabel);
                }
            }

            let bioContext = "";
            if (isBioStatsActive) {
                if (subjectAge) bioContext += ` The subject is exactly ${subjectAge} years old.`;
                if (subjectHeight) bioContext += ` The subject is exactly ${subjectHeight}cm tall.`;
            }
            
            if (bioContext) {
                basePrompt += ` ${bioContext} Maintain accurate body proportions and age features according to these stats.`;
            }

            const rawResultUrl = await generateStyledImage(sourceImages, basePrompt);
            
            // We use the full raw result for display and full-size download
            // Note: For album covers, we might want to store it in DB
            
            // For standard items
            targetSetter(prev => ({
                ...prev,
                [itemLabel]: { status: 'done', url: rawResultUrl },
            }));
            
            if (isConsistency) {
                 setSelectedInputImages(prev => new Set(prev).add(rawResultUrl));
            }
            
            // Special Logic: If we just generated a cover for "Meta Gallery"
            // 1. Update the actual theme cover in UI state
            // 2. Persist to IndexedDB
            if (activeTheme.id === META_GALLERY_THEME_ID) {
                setThemes(prevThemes => prevThemes.map(t => {
                    if (t.id === itemLabel) {
                        return { ...t, coverImage: rawResultUrl };
                    }
                    return t;
                }));
                // Persist asynchronously
                saveCoverImage(itemLabel, rawResultUrl).catch(console.error);
            }

        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
            targetSetter(prev => ({
                ...prev,
                [itemLabel]: { status: 'error', error: errorMessage },
            }));
        }
    };
    
    // Special handler for "Regenerating" an uploaded card
    const handleRegenUploaded = async (uploadId: string) => {
         const img = uploadedImages.find(u => u.id === uploadId);
         if (!img) return;
         
         setConsistencyImages(prev => ({
             ...prev,
             [uploadId]: { status: 'pending' }
         }));
         
         try {
             const prompt = customPrompts[uploadId] || img.description || "Reimagine this person in a professional studio setting. Infinite white background.";
             const rawResultUrl = await generateStyledImage(Array.from(selectedInputImages), prompt);
             
             setConsistencyImages(prev => ({
                 ...prev,
                 [uploadId]: { status: 'done', url: rawResultUrl }
             }));
             setUploadedImages(prev => prev.map(u => u.id === uploadId ? { ...u, url: rawResultUrl } : u));
             setSelectedInputImages(prev => new Set(prev).add(rawResultUrl));
         } catch (e) {
             setConsistencyImages(prev => ({
                 ...prev,
                 [uploadId]: { status: 'error', error: String(e) }
             }));
         }
    };

    const handleBatchGenerate = async (theme: Theme) => {
        const sourceImages = Array.from(selectedInputImages);
        if (sourceImages.length === 0) {
             alert("Please select input photos from the header first.");
             return;
        }

        if (!activeTheme || activeTheme.id !== theme.id) {
             handleThemeEnter(theme);
        }
        
        setIsLoading(true);
        if (theme.id === 'consistency') setConsistencyGenerationStarted(true);
        
        const isConsistency = theme.id === 'consistency';
        const targetStateSetter = isConsistency ? setConsistencyImages : setGeneratedImages;
        const currentImages = isConsistency ? consistencyImages : generatedImages;

        const itemsToGenerate = theme.items.filter(item => {
             const status = currentImages[item]?.status;
             return status !== 'done' && status !== 'pending';
        });

        if (itemsToGenerate.length === 0) {
             setIsLoading(false);
             return;
        }

        targetStateSetter(prev => {
            const updates: Record<string, GeneratedImage> = {};
            itemsToGenerate.forEach(item => updates[item] = { status: 'pending' });
            return { ...prev, ...updates };
        });

        const concurrencyLimit = 6; 
        const itemsQueue = [...itemsToGenerate];

        const processItem = async (item: string) => {
            try {
                let basePrompt = customPrompts[item] || theme.getPrompt(item);
                
                if (theme.id === META_GALLERY_THEME_ID) {
                     const targetTheme = themes.find(t => t.id === item);
                     if (targetTheme) {
                         basePrompt = customPrompts[item] || theme.getPrompt(item);
                     }
                }

                let bioContext = "";
                if (isBioStatsActive) {
                    if (subjectAge) bioContext += ` The subject is exactly ${subjectAge} years old.`;
                    if (subjectHeight) bioContext += ` The subject is exactly ${subjectHeight}cm tall.`;
                }
                
                if (bioContext) {
                    basePrompt += ` ${bioContext} Maintain accurate body proportions and age features according to these stats.`;
                }

                const rawResultUrl = await generateStyledImage(sourceImages, basePrompt);
                
                targetStateSetter(prev => ({
                    ...prev,
                    [item]: { status: 'done', url: rawResultUrl },
                }));
                
                if (isConsistency) {
                    setSelectedInputImages(prev => new Set(prev).add(rawResultUrl));
                }
                
                if (theme.id === META_GALLERY_THEME_ID) {
                    setThemes(prevThemes => prevThemes.map(t => {
                        if (t.id === item) {
                            return { ...t, coverImage: rawResultUrl };
                        }
                        return t;
                    }));
                    // Persist
                    saveCoverImage(item, rawResultUrl).catch(console.error);
                }
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : "Error";
                targetStateSetter(prev => ({
                    ...prev,
                    [item]: { status: 'error', error: errorMessage },
                }));
            }
        };

        const workers = Array(concurrencyLimit).fill(null).map(async () => {
            while (itemsQueue.length > 0) {
                const item = itemsQueue.shift();
                if (item) await processItem(item);
            }
        });

        await Promise.all(workers);
        setIsLoading(false);
    };

    const handleBatchDownload = async (theme: Theme) => {
        setIsDownloading(true);
        const isConsistency = theme.id === 'consistency';
        
        const targetState = isConsistency ? consistencyImages : generatedImages;
        
        const validImages = theme.items.map(item => ({label: item, img: targetState[item]})).filter(x => x.img?.status === 'done' && x.img?.url);
        
        if (validImages.length === 0) {
             alert("No generated images found for this album. Please enter the album and generate images first.");
             setIsDownloading(false);
             return;
        }

        for (const {label, img} of validImages) {
             if (img?.url) {
                const link = document.createElement('a');
                link.href = img.url;
                
                // If this is the "Meta Gallery", name the files exactly like the ID so the user can just drop them into /album-covers/
                if (theme.id === META_GALLERY_THEME_ID) {
                     link.download = `${label}.jpg`;
                } else {
                     link.download = `past-forward-${label.replace(/\s+/g, '-').toLowerCase()}.jpg`;
                }
                
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                await new Promise(r => setTimeout(r, 400));
             }
        }
        setIsDownloading(false);
    };


    const handleRegenerateItem = (itemLabel: string) => {
        if (uploadedImages.some(u => u.id === itemLabel)) {
            handleRegenUploaded(itemLabel);
        } else {
            handleGenerateItem(itemLabel);
        }
    };

    const handleExpandItem = (imageUrl: string) => {
        setFullScreenImage(imageUrl);
    };
    
    const handleReset = () => {
        setUploadedImages([]);
        setGeneratedImages({});
        setConsistencyImages({});
        setSelectedInputImages(new Set());
        setCustomPrompts({});
        setCustomThemes([]);
        setAppState('idle');
        setActiveTheme(null);
        setSubjectAge(25);
        setSubjectHeight(170);
        setConsistencyGenerationStarted(false);
        setIsBioStatsActive(false);
    };

    const handleBackToThemes = () => {
        setGeneratedImages({});
        setAppState('image-uploaded');
        setActiveTheme(null);
        setFlippedCardId(null);
    }

    // Handles the High Quality Download
    const handleDownloadIndividualImage = (label: string) => {
        const targetState = activeTheme?.id === 'consistency' ? consistencyImages : generatedImages;
        const image = targetState[label];
        if (image?.status === 'done' && image.url) {
            const link = document.createElement('a');
            link.href = image.url;
            
             // If this is the "Meta Gallery", name the files exactly like the ID
             if (activeTheme.id === META_GALLERY_THEME_ID) {
                link.download = `${label}.jpg`;
            } else {
                link.download = `past-forward-${label.replace(/\s+/g, '-').toLowerCase()}.jpg`;
            }
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    // Handles the Compressed/Optimized Download
    const handleCompressDownload = async (label: string) => {
        const targetState = activeTheme?.id === 'consistency' ? consistencyImages : generatedImages;
        const image = targetState[label];
        if (image?.status === 'done' && image.url) {
            try {
                const optimizedUrl = await optimizeImage(image.url);
                const link = document.createElement('a');
                link.href = optimizedUrl;
                
                if (activeTheme.id === META_GALLERY_THEME_ID) {
                    link.download = `${label}-small.jpg`;
                } else {
                    link.download = `past-forward-${label.replace(/\s+/g, '-').toLowerCase()}-small.jpg`;
                }
                
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            } catch (e) {
                console.error("Compression failed", e);
                // Fallback to regular download
                handleDownloadIndividualImage(label);
            }
        }
    }

    const handleDownloadAlbum = async () => {
        if (!activeTheme) return;
        setIsDownloading(true);
        try {
            const targetState = activeTheme.id === 'consistency' ? consistencyImages : generatedImages;
            const imageData = (Object.entries(targetState) as [string, GeneratedImage][])
                .filter(([, image]) => image.status === 'done' && image.url)
                .reduce((acc, [label, image]) => {
                    acc[label] = image!.url!;
                    return acc;
                }, {} as Record<string, string>);

            if (Object.keys(imageData).length < activeTheme.items.length) {
                const confirm = window.confirm("Some images are not yet generated. Download partial album?");
                if (!confirm) return;
            }

            const albumDataUrl = await createAlbumPage(imageData);

            const link = document.createElement('a');
            link.href = albumDataUrl;
            link.download = `past-forward-${activeTheme.id}-album.jpg`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

        } catch (error) {
            console.error("Failed to create or download album:", error);
            alert("Sorry, there was an error creating your album. Please try again.");
        } finally {
            setIsDownloading(false);
        }
    };

    const handleBackgroundClick = () => {
        if (flippedCardId) setFlippedCardId(null);
    };

    const handleFlipCard = (item: string) => {
        if (flippedCardId === item) {
            setFlippedCardId(null);
        } else {
            setFlippedCardId(item);
        }
    };

    const updateCustomPrompt = (item: string, val: string) => {
        setCustomPrompts(prev => ({ ...prev, [item]: val }));
    };
    
    // Z-Index handling for drag
    const bringToFront = (key: string) => {
        const newZ = topZIndex + 1;
        setTopZIndex(newZ);
        setZIndexMap(prev => ({ ...prev, [key]: newZ }));
    };

    // Smart Grid Layout Calculation
    // Calculates strict grid positions with controlled randomness to avoid overlap
    const calculateLayout = (itemsCount: number, isMobile: boolean) => {
        const containerWidth = Math.min(window.innerWidth - 32, 1152); // Max-w-6xl = 1152px
        const cardWidth = 320; // Card width approx
        const cardHeight = 420; // Card height approx
        const gap = 40;
        
        const cols = isMobile ? 1 : Math.max(1, Math.floor(containerWidth / (cardWidth + gap)));
        // Calculate dynamic height based on rows
        const rows = Math.ceil(itemsCount / cols);
        const totalHeight = Math.max(600, rows * (cardHeight + gap) + 100); // Minimum height 600px

        const positions = Array.from({ length: itemsCount }).map((_, i) => {
            const row = Math.floor(i / cols);
            const col = i % cols;
            
            // Calculate base position
            let left = col * (cardWidth + gap);
            let top = row * (cardHeight + gap);
            
            // Add constrained randomness (max 10% overlap range = approx +/- 30px)
            // Use deterministic random based on index so it doesn't jump on re-renders unless layout changes
            const seed = (i * 9301 + 49297) % 233280;
            const rand = seed / 233280;
            
            if (!isMobile) {
                const offsetMax = 30;
                left += (rand - 0.5) * offsetMax * 2;
                top += ((rand * 100) % 1 - 0.5) * offsetMax * 2;
                
                // Center the grid in container
                const gridWidth = cols * cardWidth + (cols - 1) * gap;
                const marginLeft = (containerWidth - gridWidth) / 2;
                left += marginLeft;
            } else {
                 left = (containerWidth - cardWidth) / 2; // Center in mobile
            }

            const rotate = (rand - 0.5) * 10; // +/- 5 deg rotation

            return { top, left, rotate };
        });

        return { positions, totalHeight };
    };

    const handleArrangeGrid = () => {
        setGridResetTrigger(prev => prev + 1);
    }

    // --- Creation Handlers ---

    const handleCreateNewAlbum = () => {
        const name = window.prompt("Enter a name for your new album:");
        if (!name) return;
        const description = window.prompt("Enter a short description:");
        
        const newTheme: Theme = {
            id: `custom-${Date.now()}`,
            title: name,
            tagline: 'DIRECTED BY YOU',
            description: description || "Custom Album",
            items: [],
            gradientClass: 'bg-gradient-to-br from-gray-700 to-gray-900',
            getPrompt: (label) => `Generate a photorealistic image of the person as ${label}. High quality.`
        };
        
        setCustomThemes(prev => [...prev, newTheme]);
        // Automatically enter the new theme to start adding items
        handleThemeEnter(newTheme);
    };

    const handleAddCard = () => {
        if (!activeTheme) return;
        const name = window.prompt("Enter a name for the new card (e.g., 'Sitting on a bench'):");
        if (!name) return;
        
        const updatedTheme = {
            ...activeTheme,
            items: [...activeTheme.items, name]
        };
        
        setActiveTheme(updatedTheme);
        
        // Also initialize state for this new item
        const isConsistency = activeTheme.id === 'consistency';
        const targetSetter = isConsistency ? setConsistencyImages : setGeneratedImages;
        targetSetter(prev => ({ ...prev, [name]: { status: 'idle' } }));
    };


    // --- RENDER HELPERS ---

    const renderHeader = () => (
        <div className="fixed top-0 left-0 right-0 z-50 bg-neutral-950/90 backdrop-blur-md border-b border-white/10 shadow-xl transition-all duration-300">
            {/* Toggle Tab */}
            <div 
                className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 w-12 h-6 bg-neutral-900 rounded-b-lg flex items-center justify-center cursor-pointer border-b border-r border-l border-white/10"
                onClick={() => setIsHeaderExpanded(!isHeaderExpanded)}
            >
                <motion.div animate={{ rotate: isHeaderExpanded ? 180 : 0 }}>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </motion.div>
            </div>

            <AnimatePresence>
                {isHeaderExpanded && (
                    <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="p-4 flex flex-col gap-2">
                             {/* Top Row: Title, Pickers, Actions */}
                             <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-4">
                                    <h3 className="text-white/80 font-permanent-marker text-sm uppercase tracking-widest mr-2">Input Source Studio</h3>
                                    
                                    {/* Inline Sliders - Only show if consistency not started */}
                                    <AnimatePresence>
                                        {!consistencyGenerationStarted && (
                                            <motion.div 
                                                initial={{ opacity: 0, scale: 0.9 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={{ opacity: 0, width: 0 }}
                                                className="flex gap-4 items-center bg-black/40 rounded-lg p-2 border border-white/10"
                                            >
                                                {/* Active Toggle */}
                                                <button 
                                                    onClick={() => setIsBioStatsActive(!isBioStatsActive)}
                                                    className={`p-2 rounded-full transition-colors ${isBioStatsActive ? 'bg-green-500 text-white' : 'bg-neutral-800 text-neutral-500'}`}
                                                    title={isBioStatsActive ? "Stats Active" : "Stats Inactive"}
                                                >
                                                    <Icons.Check />
                                                </button>
                                                
                                                <div className="flex gap-2">
                                                    <BioSlider label="Age" value={subjectAge} min={1} max={90} onChange={setSubjectAge} unit="y" isActive={isBioStatsActive} />
                                                    <div className="w-px h-8 bg-white/10 self-center"></div>
                                                    <BioSlider label="Height" value={subjectHeight} min={50} max={220} onChange={setSubjectHeight} unit="cm" isActive={isBioStatsActive} />
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>

                                <div className="flex items-center gap-4">
                                    <span className="text-xs text-neutral-500 font-mono hidden sm:inline">{selectedInputImages.size} selected</span>
                                    
                                    {/* Folder Icon to Open Consistency Album */}
                                    <button 
                                        onClick={() => handleThemeEnter(CONSISTENCY_THEME)}
                                        className="text-neutral-500 hover:text-white transition-colors"
                                        title="Open Consistency Album"
                                    >
                                        <Icons.FolderOpen />
                                    </button>

                                    {/* Trash Icon */}
                                    <button 
                                        onClick={() => setSelectedInputImages(new Set())}
                                        className="text-neutral-500 hover:text-red-400 transition-colors"
                                        title="Clear Selection"
                                    >
                                        <Icons.Trash />
                                    </button>
                                </div>
                            </div>
                            
                            {/* Bottom Row: Horizontal Scroll of Items */}
                            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide items-center min-h-[160px]">
                                {/* Minimal Upload Icon */}
                                <label className="flex-shrink-0 w-24 h-24 bg-neutral-800 rounded-full border border-neutral-700 flex items-center justify-center cursor-pointer hover:bg-neutral-700 hover:border-white transition-colors group">
                                     <Icons.Plus />
                                    <input type="file" multiple className="hidden" accept="image/png, image/jpeg, image/webp" onChange={handleImageUpload} />
                                </label>

                                {/* Raw Uploads - DOUBLE SIZE */}
                                {uploadedImages.map((img, idx) => (
                                    <div 
                                        key={`raw-${idx}`} 
                                        className={`flex-shrink-0 w-32 h-40 relative cursor-pointer group rounded-md overflow-hidden border-2 transition-all ${selectedInputImages.has(img.url) ? 'border-green-500 ring-2 ring-green-500/50' : 'border-transparent hover:border-white/50'}`}
                                        onClick={() => toggleImageSelection(img.url)}
                                    >
                                        <img src={img.url} alt={`upload-${idx}`} className="w-full h-full object-cover" />
                                        {selectedInputImages.has(img.url) && (
                                            <div className="absolute top-1 right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                                                <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                            </div>
                                        )}
                                    </div>
                                ))}

                                {/* Divider */}
                                <div className="w-px h-24 bg-white/20 mx-2"></div>

                                {/* Consistency Logic */}
                                <div className="flex items-center gap-4">
                                    {/* Generate Button Card - DOUBLE SIZE */}
                                    {!consistencyGenerationStarted && (
                                        <div 
                                            className={`flex-shrink-0 w-32 h-40 ${CONSISTENCY_THEME.gradientClass} rounded-md relative cursor-pointer group shadow-lg flex items-center justify-center p-4 text-center transform transition-transform hover:scale-105 border-2 border-transparent`}
                                            onClick={generateConsistencyBackground}
                                        >
                                            <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors"></div>
                                            <span className="relative z-10 text-white font-permanent-marker text-sm leading-tight">
                                                Generate<br/>Consistency<br/>Poses
                                            </span>
                                        </div>
                                    )}

                                    {/* Generated Consistency Images - DOUBLE SIZE */}
                                    {Object.entries(consistencyImages).map(([label, img]) => (
                                        (img.status === 'done' && img.url) || img.status === 'pending' ? (
                                            <div 
                                                key={`cons-${label}`} 
                                                className={`flex-shrink-0 w-32 h-40 relative cursor-pointer group rounded-md overflow-hidden border-2 transition-all ${img.status === 'done' && img.url && selectedInputImages.has(img.url) ? 'border-green-500 ring-2 ring-green-500/50' : 'border-neutral-700 hover:border-white/50'}`}
                                                onClick={() => img.status === 'done' && img.url ? toggleImageSelection(img.url) : null}
                                            >
                                                {img.status === 'done' && img.url ? (
                                                    <img src={img.url} alt={label} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full bg-neutral-800 flex items-center justify-center">
                                                        <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                                                    </div>
                                                )}
                                                
                                                <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-1">
                                                    <p className="text-[10px] text-white text-center truncate">{label}</p>
                                                </div>
                                                 {img.status === 'done' && img.url && selectedInputImages.has(img.url) && (
                                                    <div className="absolute top-1 right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                                                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                                    </div>
                                                )}
                                            </div>
                                        ) : null
                                    ))}
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );

    return (
        <main 
            className={`bg-neutral-950 text-neutral-200 w-full flex flex-col items-center justify-center p-4 relative selection:bg-yellow-400 selection:text-black ${
                appState === 'idle' ? 'h-screen overflow-hidden' : 'min-h-screen pb-32 pt-24'
            }`}
            onClick={handleBackgroundClick}
        >
            <InteractiveBackground />
            
            {/* Full Screen Modal */}
            <AnimatePresence>
                {fullScreenImage && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4 cursor-zoom-out"
                        onClick={() => setFullScreenImage(null)}
                    >
                        <motion.img 
                            initial={{ scale: 0.9 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0.9 }}
                            src={fullScreenImage} 
                            alt="Full screen view" 
                            className="max-w-full max-h-full object-contain shadow-2xl rounded-sm"
                            onClick={(e) => e.stopPropagation()} 
                        />
                        <button 
                            className="absolute top-4 right-4 text-white hover:text-gray-300"
                            onClick={() => setFullScreenImage(null)}
                        >
                             <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {renderHeader()}
            
            <div className="z-10 flex flex-col items-center justify-center w-full h-full flex-1 min-h-0">
                <div className="text-center mb-12 mt-10 relative">
                    <h1 className="text-7xl md:text-9xl font-cinzel font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-white/50 tracking-tighter drop-shadow-2xl">
                        HIVA
                    </h1>
                    <p className="font-permanent-marker text-white/60 mt-4 text-2xl tracking-widest uppercase">
                        {activeTheme ? activeTheme.description : "The Gallery of You"}
                    </p>
                </div>

                {appState === 'idle' && (
                     <div className="relative flex flex-col items-center justify-center w-full min-h-[400px]">
                        {/* Ghost polaroids for intro animation */}
                        {GHOST_POLAROIDS_CONFIG.map((config, index) => (
                             <motion.div
                                key={index}
                                className="absolute w-72 h-[24rem] rounded-xl p-4 bg-white/5 border border-white/10 backdrop-blur-sm"
                                initial={config.initial}
                                animate={{
                                    x: "0%", y: "0%", rotate: (index * 7 % 30) - 15, // Deterministic random-like rotation
                                    scale: 0,
                                    opacity: 0,
                                }}
                                transition={{
                                    ...config.transition,
                                    ease: "circOut",
                                    duration: 2.5,
                                }}
                            />
                        ))}
                        <motion.div
                             initial={{ opacity: 0, scale: 0.9, y: 50 }}
                             animate={{ opacity: 1, scale: 1, y: 0 }}
                             transition={{ delay: 1.5, duration: 1, type: 'spring' }}
                             className="flex flex-col items-center relative z-20"
                        >
                            <label htmlFor="file-upload" className="cursor-pointer group relative">
                                <div className="w-72 max-h-[320px] h-[40vh] bg-white/10 backdrop-blur-md border border-white/20 rounded-xl flex flex-col items-center justify-center p-6 transition-all duration-500 group-hover:scale-105 group-hover:bg-white/20 shadow-[0_0_50px_rgba(0,0,0,0.5)] group-hover:shadow-[0_0_80px_rgba(255,255,255,0.1)]">
                                    <div className="w-20 h-20 rounded-full bg-white/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 4v16m8-8H4" />
                                        </svg>
                                    </div>
                                    <span className="font-cinzel text-lg text-white tracking-widest">START CREATION</span>
                                    <span className="text-xs text-white/50 mt-2 font-mono">UPLOAD REFERENCE PHOTOS</span>
                                </div>
                            </label>
                            <input id="file-upload" type="file" multiple className="hidden" accept="image/png, image/jpeg, image/webp" onChange={handleImageUpload} />
                        </motion.div>
                    </div>
                )}

                {/* Main Content Area */}
                {(appState === 'image-uploaded' || appState === 'generating' || appState === 'results-shown') && (
                    <div className="flex flex-col items-center gap-8 w-full max-w-6xl animate-in fade-in duration-700">
                        
                         {!activeTheme && (
                            <>
                                <h2 className="text-2xl font-cinzel text-white/50 mb-8 tracking-[0.2em] border-b border-white/10 pb-4">SELECT AN ALBUM</h2>
                                
                                {/* Floating Control Dock for Selection Page */}
                                <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-black/60 backdrop-blur-xl p-2 rounded-2xl border border-white/10 shadow-2xl">
                                    <button 
                                        onClick={handleCreateNewAlbum}
                                        className="p-3 text-yellow-400 hover:text-yellow-200 hover:bg-white/10 rounded-xl transition-all flex items-center gap-2"
                                        title="Create Custom Album"
                                    >
                                        <Icons.Plus />
                                        <span className="text-sm font-bold font-mono px-2">NEW ALBUM</span>
                                    </button>
                                </div>

                                {/* Theme Selection - Styled as Floating Polaroids */}
                                <div className="flex flex-wrap justify-center gap-10 w-full px-4 perspective-1000">
                                    {/* Create Custom Card First */}
                                    <PolaroidCard
                                        key="create-custom"
                                        caption="Create Custom Album"
                                        status="static"
                                        onClick={handleCreateNewAlbum}
                                        isMobile={isMobile}
                                        customContent={
                                            <div className="w-full h-full bg-neutral-900 relative overflow-hidden group-hover:bg-neutral-800 transition-colors duration-500 flex flex-col items-center justify-center group">
                                                <div className="w-20 h-20 rounded-full border-2 border-white/20 flex items-center justify-center mb-4 group-hover:scale-110 group-hover:border-white/50 transition-all">
                                                     <Icons.Plus />
                                                </div>
                                                <p className="text-white font-mono text-sm tracking-widest uppercase text-center">
                                                    YOUR IDEA
                                                </p>
                                            </div>
                                        }
                                    />

                                    {[...themes, ...customThemes].map((theme) => (
                                        <PolaroidCard
                                            key={theme.id}
                                            caption={theme.title}
                                            status="static"
                                            // onDoubleClick to enter album view
                                            onDoubleClick={() => handleThemeEnter(theme)}
                                            onBatchDownload={() => handleBatchDownload(theme)}
                                            onBatchGenerate={() => handleBatchGenerate(theme)}
                                            isMobile={isMobile}
                                            customContent={
                                                theme.coverImage ? (
                                                    <div className="w-full h-full relative group-hover:scale-105 transition-transform duration-500">
                                                        <img src={theme.coverImage} alt={theme.title} className="w-full h-full object-cover" />
                                                        
                                                        {/* Movie Poster Overlay */}
                                                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-90"></div>
                                                        
                                                        <div className="absolute bottom-0 w-full p-4 flex flex-col items-center text-center">
                                                            {/* Tagline */}
                                                            {theme.tagline && (
                                                                <p className="text-[10px] tracking-[0.2em] uppercase text-neutral-300 mb-1 font-sans">
                                                                    {theme.tagline}
                                                                </p>
                                                            )}
                                                            
                                                            {/* Movie Title */}
                                                            <h3 className="font-cinzel text-3xl text-white leading-none mb-3 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                                                                {theme.title}
                                                            </h3>
                                                            
                                                            {/* Billing Block Style Credit */}
                                                            <div className="flex justify-center gap-2 opacity-60">
                                                                <p className="text-[6px] text-neutral-400 font-mono tracking-tighter leading-tight">
                                                                    STARRING YOU  DIRECTED BY AI  PRODUCED BY GEMINI
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className={`w-full h-full ${theme.gradientClass} relative overflow-hidden group-hover:scale-110 transition-transform duration-500`}>
                                                        <div className="absolute inset-0 flex items-center justify-center p-4 pointer-events-none">
                                                            <p className="text-white font-caveat text-xl sm:text-2xl text-center leading-tight drop-shadow-md">
                                                                {theme.description}
                                                            </p>
                                                        </div>
                                                    </div>
                                                )
                                            }
                                        />
                                    ))}
                                </div>
                            </>
                         )}

                        {activeTheme && (
                            <>
                                <div className="relative w-full w-full max-w-6xl mx-auto" ref={dragAreaRef}>
                                    {/* Floating Control Dock */}
                                    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-black/60 backdrop-blur-xl p-2 rounded-2xl border border-white/10 shadow-2xl">
                                        <button 
                                            onClick={handleBackToThemes}
                                            className="p-3 text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-all"
                                            title="Back to Albums"
                                        >
                                            <Icons.Home />
                                        </button>
                                        
                                        {/* New Add Card Button inside Album */}
                                        {activeTheme.id.startsWith('custom-') && (
                                             <>
                                                <div className="w-px h-8 bg-white/10 mx-1"></div>
                                                <button 
                                                    onClick={handleAddCard}
                                                    className="p-3 text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-all"
                                                    title="Add New Card"
                                                >
                                                    <Icons.Plus />
                                                </button>
                                             </>
                                        )}

                                        <div className="w-px h-8 bg-white/10 mx-1"></div>
                                        <button 
                                            onClick={handleArrangeGrid}
                                            className="p-3 text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-all"
                                            title="Auto Arrange Grid"
                                        >
                                            <Icons.Grid />
                                        </button>
                                        <button 
                                            onClick={() => handleBatchGenerate(activeTheme)}
                                            className="p-3 text-yellow-400 hover:text-yellow-200 hover:bg-white/10 rounded-xl transition-all"
                                            title="Batch Generate All"
                                            disabled={isLoading}
                                        >
                                            {isLoading ? <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" /> : <Icons.Magic />}
                                        </button>
                                        <button 
                                            onClick={handleDownloadAlbum}
                                            className="p-3 text-green-400 hover:text-green-300 hover:bg-white/10 rounded-xl transition-all"
                                            title="Download Collage"
                                            disabled={isDownloading}
                                        >
                                            <Icons.Download />
                                        </button>
                                    </div>

                                    {/* Render Cards - Defined here to ensure stable render structure */}
                                    {(() => {
                                        const targetState = activeTheme.id === 'consistency' ? consistencyImages : generatedImages;
                                        let itemsToRender: string[] = activeTheme.items;
                                        let uploadedItemsToRender: UploadedImage[] = [];
                                        if (activeTheme.id === 'consistency') {
                                            uploadedItemsToRender = uploadedImages;
                                        }
                                        const allItemsCount = uploadedItemsToRender.length + itemsToRender.length;
                                        const { positions: layout, totalHeight } = calculateLayout(allItemsCount, isMobile); // Calculated directly in render to ensure sync

                                        return (
                                            <div style={{ height: totalHeight }} className="relative w-full">
                                                {uploadedItemsToRender.map((img, idx) => {
                                                    const style = layout[idx] || { top: 0, left: 0, rotate: 0 };
                                                    let zIndex = idx;
                                                    if (zIndexMap[img.id]) zIndex = zIndexMap[img.id];
                                                    if (flippedCardId === img.id) zIndex += 1000;

                                                    return (
                                                        <PolaroidCard 
                                                            key={img.id}
                                                            imageUrl={img.url}
                                                            caption={img.description || "Source Image"}
                                                            status="done"
                                                            onShake={() => handleRegenUploaded(img.id)}
                                                            onExpand={handleExpandItem}
                                                            prompt={customPrompts[img.id] || img.description || "Reimagine this person..."}
                                                            onPromptChange={(val) => updateCustomPrompt(img.id, val)}
                                                            isMobile={isMobile}
                                                            style={{ 
                                                                position: 'absolute',
                                                                top: style.top, 
                                                                left: style.left,
                                                                zIndex: zIndex
                                                            }}
                                                            initial={{ opacity: 0, scale: 0.5, y: 100, rotate: 0 }}
                                                            animate={{ 
                                                                opacity: 1, 
                                                                scale: 1, 
                                                                y: 0,
                                                                rotate: style.rotate
                                                            }}
                                                            isFlipped={flippedCardId === img.id}
                                                            onClick={() => handleFlipCard(img.id)}
                                                            dragConstraintsRef={dragAreaRef}
                                                            onDragStart={() => bringToFront(img.id)}
                                                        />
                                                    );
                                                })}

                                                {itemsToRender.map((itemLabel, idx) => {
                                                    const imgData = targetState[itemLabel];
                                                    const adjustedIndex = idx + uploadedItemsToRender.length;
                                                    const style = layout[adjustedIndex] || { top: 0, left: 0, rotate: 0 };
                                                    
                                                    let zIndex = adjustedIndex;
                                                    if (zIndexMap[itemLabel]) zIndex = zIndexMap[itemLabel];
                                                    if (flippedCardId === itemLabel) zIndex += 1000;

                                                    let defaultPrompt = activeTheme.getPrompt(itemLabel);
                                                    if (activeTheme.id === META_GALLERY_THEME_ID) {
                                                         const targetTheme = themes.find(t => t.id === itemLabel);
                                                         if (targetTheme) defaultPrompt = activeTheme.getPrompt(itemLabel);
                                                    }

                                                    return (
                                                        <PolaroidCard 
                                                            key={itemLabel}
                                                            imageUrl={imgData?.url}
                                                            caption={activeTheme.id === META_GALLERY_THEME_ID ? (themes.find(t => t.id === itemLabel)?.title || itemLabel) : itemLabel}
                                                            status={imgData?.status || 'idle'}
                                                            error={imgData?.error}
                                                            onGenerate={() => handleGenerateItem(itemLabel)}
                                                            onShake={() => handleRegenerateItem(itemLabel)}
                                                            onDownload={() => handleDownloadIndividualImage(itemLabel)}
                                                            onCompressDownload={() => handleCompressDownload(itemLabel)}
                                                            onExpand={handleExpandItem}
                                                            prompt={customPrompts[itemLabel] || defaultPrompt}
                                                            onPromptChange={(val) => updateCustomPrompt(itemLabel, val)}
                                                            isMobile={isMobile}
                                                            style={{ 
                                                                position: 'absolute',
                                                                top: style.top, 
                                                                left: style.left,
                                                                zIndex: zIndex
                                                            }}
                                                            initial={{ opacity: 0, scale: 0.5, y: 100, rotate: 0 }}
                                                            animate={{ 
                                                                opacity: 1, 
                                                                scale: 1, 
                                                                y: 0,
                                                                rotate: style.rotate
                                                            }}
                                                            isFlipped={flippedCardId === itemLabel}
                                                            onClick={() => handleFlipCard(itemLabel)}
                                                            dragConstraintsRef={dragAreaRef}
                                                            onDragStart={() => bringToFront(itemLabel)}
                                                        />
                                                    );
                                                })}
                                            </div>
                                        );
                                    })()}
                                </div>
                            </>
                        )}
                    </div>
                )}
                
                {appState !== 'results-shown' && <Footer />}
            </div>
        </main>
    );
}

export default App;