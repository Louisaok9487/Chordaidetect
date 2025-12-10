export interface ChordSection {
  sectionName: string;
  chords: string[];
  chordsInC: string[]; // Transposed to C Major / A Minor context
}

export interface TrackInfo {
  title: string;
  timestamp: string;
}

export interface SongAnalysis {
  title: string;
  artist: string;
  key: string;
  tempo: string;
  capo: string;
  timeSignature: string;
  mood: string;
  genre: string;
  strummingPattern: string; 
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  progression: ChordSection[];
}