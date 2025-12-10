import React, { useState, useRef } from 'react';
import { Upload, Music2, Loader2, Play, Pause, AlertCircle, FileAudio } from 'lucide-react';
import { analyzeAudioFile } from './services/geminiService';
import { SongAnalysis } from './types';
import AnalysisResult from './components/AnalysisResult';
import AudioVisualizer from './components/AudioVisualizer';
import { MAX_FILE_SIZE_MB, SUPPORTED_MIME_TYPES } from './constants';

const App: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Processing...");
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<SongAnalysis | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetState = () => {
    setError(null);
    setAnalysis(null);
    setAudioUrl(null);
    setIsPlaying(false);
  };

  const handleFileProcess = async (file: File) => {
    // Validation
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setError(`File too large. Max size is ${MAX_FILE_SIZE_MB}MB.`);
      return;
    }
    if (!SUPPORTED_MIME_TYPES.includes(file.type)) {
      setError("Unsupported file type. Please upload MP3, WAV, or AAC.");
      return;
    }

    resetState();
    setLoading(true);
    setLoadingMessage("Listening to audio file...");

    // Create local URL for playback
    const url = URL.createObjectURL(file);
    setAudioUrl(url);

    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        const base64Data = base64String.split(',')[1];
        
        try {
          const result = await analyzeAudioFile(base64Data, file.type);
          setAnalysis(result);
        } catch (err: any) {
          setError(err.message || "Failed to analyze audio.");
        } finally {
          setLoading(false);
        }
      };
    } catch (err) {
      setError("Error reading file.");
      setLoading(false);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) handleFileProcess(file);
  };

  const onDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileProcess(file);
  };

  const togglePlayback = () => {
    setIsPlaying(!isPlaying);
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      
      {/* Hero Header */}
      <header className="text-center mb-12 max-w-2xl animate-fade-in">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="p-3 bg-gradient-to-br from-purple-600 to-blue-600 rounded-xl shadow-lg shadow-purple-500/20">
            <Music2 className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-purple-200 via-white to-blue-200">
            ChordAI
          </h1>
        </div>
        <p className="text-slate-400 text-lg">
          The ultimate practice tool. Upload your audio to extract chords, detect key & tempo, and start jamming instantly with our built-in metronome.
        </p>
      </header>

      {/* Main Content Area */}
      <main className="w-full max-w-6xl">
        
        {/* Upload Card */}
        {!analysis && !loading && (
          <div className="max-w-2xl mx-auto animate-fade-in">
            <div 
              className={`border-2 border-dashed rounded-3xl p-12 text-center transition-all cursor-pointer group flex flex-col items-center justify-center relative bg-slate-800/40 backdrop-blur-md shadow-2xl
                ${isDragging ? 'border-purple-400 bg-purple-500/10 scale-[1.02]' : 'border-slate-600 hover:border-purple-500 hover:bg-slate-800/60'}
              `}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept=".mp3,.wav,.m4a,.mp4,.aac,.ogg"
              />
              <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-6 transition-transform shadow-lg ${isDragging ? 'bg-purple-500 text-white scale-110' : 'bg-slate-700 text-slate-300 group-hover:text-purple-400 group-hover:bg-slate-800'}`}>
                {isDragging ? <FileAudio className="w-10 h-10" /> : <Upload className="w-10 h-10" />}
              </div>
              <h3 className="text-2xl font-bold text-slate-200 mb-2">
                {isDragging ? "Drop audio file here" : "Upload your track"}
              </h3>
              <p className="text-slate-400">MP3, WAV, AAC supported up to {MAX_FILE_SIZE_MB}MB</p>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="max-w-xl mx-auto mt-12 text-center animate-pulse">
            <div className="flex flex-col items-center gap-4 bg-slate-900/50 p-8 rounded-2xl border border-slate-700/50">
              <Loader2 className="w-10 h-10 animate-spin text-purple-400" />
              <div className="space-y-1">
                <h3 className="text-xl font-bold text-white">{loadingMessage}</h3>
                <p className="text-slate-400 text-sm">Our AI is listening to harmony and rhythm...</p>
              </div>
            </div>
          </div>
        )}

        {/* Analysis Result Container */}
        {analysis && !loading && (
          <div className="space-y-8 animate-fade-in">
             <div className="flex justify-center">
                 <button 
                  onClick={resetState}
                  className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-full text-sm font-medium transition-colors border border-slate-600"
                 >
                   Upload New Song
                 </button>
             </div>
             
             {/* Audio Player */}
             {audioUrl && (
              <div className="bg-slate-800/40 backdrop-blur-md border border-slate-700 rounded-2xl p-6 shadow-xl max-w-4xl mx-auto">
                 <div className="flex items-center justify-between mb-4">
                   <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                     <FileAudio className="w-4 h-4" />
                     Source Audio
                   </h3>
                   <button 
                    onClick={togglePlayback}
                    className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white px-4 py-1.5 rounded-full text-sm font-medium transition-all shadow-lg shadow-purple-500/20"
                  >
                    {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                    {isPlaying ? "Pause Track" : "Play Track"}
                   </button>
                 </div>
                 <AudioVisualizer audioUrl={audioUrl} isPlaying={isPlaying} />
              </div>
            )}

            <AnalysisResult data={analysis} />
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="max-w-md mx-auto mt-8 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-3 text-red-200">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="mt-16 text-slate-600 text-sm">
        <p>Powered by Google Gemini 3.0 Pro • Built for Musicians</p>
      </footer>
    </div>
  );
};

export default App;
