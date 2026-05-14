export interface VideoTrack {
  id: string;
  file: File;
  url: string;
  duration: number;
  trimStart: number;
  trimEnd: number;
  filters: VideoFilters;
}

export interface AudioTrack {
  id: string;
  file: File;
  url: string;
  name: string;
  volume: number;
  offset: number;
  duration: number;
}

export interface TextOverlay {
  id: string;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  fontFamily: string;
  animation: 'none' | 'fadeIn' | 'slideIn' | 'bounce' | 'typewriter' | 'glow';
  startTime: number;
  endTime: number;
  rotation: number;
  opacity: number;
}

export interface VideoFilters {
  brightness: number;
  contrast: number;
  saturation: number;
  blur: number;
  hueRotate: number;
  aiFilter: 'none' | 'cartoon' | 'anime' | 'cinematic' | 'vintage' | 'neon';
}

export interface ExportOptions {
  resolution: '720p' | '1080p';
  format: 'mp4' | 'webm';
  fps: 24 | 30 | 60;
}

export interface EditorState {
  // ✅ CHANGED: single videoTrack → array of videoTracks
  videoTracks: VideoTrack[];
  // ✅ NEW: which clip is currently active/playing
  activeVideoIndex: number;

  audioTracks: AudioTrack[];
  textOverlays: TextOverlay[];
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  selectedOverlayId: string | null;
  exportProgress: number;
  isExporting: boolean;
}