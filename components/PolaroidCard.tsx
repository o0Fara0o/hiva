/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useRef } from 'react';
import { DraggableCardContainer, DraggableCardBody } from './ui/draggable-card';
import { cn } from '../lib/utils';
import type { PanInfo } from 'framer-motion';
import { motion, AnimatePresence } from 'framer-motion';

export type ImageStatus = 'idle' | 'pending' | 'done' | 'error' | 'static';

interface PolaroidCardProps {
    imageUrl?: string;
    caption: string;
    status: ImageStatus;
    error?: string;
    dragConstraintsRef?: React.RefObject<HTMLElement>;
    onShake?: (caption: string) => void;
    onDownload?: (caption: string) => void;
    onCompressDownload?: (caption: string) => void;
    onGenerate?: (caption: string) => void;
    onExpand?: (imageUrl: string) => void;
    onClick?: () => void;
    onDoubleClick?: () => void;
    isMobile?: boolean;
    customContent?: React.ReactNode;
    isSelected?: boolean;
    isFlipped?: boolean;
    prompt?: string;
    onPromptChange?: (newPrompt: string) => void;
    onBatchDownload?: () => void; // specific for album cover
    onBatchGenerate?: () => void; // specific for album cover
    style?: any;
    initial?: any;
    animate?: any;
    onDragStart?: () => void;
}

const LoadingSpinner = () => (
    <div className="flex flex-col items-center justify-center h-full gap-2">
        <svg className="animate-spin h-8 w-8 text-neutral-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <span className="text-xs font-mono text-neutral-500 animate-pulse">DEVELOPING...</span>
    </div>
);

const ErrorDisplay = () => (
    <div className="flex flex-col items-center justify-center h-full text-red-400 p-2 text-center">
         <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="text-xs font-mono">Generation Failed</span>
    </div>
);

const IdlePlaceholder = ({ onGenerate }: { onGenerate?: () => void }) => (
    <div className="flex flex-col items-center justify-center h-full text-neutral-400 group-hover:text-neutral-600 transition-colors duration-300">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        {onGenerate && (
             <button 
                onClick={(e) => { e.stopPropagation(); onGenerate(); }}
                className="px-4 py-2 bg-neutral-800 text-white text-xs font-bold rounded-full hover:bg-neutral-700 transition-colors shadow-sm"
            >
                GENERATE
            </button>
        )}
    </div>
);

const UploadPlaceholder = () => (
    <div className="flex flex-col items-center justify-center h-full text-neutral-500 group-hover:text-neutral-300 transition-colors duration-300">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <span className="font-permanent-marker text-xl">Upload Photo</span>
    </div>
);

const PolaroidCard: React.FC<PolaroidCardProps> = ({ 
    imageUrl, 
    caption, 
    status, 
    error, 
    dragConstraintsRef, 
    onShake, 
    onDownload, 
    onCompressDownload,
    onGenerate,
    onExpand,
    onClick, 
    onDoubleClick,
    isMobile,
    customContent,
    isSelected,
    isFlipped = false,
    prompt,
    onPromptChange,
    onBatchDownload,
    onBatchGenerate,
    style,
    initial,
    animate,
    onDragStart
}) => {
    const [isDeveloped, setIsDeveloped] = useState(false);
    const [isImageLoaded, setIsImageLoaded] = useState(false);
    const lastShakeTime = useRef(0);
    const lastVelocity = useRef({ x: 0, y: 0 });

    useEffect(() => {
        if (status === 'pending' || status === 'idle') {
            setIsDeveloped(false);
            setIsImageLoaded(false);
        }
        if (status === 'done' && imageUrl) {
            setIsDeveloped(false);
            setIsImageLoaded(false);
        }
        if (status === 'static') {
             setIsDeveloped(true);
             setIsImageLoaded(true);
        }
    }, [imageUrl, status]);

    useEffect(() => {
        if (isImageLoaded) {
            const timer = setTimeout(() => {
                setIsDeveloped(true);
            }, 200); 
            return () => clearTimeout(timer);
        }
    }, [isImageLoaded]);

    const handleDragStart = (e: any, info: any) => {
        lastVelocity.current = { x: 0, y: 0 };
        onDragStart?.();
    };

    const handleDrag = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
        if (!onShake || isMobile) return;
        const velocityThreshold = 1000; // Lower threshold for easier trigger
        const shakeCooldown = 1500;
        const { x, y } = info.velocity;
        const { x: prevX, y: prevY } = lastVelocity.current;
        const now = Date.now();
        const magnitude = Math.sqrt(x * x + y * y);
        // Check for direction change to simulate shake
        const dotProduct = (x * prevX) + (y * prevY);

        if (magnitude > velocityThreshold && dotProduct < 0 && (now - lastShakeTime.current > shakeCooldown)) {
            lastShakeTime.current = now;
            onShake(caption);
        }
        lastVelocity.current = { x, y };
    };

    const FrontFace = (
        <div className="w-full h-full bg-neutral-900 shadow-inner flex flex-col relative overflow-hidden group [backface-visibility:hidden]">
            {status === 'pending' && <LoadingSpinner />}
            {status === 'error' && <ErrorDisplay />}
            {status === 'idle' && !customContent && <IdlePlaceholder onGenerate={onGenerate ? () => onGenerate(caption) : undefined} />}
            
            {status === 'static' && customContent && (
                <div className="w-full h-full relative">
                    {customContent}
                    
                    {/* Batch Generate Button - Top Left */}
                    {onBatchGenerate && (
                        <div className="absolute top-2 left-2 z-30 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                            <button
                                onClick={(e) => { e.stopPropagation(); onBatchGenerate(); }}
                                className="p-2 bg-yellow-400 text-black rounded-full shadow-lg hover:bg-yellow-300 hover:scale-110 transition-all border border-black/10"
                                title="Batch Generate"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                            </button>
                        </div>
                    )}

                    {/* Batch Download Button - Top Right */}
                    {onBatchDownload && (
                        <div className="absolute top-2 right-2 z-30 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                            <button
                                onClick={(e) => { e.stopPropagation(); onBatchDownload(); }}
                                className="p-2 bg-white text-black rounded-full shadow-lg hover:bg-neutral-100 hover:scale-110 transition-all border border-black/10"
                                title="Batch Download"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                </svg>
                            </button>
                        </div>
                    )}
                </div>
            )}

            {status === 'done' && imageUrl && (
                <>
                    {/* Floating Glass Pill Overlay for Controls */}
                    <AnimatePresence>
                        <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            whileHover={{ opacity: 1, y: 0 }}
                            // On mobile, always visible or use a tap trigger? For now, sticky hover logic works decently on some mobile, 
                            // but let's make it always visible on mobile or fade in on interaction.
                            className={cn(
                                "absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex gap-2 p-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10 shadow-lg transition-all duration-300 opacity-0 group-hover:opacity-100",
                                isMobile && "opacity-100 bottom-2"
                            )}
                        >
                            {onExpand && (
                                <button
                                    onClick={(e) => { e.stopPropagation(); onExpand(imageUrl); }}
                                    className="p-2 text-white/90 hover:text-white hover:bg-white/20 rounded-full transition-colors"
                                    title="View Full Screen"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>
                                </button>
                            )}
                            
                            {onShake && (
                                <button
                                    onClick={(e) => { e.stopPropagation(); onShake(caption); }}
                                    className="p-2 text-yellow-400 hover:text-yellow-200 hover:bg-white/20 rounded-full transition-colors"
                                    title="Regenerate"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.3"/></svg>
                                </button>
                            )}

                            {/* Divider */}
                            {(onDownload || onCompressDownload) && <div className="w-px h-auto bg-white/20 mx-0.5"></div>}

                            {onDownload && (
                                <button
                                    onClick={(e) => { e.stopPropagation(); onDownload(caption); }}
                                    className="p-2 text-white/90 hover:text-green-400 hover:bg-white/20 rounded-full transition-colors flex items-center gap-1"
                                    title="Download HD (Original)"
                                >
                                    <span className="text-[8px] font-bold">HD</span>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                                </button>
                            )}

                            {onCompressDownload && (
                                <button
                                    onClick={(e) => { e.stopPropagation(); onCompressDownload(caption); }}
                                    className="p-2 text-white/90 hover:text-blue-400 hover:bg-white/20 rounded-full transition-colors flex items-center gap-1"
                                    title="Download SD (Compressed)"
                                >
                                    <span className="text-[8px] font-bold">SD</span>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M12 12v9"/><path d="m8 17 4 4 4-4"/></svg>
                                </button>
                            )}
                        </motion.div>
                    </AnimatePresence>

                    {/* Image Layer */}
                    <div className={`absolute inset-0 z-10 bg-[#3a322c] transition-opacity duration-[3500ms] ease-out ${isDeveloped ? 'opacity-0' : 'opacity-100'}`} />
                    <img
                        src={imageUrl}
                        alt={caption}
                        onLoad={() => setIsImageLoaded(true)}
                        className={`w-full h-full object-cover transition-all duration-[4000ms] ease-in-out ${isDeveloped ? 'opacity-100 filter-none' : 'opacity-80 filter sepia(1) contrast(0.8) brightness(0.8)'}`}
                        style={{ opacity: isImageLoaded ? undefined : 0 }}
                    />
                </>
            )}
            
            {status === 'done' && !imageUrl && <UploadPlaceholder />}
            
            {isSelected && (
                <div className="absolute inset-0 z-30 pointer-events-none ring-4 ring-green-500/80 shadow-[0_0_20px_rgba(34,197,94,0.5)]">
                    <div className="absolute top-2 right-2 bg-green-500 rounded-full p-1 shadow-md">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                    </div>
                </div>
            )}
        </div>
    );

    const BackFace = (
        <div className="absolute inset-0 w-full h-full bg-neutral-100 border border-neutral-300 shadow-inner p-4 flex flex-col [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <h4 className="font-permanent-marker text-neutral-800 text-lg mb-2 text-center">Edit Prompt</h4>
            <textarea 
                className="flex-1 w-full bg-white border border-neutral-300 rounded p-2 text-sm text-neutral-800 font-mono resize-none focus:outline-none focus:ring-2 focus:ring-yellow-400"
                value={prompt || ''}
                onChange={(e) => onPromptChange && onPromptChange(e.target.value)}
                onClick={(e) => e.stopPropagation()} 
                placeholder="Enter custom prompt here..."
            />
             <div className="mt-2 text-[10px] text-neutral-500 text-center">
                Changes apply on next generation.
            </div>
        </div>
    );

    // Using a custom cubic-bezier for a more physical "card flip" feel
    // cubic-bezier(0.23, 1, 0.32, 1) is a standard "easeOutQuint" essentially
    const CardContent = (
        <div 
            className="w-full h-full relative [transform-style:preserve-3d] transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]"
            style={{ transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
        >
            {FrontFace}
            {BackFace}
        </div>
    );

    // Wrapper structure to handle aspect ratio and footer
    const CardWrapper = ({ children }: { children: React.ReactNode }) => (
        <div className="flex flex-col h-full w-full">
             <div className="flex-grow w-full relative">
                {children}
             </div>
             <div className="h-12 flex-shrink-0 flex items-center justify-center text-center px-2 bg-white border-t border-neutral-200">
                <p className={cn(
                    "font-permanent-marker text-lg truncate w-full",
                    status === 'done' && imageUrl ? 'text-black' : 'text-neutral-800'
                )}>
                    {caption}
                </p>
            </div>
        </div>
    );

    if (isMobile) {
        return (
            <div 
                className={cn(
                    "bg-white !p-3 flex flex-col items-center justify-start aspect-[3/4] w-80 max-w-full rounded-sm shadow-xl relative transition-transform duration-200",
                    isSelected ? "scale-95 ring-4 ring-green-500" : ""
                )}
                onClick={onClick}
                onDoubleClick={onDoubleClick}
            >
                <CardWrapper>{CardContent}</CardWrapper>
            </div>
        );
    }

    return (
        <DraggableCardContainer>
            <DraggableCardBody 
                className={cn(
                    "bg-white !p-3 flex flex-col items-center justify-start aspect-[3/4] w-80 max-w-full cursor-pointer shadow-2xl",
                    isSelected ? "ring-4 ring-green-500" : ""
                )}
                dragConstraintsRef={dragConstraintsRef}
                onDragStart={handleDragStart}
                onDrag={handleDrag}
                onClick={onClick}
                style={style}
                initial={initial}
                animate={animate}
            >
                 <div className="w-full h-full" onDoubleClick={(e) => { e.stopPropagation(); onDoubleClick && onDoubleClick(); }}>
                    <CardWrapper>{CardContent}</CardWrapper>
                 </div>
            </DraggableCardBody>
        </DraggableCardContainer>
    );
};

export default PolaroidCard;