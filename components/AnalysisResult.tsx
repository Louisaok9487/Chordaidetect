import React, { useState, useEffect, useRef } from 'react';
import { SongAnalysis } from '../types';
import { Music, Activity, Anchor, Clock, BarChart2, Zap, ArrowRightLeft, Play, ChevronUp, ChevronDown, RotateCcw, Copy, Check, Volume2, Smile, Disc } from 'lucide-react';

interface AnalysisResultProps {
  data: SongAnalysis;
}

// --- Chord Audio Engine ---
const playChordAudio = (chordName: string) => {
  const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
  const ctx = new AudioContext();
  const volume = 0.1;

  // Simple note mapping
  const notesFreq: Record<string, number> = {
    'C': 261.63, 'C#': 277.18, 'Db': 277.18,
    'D': 293.66, 'D#': 311.13, 'Eb': 311.13,
    'E': 329.63,
    'F': 349.23, 'F#': 369.99, 'Gb': 369.99,
    'G': 392.00, 'G#': 415.30, 'Ab': 415.30,
    'A': 440.00, 'A#': 466.16, 'Bb': 466.16,
    'B': 493.88
  };

  // Determine root and quality
  const match = chordName.match(/^([A-G][#b]?)(.*)$/);
  if (!match) return;
  
  const root = match[1];
  const quality = match[2];
  const rootFreq = notesFreq[root] || 261.63;

  // Intervals (semitones) relative to root
  let intervals = [0, 4, 7]; // Major default
  if (quality.includes('m') && !quality.includes('maj')) intervals = [0, 3, 7]; // Minor
  if (quality.includes('7')) intervals.push(10); // Dominant 7
  if (quality.includes('maj7')) intervals.push(11); // Maj 7
  if (quality.includes('dim')) intervals = [0, 3, 6]; // Diminished

  intervals.forEach((interval, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    // Calculate frequency
    const freq = rootFreq * Math.pow(2, interval / 12);
    
    osc.type = 'triangle'; // Softer than sine
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + 1.5);
  });
};

// --- Transpose Utility ---
const transposeChord = (chord: string, semitones: number): string => {
  const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const flats: {[key: string]: string} = { 'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'Bb': 'A#' };
  
  const match = chord.match(/^([A-G][#b]?)(.*)$/);
  if (!match) return chord;
  
  let root = match[1];
  const suffix = match[2];

  if (flats[root]) root = flats[root];

  let index = notes.indexOf(root);
  if (index === -1) return chord;

  let newIndex = (index + semitones) % 12;
  if (newIndex < 0) newIndex += 12;

  return notes[newIndex] + suffix;
};

const AnalysisResult: React.FC<AnalysisResultProps> = ({ data }) => {
  const [showEasyMode, setShowEasyMode] = useState(false);
  const [transposeStep, setTransposeStep] = useState(0);
  const [copied, setCopied] = useState(false);
  
  // Metronome State
  const [isMetroPlaying, setIsMetroPlaying] = useState(false);
  const metroInterval = useRef<number | null>(null);

  useEffect(() => {
    setTransposeStep(0);
    setIsMetroPlaying(false);
    if (metroInterval.current) window.clearInterval(metroInterval.current);
  }, [data]);

  const handleTranspose = (direction: 'up' | 'down') => {
    setTransposeStep(prev => direction === 'up' ? prev + 1 : prev - 1);
  };

  const resetTranspose = () => {
    setTransposeStep(0);
  };

  const renderChord = (originalChord: string) => {
    if (transposeStep === 0) return originalChord;
    return transposeChord(originalChord, transposeStep);
  };

  const handleCopy = () => {
    let text = `${data.title} - ${data.artist}\nKey: ${data.key} | BPM: ${data.tempo}\n\n`;
    data.progression.forEach(p => {
      text += `[${p.sectionName}]\n${p.chords.join(' - ')}\n\n`;
    });
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Metronome Logic
  const toggleMetronome = () => {
    if (isMetroPlaying) {
      if (metroInterval.current) clearInterval(metroInterval.current);
      setIsMetroPlaying(false);
    } else {
      const bpm = parseInt(data.tempo.replace(/[^0-9]/g, '')) || 100;
      const ms = 60000 / bpm;
      
      const playClick = () => {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.setValueAtTime(1000, ctx.currentTime);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.05);
      };

      playClick(); // Immediate first click
      metroInterval.current = window.setInterval(playClick, ms);
      setIsMetroPlaying(true);
    }
  };

  // Cleanup metronome on unmount
  useEffect(() => {
    return () => {
      if (metroInterval.current) clearInterval(metroInterval.current);
    };
  }, []);

  return (
    <div className="w-full max-w-6xl mx-auto pb-12 animate-fade-in">
      
      {/* Header Info Card */}
      <div className="bg-gradient-to-r from-slate-800 to-slate-900 border border-slate-700 rounded-2xl p-6 md:p-8 shadow-xl relative overflow-hidden mb-8">
        
        {/* Background decoration */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>

        <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-6 relative z-10">
          <div>
            <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
              {data.title}
            </h2>
            <p className="text-slate-400 text-lg flex items-center gap-2 mt-1">
              <Music className="w-4 h-4" />
              {data.artist}
            </p>
          </div>
          
          <div className="flex gap-2">
            <span className={`px-4 py-1.5 rounded-full text-sm font-semibold border 
              ${data.difficulty === 'Beginner' ? 'bg-green-500/10 border-green-500/50 text-green-400' : 
                data.difficulty === 'Intermediate' ? 'bg-yellow-500/10 border-yellow-500/50 text-yellow-400' : 
                'bg-red-500/10 border-red-500/50 text-red-400'}`}>
              {data.difficulty}
            </span>
            <button 
              onClick={handleCopy}
              className="px-4 py-1.5 rounded-full text-sm font-semibold border bg-slate-700 border-slate-600 hover:bg-slate-600 transition-colors flex items-center gap-2"
            >
              {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copied" : "Copy Chart"}
            </button>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 relative z-10">
          <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 backdrop-blur-sm">
            <div className="flex items-center gap-2 text-purple-400 mb-1">
              <Activity className="w-4 h-4" />
              <span className="text-xs font-medium uppercase tracking-wider">Key</span>
            </div>
            <p className="text-xl font-bold text-white">
              {transposeStep !== 0 ? renderChord(data.key) : data.key}
              {transposeStep !== 0 && <span className="text-xs text-slate-500 ml-2">(Transposed)</span>}
            </p>
          </div>
          
          <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 backdrop-blur-sm relative group">
            <div className="flex items-center justify-between mb-1">
               <div className="flex items-center gap-2 text-blue-400">
                <Clock className="w-4 h-4" />
                <span className="text-xs font-medium uppercase tracking-wider">Tempo</span>
              </div>
              <button 
                onClick={toggleMetronome} 
                className={`p-1.5 rounded-full transition-all ${isMetroPlaying ? 'bg-blue-500 text-white shadow-[0_0_10px_rgba(59,130,246,0.5)]' : 'bg-slate-700 text-slate-400 hover:text-white'}`}
                title="Toggle Metronome"
              >
                <Play className={`w-3 h-3 ${isMetroPlaying ? 'fill-current' : ''}`} />
              </button>
            </div>
            <p className="text-xl font-bold text-white flex items-center gap-2">
              {data.tempo}
              {isMetroPlaying && <span className="flex h-2 w-2 rounded-full bg-blue-500 animate-ping"></span>}
            </p>
          </div>

          <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 backdrop-blur-sm">
            <div className="flex items-center gap-2 text-pink-400 mb-1">
              <Smile className="w-4 h-4" />
              <span className="text-xs font-medium uppercase tracking-wider">Mood</span>
            </div>
            <p className="text-lg font-bold text-white truncate">{data.mood}</p>
          </div>

          <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 backdrop-blur-sm">
            <div className="flex items-center gap-2 text-emerald-400 mb-1">
              <Disc className="w-4 h-4" />
              <span className="text-xs font-medium uppercase tracking-wider">Genre</span>
            </div>
            <p className="text-lg font-bold text-white truncate">{data.genre}</p>
          </div>
        </div>

        {/* Strumming & Capo */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 relative z-10">
          {data.strummingPattern && (
            <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 backdrop-blur-sm flex items-center gap-4">
              <div className="flex items-center gap-2 text-yellow-400 shrink-0">
                <Zap className="w-4 h-4" />
                <span className="text-xs font-medium uppercase tracking-wider">Strumming</span>
              </div>
              <p className="text-slate-200 font-mono text-sm">{data.strummingPattern}</p>
            </div>
          )}
           <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 backdrop-blur-sm flex items-center gap-4">
              <div className="flex items-center gap-2 text-slate-400 shrink-0">
                <Anchor className="w-4 h-4" />
                <span className="text-xs font-medium uppercase tracking-wider">Capo</span>
              </div>
              <p className="text-slate-200 font-medium">{data.capo}</p>
            </div>
        </div>
      </div>

      {/* Controls Toolbar */}
      <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-3 flex flex-col sm:flex-row justify-between items-center gap-4 mb-8">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Transpose</h3>
          <div className="flex items-center bg-slate-900 rounded-lg p-1 border border-slate-700">
              <button 
              onClick={() => handleTranspose('down')}
              className="p-2 hover:bg-slate-800 rounded-md text-slate-400 hover:text-white transition-colors"
              title="Lower Key"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
            <div className="w-8 text-center font-mono text-sm font-bold text-purple-400">
              {transposeStep > 0 ? `+${transposeStep}` : transposeStep}
            </div>
            <button 
              onClick={() => handleTranspose('up')}
              className="p-2 hover:bg-slate-800 rounded-md text-slate-400 hover:text-white transition-colors"
              title="Raise Key"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
          </div>
          {transposeStep !== 0 && (
            <button 
              onClick={resetTranspose}
              className="text-xs text-slate-500 hover:text-slate-300 flex items-center gap-1 ml-2"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          )}
        </div>

        <button
          onClick={() => setShowEasyMode(!showEasyMode)}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all w-full sm:w-auto justify-center ${
            showEasyMode 
              ? 'bg-green-500/20 text-green-400 border border-green-500/50' 
              : 'bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-700'
          }`}
        >
          <ArrowRightLeft className="w-4 h-4" />
          {showEasyMode ? "Showing Key of C" : "Show Easy Mode (Key of C)"}
        </button>
      </div>

      {/* Chord Progression List */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.progression.map((section, idx) => (
          <div 
            key={idx} 
            className="bg-slate-800 border border-slate-700 rounded-xl p-5 hover:border-purple-500/50 transition-all duration-300 shadow-lg"
          >
            <h4 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-4 border-b border-slate-700 pb-2 flex justify-between">
              {section.sectionName}
            </h4>
            
            <div className="flex flex-wrap gap-2">
              {(showEasyMode ? section.chordsInC : section.chords).map((chord, cIdx) => {
                const finalChord = showEasyMode ? chord : renderChord(chord);
                return (
                  <button 
                    key={cIdx} 
                    onClick={() => playChordAudio(finalChord)}
                    className={`flex flex-col items-center gap-1 group relative`}
                    title="Click to hear chord"
                  >
                     <span 
                      className={`font-bold px-3 py-2 rounded-lg shadow-sm min-w-[3rem] text-center border transition-all duration-100 active:scale-95 ${
                        showEasyMode 
                          ? 'bg-green-900/30 border-green-700 text-green-100 hover:bg-green-800/40' 
                          : 'bg-slate-900 border-slate-600 text-white hover:bg-slate-800 hover:border-purple-500'
                      }`}
                    >
                      {finalChord}
                    </span>
                    <span className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-purple-500 text-white rounded-full p-0.5">
                      <Volume2 className="w-2 h-2" />
                    </span>
                  </button>
                );
              })}
            </div>
            
            {showEasyMode && (
              <p className="mt-3 text-[10px] text-green-500/60 uppercase font-medium tracking-wider">
                *Transposed to C
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default AnalysisResult;
