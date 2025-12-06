import React, { useState, useEffect, useCallback } from 'react';
import { PixelData, TemplateConfig, LoadingState, BeadColor } from './types';
import { INITIAL_CONFIG, PERLER_PALETTE } from './constants';
import { processImageToBeads, generatePreviewImage } from './services/imageUtils';
import { generatePixelArtImage } from './services/geminiService';
import BeadCanvas from './components/BeadCanvas';

// Lucide Icons
import { Upload, Wand2, Download, Settings2, Grid3X3, Minus, Plus, Palette, RefreshCw, X } from 'lucide-react';

const App: React.FC = () => {
  // State
  const [activeTab, setActiveTab] = useState<'upload' | 'generate'>('upload');
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [grid, setGrid] = useState<PixelData[][]>([]);
  const [config, setConfig] = useState<TemplateConfig>(INITIAL_CONFIG);
  const [loadingState, setLoadingState] = useState<LoadingState>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // View Controls
  const [zoom, setZoom] = useState(1);
  const [showGridLines, setShowGridLines] = useState(true);
  const [highlightColor, setHighlightColor] = useState<string | null>(null);

  // Inventory Calculation
  const inventory = React.useMemo(() => {
    const counts: Record<string, { count: number; color: BeadColor }> = {};
    grid.forEach(row => {
      row.forEach(pixel => {
        if (!counts[pixel.color.id]) {
          counts[pixel.color.id] = { count: 0, color: pixel.color };
        }
        counts[pixel.color.id].count++;
      });
    });
    return Object.values(counts).sort((a, b) => b.count - a.count);
  }, [grid]);

  // Effects
  useEffect(() => {
    if (imageSrc) {
      reprocessImage();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageSrc, config.width, config.brightness, config.contrast]);

  const reprocessImage = async () => {
    if (!imageSrc) return;
    setLoadingState('processing');
    try {
      const result = await processImageToBeads(imageSrc, config);
      setGrid(result.grid);
      setLoadingState('idle');
    } catch (e) {
      console.error(e);
      setErrorMsg("Failed to process image.");
      setLoadingState('error');
    }
  };

  // Handlers
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (typeof event.target?.result === 'string') {
          setImageSrc(event.target.result);
          setErrorMsg(null);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const prompt = formData.get('prompt') as string;
    
    if (!prompt) return;

    setLoadingState('generating');
    setErrorMsg(null);
    try {
      const generatedImage = await generatePixelArtImage(prompt);
      setImageSrc(generatedImage);
      setLoadingState('idle');
    } catch (err) {
      setErrorMsg("Failed to generate image. Please check API key or try again.");
      setLoadingState('error');
    }
  };

  const handleDownload = () => {
    if (grid.length === 0) return;
    const dataUrl = generatePreviewImage(grid, 20); // High res export
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'fusebeads-studio-pattern.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-950 text-slate-200">
      
      {/* Header */}
      <header className="flex-none h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900/50 backdrop-blur-sm z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-gradient-to-br from-fuchsia-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-fuchsia-900/20">
            <Grid3X3 className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
            FuseBeads Studio
          </h1>
        </div>
        <div className="flex gap-4 text-sm font-medium">
            {/* Simple toggle for tabs if on mobile, otherwise always visible */}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex overflow-hidden">
        
        {/* Left Sidebar: Controls & Input */}
        <aside className="w-96 flex-none bg-slate-900 border-r border-slate-800 flex flex-col overflow-y-auto z-20 shadow-xl">
          
          {/* Tabs */}
          <div className="flex p-2 gap-2 border-b border-slate-800 bg-slate-900 sticky top-0 z-10">
            <button
              onClick={() => setActiveTab('upload')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm transition-all ${
                activeTab === 'upload' 
                ? 'bg-slate-800 text-white shadow-sm' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <Upload className="w-4 h-4" /> Upload
            </button>
            <button
              onClick={() => setActiveTab('generate')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm transition-all ${
                activeTab === 'generate' 
                ? 'bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white shadow-md shadow-fuchsia-900/20' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <Wand2 className="w-4 h-4" /> AI Generate
            </button>
          </div>

          <div className="p-6 space-y-8">
            
            {/* Input Section */}
            {activeTab === 'upload' ? (
              <div className="space-y-4 animate-in fade-in slide-in-from-left-4 duration-300">
                <div className="relative group">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className="border-2 border-dashed border-slate-700 rounded-xl p-8 flex flex-col items-center justify-center gap-3 text-slate-400 group-hover:border-fuchsia-500/50 group-hover:bg-slate-800/50 transition-all">
                    <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Upload className="w-6 h-6 text-fuchsia-500" />
                    </div>
                    <div className="text-center">
                        <p className="font-medium text-slate-300">Click to upload</p>
                        <p className="text-xs mt-1">PNG, JPG up to 10MB</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleGenerate} className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Describe your pattern
                  </label>
                  <textarea
                    name="prompt"
                    placeholder="e.g. A cute pixel art fox sitting in a forest, colorful..."
                    className="w-full h-32 bg-slate-800 border-slate-700 rounded-lg p-3 text-sm focus:ring-2 focus:ring-fuchsia-500 focus:border-transparent outline-none resize-none placeholder:text-slate-500"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={loadingState === 'generating'}
                  className="w-full py-3 bg-gradient-to-r from-indigo-600 to-fuchsia-600 hover:from-indigo-500 hover:to-fuchsia-500 text-white rounded-lg font-medium shadow-lg shadow-fuchsia-900/20 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  {loadingState === 'generating' ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" /> Generating...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4" /> Generate Template
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Controls (Only if image is loaded) */}
            {imageSrc && (
              <div className="space-y-6 pt-6 border-t border-slate-800 animate-in fade-in duration-500">
                <div className="flex items-center gap-2 text-fuchsia-400 font-medium">
                    <Settings2 className="w-4 h-4" /> Configuration
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs mb-2">
                        <span className="text-slate-400">Width (Beads)</span>
                        <span className="text-white font-mono">{config.width}</span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="100"
                      value={config.width}
                      onChange={(e) => setConfig({ ...config, width: parseInt(e.target.value) })}
                      className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-fuchsia-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-2">
                        <span className="text-slate-400">Contrast</span>
                        <span className="text-white font-mono">{config.contrast.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      min="-1"
                      max="1"
                      step="0.1"
                      value={config.contrast}
                      onChange={(e) => setConfig({ ...config, contrast: parseFloat(e.target.value) })}
                      className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-fuchsia-500"
                    />
                  </div>

                   <div>
                    <div className="flex justify-between text-xs mb-2">
                        <span className="text-slate-400">Brightness</span>
                        <span className="text-white font-mono">{config.brightness.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      min="-1"
                      max="1"
                      step="0.1"
                      value={config.brightness}
                      onChange={(e) => setConfig({ ...config, brightness: parseFloat(e.target.value) })}
                      className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-fuchsia-500"
                    />
                  </div>
                </div>
              </div>
            )}
            
            {errorMsg && (
              <div className="p-4 bg-red-900/20 border border-red-900/50 rounded-lg text-red-200 text-sm flex gap-2 items-start">
                 <span className="mt-0.5 block w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
                 {errorMsg}
              </div>
            )}
          </div>
        </aside>

        {/* Right Area: Preview & Inventory */}
        <section className="flex-1 flex flex-col bg-slate-950 relative">
          
          {/* Toolbar */}
          <div className="h-12 border-b border-slate-800 bg-slate-900 flex items-center justify-between px-4">
            <div className="flex items-center gap-2">
               <button 
                onClick={() => setZoom(z => Math.max(0.5, z - 0.25))}
                className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white"
                title="Zoom Out"
               >
                 <Minus className="w-4 h-4" />
               </button>
               <span className="text-xs font-mono text-slate-500 w-12 text-center">{Math.round(zoom * 100)}%</span>
               <button 
                onClick={() => setZoom(z => Math.min(3, z + 0.25))}
                className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white"
                title="Zoom In"
               >
                 <Plus className="w-4 h-4" />
               </button>
               <div className="w-px h-4 bg-slate-800 mx-2" />
               <button 
                onClick={() => setShowGridLines(!showGridLines)}
                className={`p-1.5 rounded text-xs font-medium flex gap-1 items-center ${showGridLines ? 'bg-indigo-500/10 text-indigo-400' : 'text-slate-400 hover:text-white'}`}
               >
                 <Grid3X3 className="w-3.5 h-3.5" /> Grid
               </button>
            </div>
            
            <button 
                onClick={handleDownload}
                disabled={grid.length === 0}
                className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <Download className="w-3.5 h-3.5" /> Export PNG
            </button>
          </div>

          <div className="flex-1 flex overflow-hidden">
             
             {/* Canvas Area */}
             <div className="flex-1 relative bg-slate-950 overflow-hidden">
                {loadingState === 'processing' ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-slate-400">
                        <RefreshCw className="w-8 h-8 animate-spin text-fuchsia-500" />
                        <p>Processing beads...</p>
                    </div>
                ) : (
                    <BeadCanvas 
                        grid={grid} 
                        zoom={zoom} 
                        showGridLines={showGridLines}
                        highlightColor={highlightColor}
                    />
                )}
             </div>

             {/* Inventory Panel */}
             {grid.length > 0 && (
                <div className="w-64 bg-slate-900 border-l border-slate-800 flex flex-col overflow-hidden">
                    <div className="p-3 border-b border-slate-800 bg-slate-900 font-medium text-xs text-slate-400 uppercase tracking-wider flex items-center gap-2">
                        <Palette className="w-3.5 h-3.5" /> Bead Inventory
                    </div>
                    <div className="flex-1 overflow-y-auto p-2 space-y-1">
                        {inventory.map((item) => (
                            <button
                                key={item.color.id}
                                onClick={() => setHighlightColor(highlightColor === item.color.id ? null : item.color.id)}
                                className={`w-full flex items-center gap-3 p-2 rounded-md transition-all ${
                                    highlightColor === item.color.id 
                                    ? 'bg-slate-800 ring-1 ring-fuchsia-500' 
                                    : 'hover:bg-slate-800/50'
                                }`}
                            >
                                <div 
                                    className="w-6 h-6 rounded-full border border-white/10 shadow-sm flex-shrink-0"
                                    style={{ backgroundColor: item.color.hex }}
                                />
                                <div className="flex-1 text-left">
                                    <div className="text-xs font-medium text-slate-200 truncate">{item.color.name}</div>
                                    <div className="text-[10px] text-slate-500">{item.color.id.toUpperCase()}</div>
                                </div>
                                <div className="text-xs font-mono font-semibold text-slate-400 bg-slate-950 px-1.5 py-0.5 rounded">
                                    {item.count}
                                </div>
                            </button>
                        ))}
                    </div>
                    <div className="p-3 border-t border-slate-800 bg-slate-900 text-xs text-center text-slate-500">
                        Total Beads: {inventory.reduce((acc, curr) => acc + curr.count, 0)}
                    </div>
                </div>
             )}
          </div>

        </section>
      </main>
    </div>
  );
};

export default App;