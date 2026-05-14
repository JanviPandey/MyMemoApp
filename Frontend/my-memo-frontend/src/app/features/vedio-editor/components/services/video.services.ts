import { Injectable } from '@angular/core';
import { VideoFilters } from '../models/vedio.models';

@Injectable({ providedIn: 'root' })
export class VideoService {

  generateId(): string {
    return crypto.randomUUID();
  }

  formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    const ms = Math.floor((seconds % 1) * 10);
    return `${m}:${s}.${ms}`;
  }

  buildFilterString(filters: VideoFilters): string {
    let base = `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturation}%) blur(${filters.blur}px) hue-rotate(${filters.hueRotate}deg)`;

    switch (filters.aiFilter) {
      case 'cartoon':
        return base + ' saturate(220%) contrast(160%) brightness(105%)';
      case 'anime':
        return base + ' saturate(190%) brightness(115%) hue-rotate(15deg) contrast(130%)';
      case 'cinematic':
        return base + ' contrast(125%) brightness(88%) saturate(75%) sepia(15%)';
      case 'vintage':
        return base + ' sepia(55%) contrast(112%) brightness(92%) saturate(80%)';
      case 'neon':
        return base + ' saturate(300%) brightness(120%) contrast(140%) hue-rotate(30deg)';
      default:
        return base;
    }
  }

  getDefaultFilters(): VideoFilters {
    return {
      brightness: 100,
      contrast: 100,
      saturation: 100,
      blur: 0,
      hueRotate: 0,
      aiFilter: 'none',
    };
  }

  isValidVideoFile(file: File): boolean {
    return ['video/mp4', 'video/webm', 'video/quicktime'].includes(file.type);
  }

  isValidAudioFile(file: File): boolean {
    return file.type.startsWith('audio/');
  }
}