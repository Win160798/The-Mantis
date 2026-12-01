import React, { useLayoutEffect, useRef, useState } from 'react';

export const HalcyWordmark: React.FC<{ className?: string }> = ({ className = 'h-5 w-auto' }) => {
  const textRef = useRef<SVGTextElement>(null);
  const [vbWidth, setVbWidth] = useState(560);

  useLayoutEffect(() => {
    const updateBox = () => {
      if (!textRef.current) return;
      try {
        const bbox = textRef.current.getBBox();
        if (bbox.width > 10) {
          setVbWidth(Math.ceil(bbox.x + bbox.width + 6));
        }
      } catch {
        // ignore if not rendered
      }
    };
    updateBox();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateBox).catch(() => {});
    }
  }, []);

  return (
    <svg
      viewBox={`0 0 ${vbWidth} 96`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="The Mantis"
    >
      <text
        ref={textRef}
        x="0"
        y="73"
        fill="currentColor"
        className="halcy-display"
        style={{ fontSize: '94px' }}
      >
        The Mantis
      </text>
    </svg>
  );
};
