/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { cn } from "../../lib/utils";
import React, { useRef } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  animate,
  useVelocity,
  useAnimationControls,
  PanInfo,
} from "framer-motion";
 
export const DraggableCardBody = ({
  className,
  children,
  dragConstraintsRef,
  onDrag,
  onDragStart,
  onClick,
  style,
  initial,
  animate: parentAnimate,
}: {
  className?: string;
  children?: React.ReactNode;
  dragConstraintsRef?: React.RefObject<HTMLElement>;
  onDrag?: (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => void;
  onDragStart?: (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => void;
  onClick?: () => void;
  style?: any;
  initial?: any;
  animate?: any;
}) => {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const controls = useAnimationControls();
  const isDragging = useRef(false);
 
  const velocityX = useVelocity(mouseX);
  const velocityY = useVelocity(mouseY);
 
  const springConfig = {
    stiffness: 100,
    damping: 20,
    mass: 0.5,
  };
 
  const rotateX = useSpring(
    useTransform(mouseY, [-300, 300], [25, -25]),
    springConfig,
  );
  const rotateY = useSpring(
    useTransform(mouseX, [-300, 300], [-25, 25]),
    springConfig,
  );
 
  const opacity = useSpring(
    useTransform(mouseX, [-300, 0, 300], [0.8, 1, 0.8]),
    springConfig,
  );
 
  const glareOpacity = useSpring(
    useTransform(mouseX, [-300, 0, 300], [0.2, 0, 0.2]),
    springConfig,
  );
 
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    // Don't apply hover effect while dragging
    if (cardRef.current && cardRef.current.style.transform.includes('translate3d')) return;

    const { clientX, clientY } = e;
    const { width, height, left, top } =
      cardRef.current?.getBoundingClientRect() ?? {
        width: 0,
        height: 0,
        left: 0,
        top: 0,
      };
    const centerX = left + width / 2;
    const centerY = top + height / 2;
    const deltaX = clientX - centerX;
    const deltaY = clientY - centerY;
    mouseX.set(deltaX);
    mouseY.set(deltaY);
  };
 
  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };
  
  // Merge the parent animation prop with our internal controls if possible, 
  // or just let parent control layout animations (x/y/scale) and internal control tilt.
  // Actually, we need to be careful not to conflict.
  // The layout animation comes from 'animate' prop (opacity, scale, y).
  // The tilt comes from 'style' (rotateX, rotateY).
  // The drag comes from 'drag' prop.
  
  // We apply parent styles to style prop.
  
  return (
    <motion.div
      ref={cardRef}
      drag
      dragConstraints={dragConstraintsRef}
      onDrag={onDrag}
      onDragStart={(event, info) => {
        isDragging.current = true;
        document.body.style.cursor = "grabbing";
        // Reset rotation on drag start for a smoother experience
        controls.start({
          rotateX: 0,
          rotateY: 0,
          transition: { duration: 0.2 }
        });
        onDragStart?.(event, info);
      }}
      onDragEnd={(event, info) => {
        document.body.style.cursor = "default";
        
        // Use a small timeout to allow click events to fire if it wasn't a significant drag
        setTimeout(() => {
             isDragging.current = false;
        }, 50);

        const currentVelocityX = velocityX.get();
        const currentVelocityY = velocityY.get();
 
        const velocityMagnitude = Math.sqrt(
          currentVelocityX * currentVelocityX +
            currentVelocityY * currentVelocityY,
        );
        const bounce = Math.min(0.8, velocityMagnitude / 1000);
 
        animate(info.point.x, info.point.x + currentVelocityX * 0.3, {
          duration: 0.8,
          // @ts-ignore
          ease: [0.2, 0, 0, 1],
          bounce,
          type: "spring",
          stiffness: 50,
          damping: 15,
          mass: 0.8,
        });
 
        animate(info.point.y, info.point.y + currentVelocityY * 0.3, {
          duration: 0.8,
          // @ts-ignore
          ease: [0.2, 0, 0, 1],
          bounce,
          type: "spring",
          stiffness: 50,
          damping: 15,
          mass: 0.8,
        });
      }}
      onTap={() => {
        if (!isDragging.current && onClick) {
            onClick();
        }
      }}
      style={{
        rotateX,
        rotateY,
        // opacity, // Conflicts with entry animation if not handled carefully. Let's rely on parentAnimate for opacity entry.
        willChange: "transform",
        ...style, // Spread parent styles (top/left/zIndex)
      }}
      // Combine animations: use controls for tilt reset, but respect parent entry animation
      initial={initial}
      animate={parentAnimate || controls} 
      whileHover={{ scale: 1.05, zIndex: 100 }} // Increased z-index on hover
      whileTap={{ scale: 0.98, cursor: 'grabbing' }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn(
        "relative min-h-96 w-80 overflow-hidden rounded-md bg-neutral-100 p-6 shadow-2xl [transform-style:preserve-3d] dark:bg-neutral-900",
        className,
      )}
    >
      {children}
      <motion.div
        style={{
          opacity: glareOpacity,
          background: "radial-gradient(circle at center, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 60%)",
          transform: "translate(-50%, -50%)",
          left: useTransform(mouseX, (v) => `${50 + v * 0.1}%`),
          top: useTransform(mouseY, (v) => `${50 + v * 0.1}%`),
          width: "200%",
          height: "200%",
        }}
        className="pointer-events-none absolute inset-0 select-none"
      />
    </motion.div>
  );
};
 
export const DraggableCardContainer = ({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) => {
  return (
    <div className={cn("flex items-center justify-center [perspective:1000px]", className)}>{children}</div>
  );
};