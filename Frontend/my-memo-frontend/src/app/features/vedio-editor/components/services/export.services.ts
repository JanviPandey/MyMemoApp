import { Injectable } from '@angular/core';
import { ExportOptions } from '../models/vedio.models';
import { patchState } from '../store/editor.store';

@Injectable({ providedIn: 'root' })
export class ExportService {

  async exportVideo(
    videoEl: HTMLVideoElement,
    canvas: HTMLCanvasElement,
    options: ExportOptions
  ): Promise<void> {
    const [w, h] = options.resolution === '1080p' ? [1920, 1080] : [1280, 720];
    canvas.width = w;
    canvas.height = h;

    const ctx = canvas.getContext('2d')!;
    const hasAnim = true;

    if (!hasAnim) {
      ctx.drawImage(videoEl, 0, 0, w, h);
      this.triggerDownload(canvas.toDataURL('image/png'), 'mymemo-frame.png');
      return;
    }

    const mimeType = options.format === 'webm' ? 'video/webm' : 'video/webm';
    const stream = canvas.captureStream(options.fps);
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks: Blob[] = [];

    recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      this.triggerDownload(url, `mymemo-export.webm`);
      URL.revokeObjectURL(url);
      patchState({ isExporting: false, exportProgress: 0 });
    };

    patchState({ isExporting: true, exportProgress: 5 });
    recorder.start(100);

    const startTime = videoEl.currentTime;
    videoEl.play();

    let prog = 5;
    const progressInterval = setInterval(() => {
      const ratio = videoEl.duration > 0
        ? (videoEl.currentTime - startTime) / videoEl.duration
        : 0;
      prog = Math.min(5 + ratio * 90, 95);
      patchState({ exportProgress: Math.round(prog) });
      ctx.drawImage(videoEl, 0, 0, w, h);
    }, 1000 / options.fps);

    videoEl.onended = () => {
      clearInterval(progressInterval);
      patchState({ exportProgress: 100 });
      recorder.stop();
    };
  }

  private triggerDownload(url: string, filename: string) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
  }
}