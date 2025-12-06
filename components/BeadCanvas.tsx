import React, { useEffect, useRef, useState } from 'react';
import { PixelData, BeadColor } from '../types';

interface BeadCanvasProps {
  grid: PixelData[][];
  zoom: number;
  showGridLines: boolean;
  highlightColor?: string | null;
}

const BeadCanvas: React.FC<BeadCanvasProps> = ({ grid, zoom, showGridLines, highlightColor }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleResize = () => {
        if (containerRef.current) {
            setContainerSize({
                w: containerRef.current.offsetWidth,
                h: containerRef.current.offsetHeight
            });
        }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || grid.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rows = grid.length;
    const cols = grid[0].length;
    
    // Calculate bead size based on zoom
    // Base size 10px per bead
    const beadSize = Math.max(2, 10 * zoom);

    canvas.width = cols * beadSize;
    canvas.height = rows * beadSize;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Beads
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const bead = grid[y][x];
        const isHighlighted = highlightColor ? bead.color.id === highlightColor : true;
        
        ctx.fillStyle = bead.color.hex;
        
        if (!isHighlighted) {
            ctx.globalAlpha = 0.2;
        } else {
            ctx.globalAlpha = 1.0;
        }

        const cx = x * beadSize + beadSize / 2;
        const cy = y * beadSize + beadSize / 2;
        const r = (beadSize / 2) * 0.85; // slightly smaller than cell for gap

        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw pegboard-like shadow/highlight for depth effect
        if (isHighlighted && beadSize > 5) {
            ctx.fillStyle = 'rgba(255,255,255,0.3)';
            ctx.beginPath();
            ctx.arc(cx - r*0.3, cy - r*0.3, r*0.2, 0, Math.PI * 2);
            ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1.0;

    // Draw Grid Lines
    if (showGridLines && beadSize > 4) {
      ctx.strokeStyle = 'rgba(0,0,0,0.1)';
      ctx.lineWidth = 1;
      
      // Minor lines every bead
      ctx.beginPath();
      for (let x = 0; x <= cols; x++) {
        ctx.moveTo(x * beadSize, 0);
        ctx.lineTo(x * beadSize, canvas.height);
      }
      for (let y = 0; y <= rows; y++) {
        ctx.moveTo(0, y * beadSize);
        ctx.lineTo(canvas.width, y * beadSize);
      }
      ctx.stroke();

      // Major lines every 10 beads (standard pegboard size usually 29x29 or connected boards)
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= cols; x += 10) {
        ctx.moveTo(x * beadSize, 0);
        ctx.lineTo(x * beadSize, canvas.height);
      }
      for (let y = 0; y <= rows; y += 10) {
        ctx.moveTo(0, y * beadSize);
        ctx.lineTo(canvas.width, y * beadSize);
      }
      ctx.stroke();
    }

  }, [grid, zoom, showGridLines, highlightColor]);

  if (grid.length === 0) {
    return (
      <div className="flex items-center justify-center h-full w-full text-slate-500 bg-slate-900 rounded-lg border-2 border-dashed border-slate-700">
        <p>No pattern loaded</p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="w-full h-full overflow-auto bg-slate-900 rounded-lg shadow-inner p-4 flex justify-center items-start">
      <canvas ref={canvasRef} className="rounded shadow-lg bg-white/5" />
    </div>
  );
};

export default BeadCanvas;
