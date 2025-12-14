/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';

const Footer = () => {
    return (
        <div className="fixed bottom-8 left-8 z-[50] pointer-events-auto">
            <a 
                href="tel:09333988705" 
                className="bg-black/60 backdrop-blur-md px-4 py-3 rounded-full border border-white/10 flex items-center gap-3 shadow-lg hover:bg-white/10 transition-colors group cursor-pointer text-white"
            >
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-400 group-hover:animate-bounce" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                </svg>
                <div className="flex flex-col leading-none">
                    <span className="text-[10px] text-neutral-400 font-mono">SUPPORT</span>
                    <span className="text-xs font-bold tracking-wider">0933 398 8705</span>
                </div>
            </a>
        </div>
    );
};

export default Footer;