import { signal, computed } from '@angular/core';
import { AudioTrack, TextOverlay, VideoTrack } from '../models/vedio.models';

interface EditorState {
  videoTracks: VideoTrack[];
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

const initialState: EditorState = {
  videoTracks: [],
  activeVideoIndex: 0,
  audioTracks: [],
  textOverlays: [],
  currentTime: 0,
  duration: 0,
  isPlaying: false,
  selectedOverlayId: null,
  exportProgress: 0,
  isExporting: false,
};

export const editorState = signal<EditorState>(initialState);

// ── Computed signals ──────────────────────────────────────────────────────
export const hasVideo         = computed(() => editorState().videoTracks.length > 0);
export const currentTime      = computed(() => editorState().currentTime);
export const isPlaying        = computed(() => editorState().isPlaying);
export const duration         = computed(() => editorState().duration);
export const textOverlays     = computed(() => editorState().textOverlays);
export const audioTracks      = computed(() => editorState().audioTracks);
export const exportProgress   = computed(() => editorState().exportProgress);
export const isExporting      = computed(() => editorState().isExporting);
export const videoTracks      = computed(() => editorState().videoTracks);
export const activeVideoIndex = computed(() => editorState().activeVideoIndex);
export const activeVideoTrack = computed(() => {
  const s = editorState();
  return s.videoTracks[s.activeVideoIndex] ?? null;
});
export const selectedOverlay = computed(() =>
  editorState().textOverlays.find(t => t.id === editorState().selectedOverlayId) ?? null
);
export const timelinePercent = computed(() => {
  const s = editorState();
  return s.duration > 0 ? (s.currentTime / s.duration) * 100 : 0;
});

// ── Mutators ──────────────────────────────────────────────────────────────
export function patchState(partial: Partial<EditorState>) {
  editorState.update(s => ({ ...s, ...partial }));
}

export function addVideoTrack(track: VideoTrack) {
  editorState.update(s => ({
    ...s,
    videoTracks: [...s.videoTracks, track],
    activeVideoIndex: s.videoTracks.length === 0 ? 0 : s.activeVideoIndex,
  }));
}

export function updateVideoTrack(id: string, changes: Partial<VideoTrack>) {
  editorState.update(s => ({
    ...s,
    videoTracks: s.videoTracks.map(v => v.id === id ? { ...v, ...changes } : v),
  }));
}

export function removeVideoTrack(id: string) {
  editorState.update(s => {
    const tracks = s.videoTracks.filter(v => v.id !== id);
    const newIndex = Math.min(s.activeVideoIndex, Math.max(0, tracks.length - 1));
    return { ...s, videoTracks: tracks, activeVideoIndex: newIndex };
  });
}

export function setActiveVideoIndex(index: number) {
  editorState.update(s => ({ ...s, activeVideoIndex: index }));
}

export function addTextOverlay(overlay: TextOverlay) {
  editorState.update(s => ({
    ...s,
    textOverlays: [...s.textOverlays, overlay],
    selectedOverlayId: overlay.id,
  }));
}

export function updateTextOverlay(id: string, changes: Partial<TextOverlay>) {
  editorState.update(s => ({
    ...s,
    textOverlays: s.textOverlays.map(t => t.id === id ? { ...t, ...changes } : t),
  }));
}

export function removeTextOverlay(id: string) {
  editorState.update(s => ({
    ...s,
    textOverlays: s.textOverlays.filter(t => t.id !== id),
    selectedOverlayId: s.selectedOverlayId === id ? null : s.selectedOverlayId,
  }));
}

export function addAudioTrack(track: AudioTrack) {
  editorState.update(s => ({ ...s, audioTracks: [...s.audioTracks, track] }));
}

export function updateAudioTrack(id: string, changes: Partial<AudioTrack>) {
  editorState.update(s => ({
    ...s,
    audioTracks: s.audioTracks.map(a => a.id === id ? { ...a, ...changes } : a),
  }));
}

export function removeAudioTrack(id: string) {
  editorState.update(s => ({
    ...s,
    audioTracks: s.audioTracks.filter(a => a.id !== id),
  }));
}

export function resetEditor() {
  editorState.set(initialState);
}