import {
  Component, ElementRef, ViewChild,
  AfterViewInit, OnDestroy, signal, effect
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VideoService } from '../services/video.services';
import { ExportService } from '../services/export.services';
import {
  VideoTrack, AudioTrack, TextOverlay,
  VideoFilters, ExportOptions
} from '../models/vedio.models';
import { AiService, SubtitleEntry } from '../services/ai.services';
import {
  editorState, hasVideo, currentTime, isPlaying,
  duration, textOverlays, audioTracks, timelinePercent,
  exportProgress, isExporting, selectedOverlay,
  patchState, addTextOverlay, updateTextOverlay,
  removeTextOverlay, addAudioTrack, updateAudioTrack,
  removeAudioTrack,
  // ✅ NEW imports
  addVideoTrack, removeVideoTrack, setActiveVideoIndex,
  updateVideoTrack, activeVideoTrack, videoTracks, activeVideoIndex
} from '../store/editor.store';


@Component({
  selector: 'app-video-editor',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './video-editor.component.html',
  styleUrl: './video-editor.css',
})
export class VideoEditorComponent implements AfterViewInit, OnDestroy {

  @ViewChild('videoPlayer') videoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('exportCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('videoInput') videoInput!: ElementRef<HTMLInputElement>;
  @ViewChild('audioInput') audioInput!: ElementRef<HTMLInputElement>;
  @ViewChild('timeline') timelineRef!: ElementRef<HTMLDivElement>;

  // ── Store signals exposed to template ────────────────────────────────────
  readonly hasVideo         = hasVideo;
  readonly currentTime      = currentTime;
  readonly isPlaying        = isPlaying;
  readonly duration         = duration;
  readonly textOverlays     = textOverlays;
  readonly audioTracks      = audioTracks;
  readonly timelinePercent  = timelinePercent;
  readonly exportProgress   = exportProgress;
  readonly isExporting      = isExporting;
  readonly selectedOverlay  = selectedOverlay;
  readonly editorState      = editorState;
  // ✅ NEW
  readonly activeVideoTrack  = activeVideoTrack;
  readonly videoTracks       = videoTracks;
  readonly activeVideoIndex  = activeVideoIndex;

  // ── AI Signals ────────────────────────────────────────────────────────────
aiLoading    = signal<'subtitles' | 'tts' | 'bg' | null>(null);
subtitles    = signal<SubtitleEntry[]>([]);
ttsText      = signal('Yaar, life itni complicated kyun hai?');
selectedVoice = signal('Rachel');
voiceoverUrl = signal<string | null>(null);
bgRemovedUrl = signal<string | null>(null);
aiError      = signal<string | null>(null);

voices = ['Rachel (Alloy)', 'Bella (Nova)', 'Antoni (Echo)', 'Josh (Onyx)'];

  // ── UI Signals ────────────────────────────────────────────────────────────
  activePanel     = signal<'filters' | 'text' | 'audio' | 'effects' | 'ai'>('filters');
  isDraggingOver  = signal(false);
  showExportModal = signal(false);
  showShortcuts   = signal(false);

  // ── Filter signals ────────────────────────────────────────────────────────
  filters = signal<VideoFilters>({
    brightness: 100, contrast: 100,
    saturation: 100, blur: 0,
    hueRotate: 0,   aiFilter: 'none'
  });

  // ── Text signals ──────────────────────────────────────────────────────────
  newText      = signal('Your Text');
  newTextColor = signal('#ffffff');
  newTextSize  = signal(40);
  newTextFont  = signal('Impact');
  newTextAnim  = signal<TextOverlay['animation']>('none');

  // ── Export signals ────────────────────────────────────────────────────────
  exportOptions = signal<ExportOptions>({
    resolution: '1080p', format: 'webm', fps: 30
  });

  // ── Static data ───────────────────────────────────────────────────────────
  fonts = ['Impact', 'Oswald', 'Bebas Neue', 'Arial', 'Georgia', 'Courier New', 'Comic Sans MS'];
  textAnimations: TextOverlay['animation'][] = ['none', 'fadeIn', 'slideIn', 'bounce', 'typewriter', 'glow'];
  aiFilters = [
    { key: 'none',      label: 'Original',  icon: '◎'  },
    { key: 'cinematic', label: 'Cinematic', icon: '🎬' },
    { key: 'vintage',   label: 'Vintage',   icon: '📷' },
    { key: 'cartoon',   label: 'Cartoon',   icon: '🎨' },
    { key: 'anime',     label: 'Anime',     icon: '⛩'  },
    { key: 'neon',      label: 'Neon',      icon: '💫' },
  ];

  // ── Text drag state ───────────────────────────────────────────────────────
  private isDraggingText = false;
  private dragOverlayId: string | null = null;
  private dragOffsetX = 0;
  private dragOffsetY = 0;

  constructor(
    private videoSvc: VideoService,
    private exportSvc: ExportService,
     private aiSvc: AiService,
  ) {
    // Auto-apply filters when they change
    effect(() => {
      const f = this.filters();
      if (this.videoRef?.nativeElement) {
        this.videoRef.nativeElement.style.filter = this.videoSvc.buildFilterString(f);
      }
    });
  }

  ngAfterViewInit() {
    this.setupVideoEvents();
  }

  ngOnDestroy() {}

  // ── Video Upload ──────────────────────────────────────────────────────────
  onDragOver(e: DragEvent) {
    e.preventDefault();
    this.isDraggingOver.set(true);
  }

  onDragLeave(e: DragEvent) {
    e.preventDefault();
    this.isDraggingOver.set(false);
  }

  onDrop(e: DragEvent) {
    e.preventDefault();
    this.isDraggingOver.set(false);
    // ✅ Support dropping multiple files at once
    const files = Array.from(e.dataTransfer?.files ?? []);
    files.forEach(file => {
      if (this.videoSvc.isValidVideoFile(file)) this.loadVideo(file);
    });
  }

  openVideoPicker() { this.videoInput.nativeElement.click(); }

  onVideoFileSelected(e: Event) {
    // ✅ Allow selecting multiple files
    const files = Array.from((e.target as HTMLInputElement).files ?? []);
    files.forEach(file => {
      if (this.videoSvc.isValidVideoFile(file)) this.loadVideo(file);
    });
    // Reset input so same file can be re-added
    (e.target as HTMLInputElement).value = '';
  }

  private loadVideo(file: File) {
    const url = URL.createObjectURL(file);
    const track: VideoTrack = {
      id: this.videoSvc.generateId(),
      file, url,
      duration: 0,
      trimStart: 0,
      trimEnd: 0,
      filters: this.videoSvc.getDefaultFilters(),
    };

    // ✅ Add to array instead of replacing
    addVideoTrack(track);

    // Load metadata to get duration
    const tempVideo = document.createElement('video');
    tempVideo.src = url;
    tempVideo.onloadedmetadata = () => {
      track.duration = tempVideo.duration;
      track.trimEnd   = tempVideo.duration;
      updateVideoTrack(track.id, {
        duration: tempVideo.duration,
        trimEnd:  tempVideo.duration,
      });

      // If this is the first/only video, set duration on state too
      if (videoTracks().length === 1) {
        patchState({ duration: tempVideo.duration });
      }

      // If this is the currently active track, update player src
      if (activeVideoIndex() === videoTracks().findIndex(v => v.id === track.id)) {
        this.syncPlayerToActiveTrack();
      }
    };
  }

  // ✅ NEW: Switch active clip when user clicks in timeline
  switchToClip(index: number) {
    setActiveVideoIndex(index);
    this.syncPlayerToActiveTrack();
  }

  // ✅ NEW: Remove a clip from the timeline
  deleteVideoClip(id: string, e: Event) {
    e.stopPropagation();
    removeVideoTrack(id);
    this.syncPlayerToActiveTrack();
  }

  

  // ── Video Playback ────────────────────────────────────────────────────────
private setupVideoEvents() {
  const video = this.videoRef?.nativeElement;
  if (!video) return;

  video.ontimeupdate = () => {
    const track = activeVideoTrack();
    if (!track) return;

    // Stop at trimEnd
    if (video.currentTime >= track.trimEnd) {
      video.pause();
      video.currentTime = track.trimEnd;
      patchState({ isPlaying: false, currentTime: track.trimEnd });
      const nextIndex = activeVideoIndex() + 1;
      if (nextIndex < videoTracks().length) {
        setTimeout(() => {
          this.switchToClip(nextIndex);
          this.videoRef.nativeElement.play();
        }, 100);
      }
      return;
    }

    // Skip before trimStart
    if (video.currentTime < track.trimStart) {
      video.currentTime = track.trimStart;
    }

    // ✅ Progress update karo
    patchState({ currentTime: video.currentTime });
  };

  video.onplay  = () => {
    patchState({ isPlaying: true });
  };

  video.onpause = () => {
    patchState({ isPlaying: false });
  };

  video.onended = () => {
    patchState({ isPlaying: false });
    const nextIndex = activeVideoIndex() + 1;
    if (nextIndex < videoTracks().length) {
      this.switchToClip(nextIndex);
      this.videoRef.nativeElement.play();
    }
  };

  video.onloadedmetadata = () => {
    const track = activeVideoTrack();
    if (!track) return;
    video.currentTime = track.trimStart;
    patchState({
      currentTime: track.trimStart,
      duration: track.duration
    });
  };
}

togglePlay() {
  const video = this.videoRef?.nativeElement;
  if (!video) return;
  const track = activeVideoTrack();
  if (!track) return;

  if (video.paused) {
    if (video.currentTime >= track.trimEnd) {
      video.currentTime = track.trimStart;
    }
    video.play().catch(err => console.error('Play error:', err));
  } else {
    video.pause();
  }
}

seek(e: Event) {
  const track = activeVideoTrack();
  if (!track) return;

  const val = +(e.target as HTMLInputElement).value;
  const clampedVal = Math.max(
    track.trimStart,
    Math.min(track.trimEnd, val)
  );

  this.videoRef.nativeElement.currentTime = clampedVal;
  patchState({ currentTime: clampedVal });

  // ✅ CSS variable update karo progress color ke liye
  const percent = ((clampedVal - track.trimStart) /
    (track.trimEnd - track.trimStart)) * 100;
  (e.target as HTMLElement).style.setProperty(
    '--progress', `${percent}%`
  );
}

  skipBackward() {
    const v = this.videoRef.nativeElement;
    v.currentTime = Math.max(0, v.currentTime - 5);
  }

  skipForward() {
    const v = this.videoRef.nativeElement;
    v.currentTime = Math.min(duration(), v.currentTime + 5);
  }

  // ── Filters ───────────────────────────────────────────────────────────────
  updateFilter<K extends keyof VideoFilters>(key: K, value: VideoFilters[K]) {
    this.filters.update(f => ({ ...f, [key]: value }));
  }

  resetFilters() {
    this.filters.set(this.videoSvc.getDefaultFilters());
  }

  // ── Text Overlays ─────────────────────────────────────────────────────────
  addText() {
    const overlay: TextOverlay = {
      id: this.videoSvc.generateId(),
      text: this.newText(),
      x: 80, y: 80,
      fontSize:   this.newTextSize(),
      color:      this.newTextColor(),
      fontFamily: this.newTextFont(),
      animation:  this.newTextAnim(),
      startTime: 0,
      endTime:   duration(),
      rotation: 0,
      opacity: 1,
    };
    addTextOverlay(overlay);
  }

  selectOverlay(id: string) {
    patchState({ selectedOverlayId: id });
  }

  deselectOverlay() {
    patchState({ selectedOverlayId: null });
  }

  deleteOverlay(id: string, e: Event) {
    e.stopPropagation();
    removeTextOverlay(id);
  }

  startTextDrag(e: MouseEvent, id: string) {
    e.preventDefault();
    this.isDraggingText = true;
    this.dragOverlayId  = id;
    const overlay = textOverlays().find((t: TextOverlay) => t.id === id)!;
    const rect    = (e.currentTarget as HTMLElement).closest('.video-wrapper')!.getBoundingClientRect();
    this.dragOffsetX = e.clientX - rect.left - overlay.x;
    this.dragOffsetY = e.clientY - rect.top  - overlay.y;
    patchState({ selectedOverlayId: id });
  }

  // ── Component mein yeh 2 cheezein add karo ────────────────────────────────

// 1. UI Signals section mein add karo (activePanel ke saath):
currentSpeed = signal<number>(1);

// 2. Yeh method class ke andar add karo (skipForward ke baad):
setSpeed(speed: number) {
  this.currentSpeed.set(speed);
  if (this.videoRef?.nativeElement) {
    this.videoRef.nativeElement.playbackRate = speed;
  }
}

// ── Aur syncPlayerToActiveTrack() mein speed reset karo ──────────────────
// private syncPlayerToActiveTrack() ke andar, video.load() ke baad yeh line add karo:
// video.playbackRate = this.currentSpeed();
// Complete updated method:
private syncPlayerToActiveTrack() {
  const track = activeVideoTrack();
  if (!track || !this.videoRef?.nativeElement) return;
  const video = this.videoRef.nativeElement;
  video.pause();
  video.src = track.url;
  video.load();
  video.playbackRate = this.currentSpeed();
  // ✅ TrimStart se start karo
  video.currentTime = track.trimStart;
  patchState({
    isPlaying: false,
    currentTime: track.trimStart,
    duration: track.trimEnd - track.trimStart  // ✅ Sirf trimmed duration
  });
}



onMouseUp() {
  this.isDraggingText = false;
  this.dragOverlayId  = null;
  this.trimDragging   = null;
  this.trimTrackId    = null;
}

  updateOverlay(id: string, field: string, value: any) {
    updateTextOverlay(id, { [field]: value } as any);
  }

  // ── Audio ─────────────────────────────────────────────────────────────────
  onAudioFileSelected(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file || !this.videoSvc.isValidAudioFile(file)) return;
    const track: AudioTrack = {
      id:  this.videoSvc.generateId(),
      file, url: URL.createObjectURL(file),
      name: file.name,
      volume: 80, offset: 0, duration: 0,
    };
    addAudioTrack(track);
  }

  setVolume(id: string, vol: number) {
    updateAudioTrack(id, { volume: vol });
  }

  deleteAudioTrack(id: string) {
    removeAudioTrack(id);
  }

  // ── Export options ────────────────────────────────────────────────────────
  setResolution(res: '720p' | '1080p') {
    this.exportOptions.update(o => ({ ...o, resolution: res }));
  }

  setFps(fps: 24 | 30 | 60) {
    this.exportOptions.update(o => ({ ...o, fps }));
  }

  setFormat(format: 'mp4' | 'webm') {
    this.exportOptions.update(o => ({ ...o, format }));
  }

  // ── AI Methods ────────────────────────────────────────────────────────────
async generateSubtitles() {
  const track = activeVideoTrack();
  if (!track) return;
  this.aiError.set(null);
  this.aiLoading.set('subtitles');
  try {
    const subs = await this.aiSvc.generateSubtitles(track.file);
    this.subtitles.set(subs);
    // Auto add subtitles as text overlays
    subs.forEach(s => {
      addTextOverlay({
        id: this.videoSvc.generateId(),
        text: s.word,
        x: 80, y: 400,
        fontSize: 36,
        color: '#ffffff',
        fontFamily: 'Impact',
        animation: 'fadeIn',
        startTime: s.start,
        endTime: s.end,
        rotation: 0,
        opacity: 1,
      });
    });
  } catch (err: any) {
    this.aiError.set('Subtitles failed — check OpenAI API key');
  } finally {
    this.aiLoading.set(null);
  }
}

// ── Trim & Cut Methods ────────────────────────────────────────────────────

// Clip ka left position timeline mein
getClipLeft(track: VideoTrack): number {
  const total = duration();
  if (!total) return 0;
  return (track.trimStart / total) * 100;
}

// Clip ki width timeline mein
getClipWidth(track: VideoTrack): number {
  const total = duration();
  if (!total) return 100;
  return ((track.trimEnd - track.trimStart) / total) * 100;
}

// Current time ko TrimStart set karo
setTrimStart(index: number) {
  const track = videoTracks()[index];
  if (!track) return;
  const current = currentTime();
  if (current >= track.trimEnd) return;
  updateVideoTrack(track.id, { trimStart: current });
  this.videoRef.nativeElement.currentTime = current;
}

// Current time ko TrimEnd set karo
setTrimEnd(index: number) {
  const track = videoTracks()[index];
  if (!track) return;
  const current = currentTime();
  if (current <= track.trimStart) return;
  updateVideoTrack(track.id, { trimEnd: current });
}

// Clip ko current time pe split karo
splitClip(index: number) {
  const track = videoTracks()[index];
  if (!track) return;
  const splitPoint = currentTime();

  if (splitPoint <= track.trimStart || splitPoint >= track.trimEnd) {
    alert('Pehle video ko us point pe pause karo jahan split karna hai!');
    return;
  }

  // Pehla clip — trimStart se splitPoint tak
  updateVideoTrack(track.id, { trimEnd: splitPoint });

  // Doosra clip — splitPoint se trimEnd tak
  const newTrack: VideoTrack = {
    id: this.videoSvc.generateId(),
    file: track.file,
    url: track.url,
    duration: track.duration,
    trimStart: splitPoint,  // ✅ splitPoint se shuru
    trimEnd: track.trimEnd,
    filters: { ...track.filters },
  };
  addVideoTrack(newTrack);

  // ✅ Pehle clip pe raho — pause karo
  this.videoRef.nativeElement.pause();
  this.videoRef.nativeElement.currentTime = track.trimStart;
  patchState({
    isPlaying: false,
    currentTime: track.trimStart
  });
}

// ── Trim Handle Drag ──────────────────────────────────────────────────────
private trimDragging: 'left' | 'right' | null = null;
private trimTrackId: string | null = null;

startTrimLeft(e: MouseEvent, trackId: string) {
  e.stopPropagation();
  e.preventDefault();
  this.trimDragging = 'left';
  this.trimTrackId = trackId;
}

startTrimRight(e: MouseEvent, trackId: string) {
  e.stopPropagation();
  e.preventDefault();
  this.trimDragging = 'right';
  this.trimTrackId = trackId;
}

onMouseMove(e: MouseEvent) {
  // Text drag
  if (this.isDraggingText && this.dragOverlayId) {
    const wrapper = document.querySelector('.video-wrapper');
    if (!wrapper) return;
    const rect = wrapper.getBoundingClientRect();
    updateTextOverlay(this.dragOverlayId, {
      x: e.clientX - rect.left - this.dragOffsetX,
      y: e.clientY - rect.top  - this.dragOffsetY,
    });
  }

  

  // Trim drag
  if (this.trimDragging && this.trimTrackId) {
    const timelineEl = document.querySelector('.track-body');
    if (!timelineEl) return;
    const rect = timelineEl.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1,
      (e.clientX - rect.left) / rect.width
    ));
    const newTime = ratio * (activeVideoTrack()?.duration ?? duration());
    const track = videoTracks().find(v => v.id === this.trimTrackId);
    if (!track) return;

    if (this.trimDragging === 'left') {
      // ✅ Min 0.5s gap rakho
      if (newTime < track.trimEnd - 0.5) {
        updateVideoTrack(this.trimTrackId, { trimStart: +newTime.toFixed(2) });
        this.videoRef.nativeElement.currentTime = newTime;
        patchState({ currentTime: newTime });
      }
    } else {
      if (newTime > track.trimStart + 0.5) {
        updateVideoTrack(this.trimTrackId, { trimEnd: +newTime.toFixed(2) });
      }
    }
  }
}

async generateVoiceover() {
  if (!this.ttsText()) return;
  this.aiError.set(null);
  this.aiLoading.set('tts');
  try {
    const url = await this.aiSvc.generateVoiceover(
      this.ttsText(),
      this.selectedVoice()
    );
    this.voiceoverUrl.set(url);
    // Auto add as audio track
    const res = await fetch(url);
    const blob = await res.blob();
    const file = new File([blob], 'voiceover.mp3', { type: 'audio/mp3' });
    addAudioTrack({
      id: this.videoSvc.generateId(),
      file,
      url,
      name: 'AI Voiceover',
      volume: 80,
      offset: 0,
      duration: 0,
    });
  } catch (err: any) {
    this.aiError.set('Voiceover failed — check ElevenLabs API key');
  } finally {
    this.aiLoading.set(null);
  }
}

async removeBackground(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  this.aiError.set(null);
  this.aiLoading.set('bg');
  try {
    const url = await this.aiSvc.removeBackground(file);
    this.bgRemovedUrl.set(url);
  } catch (err: any) {
    this.aiError.set('BG Remove failed — check Remove.bg API key');
  } finally {
    this.aiLoading.set(null);
  }
}

  // ── Timeline ──────────────────────────────────────────────────────────────
  onTimelineClick(e: MouseEvent) {
    const rect     = this.timelineRef.nativeElement.getBoundingClientRect();
    const ratio    = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const newTime  = ratio * duration();
    this.videoRef.nativeElement.currentTime = newTime;
    patchState({ currentTime: newTime });
  }

  // ── Export ────────────────────────────────────────────────────────────────
  async startExport() {
    this.showExportModal.set(false);
    await this.exportSvc.exportVideo(
      this.videoRef.nativeElement,
      this.canvasRef.nativeElement,
      this.exportOptions()
    );
  }


  // ✅ Progress percentage
getProgressPercent(): number {
  const track = activeVideoTrack();
  if (!track || !track.duration) return 0;
  const trimDuration = track.trimEnd - track.trimStart;
  if (!trimDuration) return 0;
  return ((currentTime() - track.trimStart) / trimDuration) * 100;
}

// ✅ Progress bar click
onProgressClick(e: MouseEvent) {
  const target = e.currentTarget as HTMLElement;
  const rect = target.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  const track = activeVideoTrack();
  if (!track) return;
  const newTime = track.trimStart + ratio * (track.trimEnd - track.trimStart);
  this.videoRef.nativeElement.currentTime = newTime;
  patchState({ currentTime: newTime });
}

// ✅ Trim area click — playhead move karo
onTrimAreaClick(e: MouseEvent, track: VideoTrack) {
  const target = e.currentTarget as HTMLElement;
  const rect = target.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  const newTime = ratio * track.duration;
  if (newTime >= track.trimStart && newTime <= track.trimEnd) {
    this.videoRef.nativeElement.currentTime = newTime;
    patchState({ currentTime: newTime });
  }
}

  // ── Helpers ───────────────────────────────────────────────────────────────
  formatTime(s: number) { return this.videoSvc.formatTime(s); }

  trackById(_: number, item: { id: string }) { return item.id; }
}