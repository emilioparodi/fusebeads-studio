import { BeadColor, PixelData, TemplateConfig } from '../types';
import { PERLER_PALETTE } from '../constants';

// Convert Hex to RGB
const hexToRgb = (hex: string): { r: number; g: number; b: number } => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : { r: 0, g: 0, b: 0 };
};

// Calculate color distance (Euclidean, simple)
const getColorDistance = (c1: { r: number; g: number; b: number }, c2: { r: number; g: number; b: number }) => {
  return Math.sqrt(
    Math.pow(c1.r - c2.r, 2) + Math.pow(c1.g - c2.g, 2) + Math.pow(c1.b - c2.b, 2)
  );
};

// Find nearest color from palette
const findNearestColor = (r: number, g: number, b: number, palette: BeadColor[]): BeadColor => {
  let minDistance = Infinity;
  let nearest = palette[0];

  for (const color of palette) {
    const rgb = hexToRgb(color.hex);
    const distance = getColorDistance({ r, g, b }, rgb);
    if (distance < minDistance) {
      minDistance = distance;
      nearest = color;
    }
  }
  return nearest;
};

export const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
};

export const processImageToBeads = async (
  imageSrc: string,
  config: TemplateConfig
): Promise<{ grid: PixelData[][]; width: number; height: number }> => {
  const img = await loadImage(imageSrc);
  
  // Calculate dimensions based on aspect ratio
  const aspectRatio = img.width / img.height;
  const gridWidth = config.width;
  const gridHeight = Math.round(gridWidth / aspectRatio);

  const canvas = document.createElement('canvas');
  canvas.width = gridWidth;
  canvas.height = gridHeight;
  const ctx = canvas.getContext('2d');

  if (!ctx) throw new Error('Could not get canvas context');

  // Draw image resized
  ctx.drawImage(img, 0, 0, gridWidth, gridHeight);

  // Get raw pixel data
  const imageData = ctx.getImageData(0, 0, gridWidth, gridHeight);
  const data = imageData.data;
  const grid: PixelData[][] = [];

  // Simple contrast/brightness adjustment pre-calculation could go here
  // But for now we stick to direct mapping

  for (let y = 0; y < gridHeight; y++) {
    const row: PixelData[] = [];
    for (let x = 0; x < gridWidth; x++) {
      const i = (y * gridWidth + x) * 4;
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];
      // const a = data[i + 3]; // Ignore alpha for now, assume white background or handle later

      // Apply simple brightness/contrast
      // (Simplified logic: contrast expands range from 128, brightness shifts value)
      if (config.contrast !== 0) {
        const factor = (259 * (config.contrast * 255 + 255)) / (255 * (259 - config.contrast * 255));
        r = factor * (r - 128) + 128;
        g = factor * (g - 128) + 128;
        b = factor * (b - 128) + 128;
      }
      
      if (config.brightness !== 0) {
        r += config.brightness * 255;
        g += config.brightness * 255;
        b += config.brightness * 255;
      }
      
      // Clamp
      r = Math.min(255, Math.max(0, r));
      g = Math.min(255, Math.max(0, g));
      b = Math.min(255, Math.max(0, b));

      const match = findNearestColor(r, g, b, PERLER_PALETTE);
      row.push({ x, y, color: match });
    }
    grid.push(row);
  }

  return { grid, width: gridWidth, height: gridHeight };
};

export const generatePreviewImage = (grid: PixelData[][], pixelSize: number = 10): string => {
    if(grid.length === 0) return '';
    const height = grid.length;
    const width = grid[0].length;
    
    const canvas = document.createElement('canvas');
    canvas.width = width * pixelSize;
    canvas.height = height * pixelSize;
    const ctx = canvas.getContext('2d');
    if(!ctx) return '';

    for(let y=0; y<height; y++) {
        for(let x=0; x<width; x++) {
            const pixel = grid[y][x];
            ctx.fillStyle = pixel.color.hex;
            ctx.beginPath();
            ctx.arc(
                x * pixelSize + pixelSize / 2, 
                y * pixelSize + pixelSize / 2, 
                pixelSize / 2 - 1, 
                0, 
                Math.PI * 2
            );
            ctx.fill();
        }
    }
    return canvas.toDataURL();
}
