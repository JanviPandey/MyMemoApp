import {
  Component, ElementRef, ViewChild, AfterViewInit,
  CUSTOM_ELEMENTS_SCHEMA, HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import 'emoji-picker-element';
import { environment } from '../../../environments/environments';

interface CanvasItem {
  text: string;
  x: number;
  y: number;
  font: string;
  size: number;
  color: string;
  isEmoji?: boolean;
  emojiSize?: number;
  // Text animation
  animation?: 'none' | 'wave' | 'bounce' | 'shake' | 'fade' | 'typewriter';
  animOffset?: number; // internal animation frame counter
  // Emoji effects
  emojiFilter?: 'none' | 'grayscale' | 'sepia' | 'neon' | 'blur' | 'invert';
  emojiRotate?: number;
  emojiScale?: number;
}

@Component({
  selector: 'app-meme-create',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './meme-create.component.html',
  styleUrls: ['./meme-create.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class MemeCreateComponent implements AfterViewInit {

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
  @ViewChild('canvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  canvas!: HTMLCanvasElement;
  ctx!: CanvasRenderingContext2D;

  fonts = ['Impact', 'Arial', 'Verdana', 'Georgia', 'Poppins', 'Comic Sans MS', 'Courier New'];
  textAnimations: CanvasItem['animation'][] = [
  'none',
  'wave',
  'bounce',
  'shake',
  'fade'
];
 emojiFilters: CanvasItem['emojiFilter'][] = [
  'none',
  'grayscale',
  'sepia',
  'neon',
  'blur',
  'invert'
];// Image filters
  imageFilters = [
    { name: 'None',      value: 'none' },
    { name: 'Grayscale', value: 'grayscale(100%)' },
    { name: 'Sepia',     value: 'sepia(100%)' },
    { name: 'Vintage',   value: 'sepia(60%) contrast(1.1) brightness(0.9)' },
    { name: 'Cool',      value: 'hue-rotate(180deg) saturate(1.3)' },
    { name: 'Warm',      value: 'saturate(1.5) hue-rotate(-20deg)' },
    { name: 'Dramatic',  value: 'contrast(1.5) brightness(0.85)' },
    { name: 'Invert',    value: 'invert(100%)' },
  ];
  activeImageFilter = 'none';
history: CanvasItem[][] = [];
redoStack: CanvasItem[][] = [];
  selectedFont = 'Impact';
  selectedColor = '#ffffff';
  fontSize = 50;
  newTextValue = 'New Text';

  ShowAddbar = false;
  ShowEmoji = false;
  generatedImage:string="";
  ShowFilter = false;

  uploadedImage: HTMLImageElement | null = null;
  items: CanvasItem[] = [];
  selectedIndex: number | null = null;
  dragging = false;
  offsetX = 0;
  offsetY = 0;
  pendingTextAdd = false;

  private animFrame: any;

  ngAfterViewInit() {
    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    this.startAnimLoop();
  }

  // ─── Animation Loop ────────────────────────────────────────────────────────
  private startAnimLoop() {
    const loop = () => {
      const hasAnim = this.items.some(i => i.animation && i.animation !== 'none');
      if (hasAnim) {
        this.items.forEach(i => {
          if (i.animation && i.animation !== 'none') {
            i.animOffset = ((i.animOffset ?? 0) + 1) % 360;
          }
        });
        this.redraw();
      }
      this.animFrame = requestAnimationFrame(loop);
    };
    this.animFrame = requestAnimationFrame(loop);
  }

  openFilePicker() { this.fileInput.nativeElement.click(); }

  // ─── Image Upload ──────────────────────────────────────────────────────────
  onImageSelected(event: any) {
    this.ShowAddbar = false; this.ShowEmoji = false; this.ShowFilter = false;
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e: any) => {
      const img = new Image();
      img.onload = () => {
        const canvas = this.canvasRef.nativeElement;
        const ratio = Math.min(900 / img.width, 600 / img.height, 1);
        canvas.width = img.width * ratio;
        canvas.height = img.height * ratio;
        this.uploadedImage = img;
        this.redraw();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // ─── Text ──────────────────────────────────────────────────────────────────
  addText() {
    this.ShowAddbar = true; this.ShowEmoji = false; this.ShowFilter = false;
    this.pendingTextAdd = true;
    this.saveState();
  }

  // ─── Emoji ─────────────────────────────────────────────────────────────────
  addEmoji(event: any) {
    this.ShowAddbar = false; this.ShowEmoji = true; this.ShowFilter = false;
    this.saveState();
  }

  onEmojiClick(event: any) {
    const emoji = event.detail.unicode;
    const canvas = this.canvasRef.nativeElement;
    this.items.push({
      text: emoji,
      x: canvas.width / 2 - 25,
      y: canvas.height / 2 + 20,
      font: 'serif',
      size: 60,
      color: '#000000',
      isEmoji: true,
      emojiFilter: 'none',
      emojiRotate: 0,
      emojiScale: 1,
      animation: 'none',
      animOffset: 0
    });
    this.selectedIndex = this.items.length - 1;
    this.redraw();
    this.saveState();
  }

  // ─── Filters Panel ─────────────────────────────────────────────────────────
  openFilters() {
    this.ShowFilter = true; this.ShowAddbar = false; this.ShowEmoji = false;
    
  }

  

  applyImageFilter(filterValue: string) {
    this.activeImageFilter = filterValue;
    this.redraw();
    this.saveState();
  }


  saveImageToProject() {

  // image generated by editor
  const imageUrl = this.generatedImage;

  if (!imageUrl) {
    alert("No image found");
    return;
  }

  // current selected project
  const currentProject = JSON.parse(
    localStorage.getItem('currentProject') || '{}'
  );

  // if editor directly opened without project
  if (!currentProject.id) {
    alert("Please open a project first");
    return;
  }

  // all projects
  let allProjects = JSON.parse(
    localStorage.getItem('memoProjects') || '[]'
  );

  // find project
  const projectIndex = allProjects.findIndex(
    (x:any) => x.id === currentProject.id
  );

  if(projectIndex === -1){
    alert("Project not found");
    return;
  }

  // image object
  const imageData = {
    id: Date.now(),
    url: imageUrl,
    type: 'image',
    createdAt: new Date().toLocaleString(),
    favorite: false
  };

  // save image
  allProjects[projectIndex].images.push(imageData);

  // update storage
  localStorage.setItem(
    'memoProjects',
    JSON.stringify(allProjects)
  );

  alert("Image saved successfully");
}

  // ─── Redraw ────────────────────────────────────────────────────────────────
  redraw() {
    const canvas = this.canvasRef.nativeElement;
    this.ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw image with filter
    if (this.uploadedImage) {
      this.ctx.save();
      if (this.activeImageFilter !== 'none') {
        (this.ctx as any).filter = this.activeImageFilter;
      }
      this.ctx.drawImage(this.uploadedImage, 0, 0, canvas.width, canvas.height);
      this.ctx.restore();
      (this.ctx as any).filter = 'none';
    }

    // Draw items
    this.items.forEach((t, i) => {
      if (t.isEmoji) {
        this.drawEmoji(t, i);
      } else {
        this.drawAnimatedText(t, i);
      }
    })

    // Draw selection box
    if (this.selectedIndex !== null) {
      const t = this.items[this.selectedIndex];
      this.ctx.save();
      this.ctx.font = `${t.size}px ${t.font}`;
      const w = this.ctx.measureText(t.text).width;
      this.ctx.strokeStyle = '#00d4ff';
      this.ctx.lineWidth = 2;
      this.ctx.setLineDash([6, 3]);
      this.ctx.strokeRect(t.x - 4, t.y - t.size - 4, w + 8, t.size + 12);
      this.ctx.restore();
    }
  }

  saveState() {
  const copy = JSON.parse(JSON.stringify(this.items));
  this.history.push(copy);

  // new action ke baad redo clear hota hai
  this.redoStack = [];
}

  // ─── Draw Animated Text ────────────────────────────────────────────────────
  private drawAnimatedText(t: CanvasItem, idx: number) {
    const frame = t.animOffset ?? 0;
    const chars = t.text.split('');
    if (t.animation === 'wave') {
      let xPos = t.x;
      chars.forEach((ch, ci) => {
        const dy = Math.sin((frame + ci * 25) * Math.PI / 180) * 10;
        this.ctx.save();
       // this.ctx.font = `${t.size}px ${t.font}`;
        //this.ctx.fillStyle = t.color;
      //  this.ctx.fillText(ch, xPos, t.y + dy);
      const padding = 10;
const textWidth = this.ctx.measureText(t.text).width;

this.ctx.fillStyle = 'rgba(0,0,0,0.5)';
this.ctx.fillRect(
  t.x - padding,
  t.y - t.size,
  textWidth + padding * 2,
  t.size + padding
);
      this.ctx.font = `${t.size}px ${t.font}`;

// Shadow
this.ctx.shadowColor = 'black';
this.ctx.shadowBlur = 4;
this.ctx.shadowOffsetX = 2;
this.ctx.shadowOffsetY = 2;

// Stroke (outline)
this.ctx.strokeStyle = 'black';
this.ctx.lineWidth = t.size * 0.08;
this.ctx.strokeText(t.text, t.x, t.y);

// Fill
this.ctx.fillStyle = t.color;
this.ctx.fillText(t.text, t.x, t.y);

// Reset shadow
this.ctx.shadowBlur = 0;
        xPos += this.ctx.measureText(ch).width;
        this.ctx.restore();
      });

    } else if (t.animation === 'bounce') {
      const dy = Math.abs(Math.sin(frame * Math.PI / 180)) * -15;
      this.ctx.save();
      this.ctx.font = `${t.size}px ${t.font}`;
      this.ctx.fillStyle = t.color;
      this.ctx.fillText(t.text, t.x, t.y + dy);
      this.ctx.restore();

    } else if (t.animation === 'shake') {
      const dx = Math.sin(frame * 0.5) * 4;
      this.ctx.save();
      this.ctx.font = `${t.size}px ${t.font}`;
      this.ctx.fillStyle = t.color;
      this.ctx.fillText(t.text, t.x + dx, t.y);
      this.ctx.restore();

    } else if (t.animation === 'fade') {
      const alpha = (Math.sin(frame * Math.PI / 180) + 1) / 2;
      this.ctx.save();
      this.ctx.globalAlpha = alpha;
      this.ctx.font = `${t.size}px ${t.font}`;
      this.ctx.fillStyle = t.color;
      this.ctx.fillText(t.text, t.x, t.y);
      this.ctx.restore();

    } else {
      // none
      this.ctx.font = `${t.size}px ${t.font}`;
      this.ctx.fillStyle = t.color;
      this.ctx.fillText(t.text, t.x, t.y);
    }
  }



  // ─── Draw Emoji with Filter ────────────────────────────────────────────────
  private drawEmoji(t: CanvasItem, idx: number) {
    const frame = t.animOffset ?? 0;
    const cx = t.x + (t.size ?? 60) / 2;
    const cy = t.y - (t.size ?? 60) / 2;

    this.ctx.save();

    // Apply emoji canvas filter
    let filterStr = 'none';
    if (t.emojiFilter === 'grayscale') filterStr = 'grayscale(100%)';
    else if (t.emojiFilter === 'sepia')     filterStr = 'sepia(100%)';
    else if (t.emojiFilter === 'neon')      filterStr = 'saturate(3) brightness(1.5) hue-rotate(90deg)';
    else if (t.emojiFilter === 'blur')      filterStr = 'blur(2px)';
    else if (t.emojiFilter === 'invert')    filterStr = 'invert(100%)';
    (this.ctx as any).filter = filterStr;

    // Animate emoji
    let rotate = (t.emojiRotate ?? 0) * Math.PI / 180;
    let scale = t.emojiScale ?? 1;

    if (t.animation === 'bounce') {
      const dy = Math.abs(Math.sin(frame * Math.PI / 180)) * -15;
      this.ctx.translate(cx, cy + dy);
    } else if (t.animation === 'wave') {
      const dy = Math.sin(frame * Math.PI / 180) * 10;
      this.ctx.translate(cx, cy + dy);
    } else if (t.animation === 'shake') {
      const dx = Math.sin(frame * 0.5) * 5;
      this.ctx.translate(cx + dx, cy);
    } else if (t.animation === 'fade') {
      this.ctx.globalAlpha = (Math.sin(frame * Math.PI / 180) + 1) / 2;
      this.ctx.translate(cx, cy);
    } else {
      this.ctx.translate(cx, cy);
    }

    this.ctx.rotate(rotate);
    this.ctx.scale(scale, scale);
    this.ctx.font = `${t.size}px serif`;
    this.ctx.fillText(t.text, -this.ctx.measureText(t.text).width / 2, 0);

    this.ctx.restore();
    (this.ctx as any).filter = 'none';
  }

  // ─── Mouse Events ──────────────────────────────────────────────────────────
mouseDown(e: MouseEvent) {
  const x = e.offsetX, y = e.offsetY;

  if (this.pendingTextAdd) {
    this.items.push({
      text: this.newTextValue,
      x, y,
      font: this.selectedFont,
      size: this.fontSize,
      color: this.selectedColor,
      animation: 'none',
      animOffset: 0
    });
    this.selectedIndex = this.items.length - 1;
    this.pendingTextAdd = false;
    this.redraw();
    this.saveState()
    return;
  }

  this.selectedIndex = null;
  this.dragging = false;

  // reverse loop — top item gets selected first
  for (let i = this.items.length - 1; i >= 0; i--) {
    const t = this.items[i];
    this.ctx.font = `${t.size}px ${t.font}`;
    const w = this.ctx.measureText(t.text).width;

    let hit = false;
    if (t.isEmoji) {
      // emoji center point hit detection
      const cx = t.x + (t.size ?? 60) / 2;
      const cy = t.y - (t.size ?? 60) / 2;
      const halfSize = (t.size ?? 60) * (t.emojiScale ?? 1);
      hit = x >= cx - halfSize && x <= cx + halfSize &&
            y >= cy - halfSize && y <= cy + halfSize;
    } else {
      hit = x >= t.x && x <= t.x + w &&
            y <= t.y && y >= t.y - t.size;
    }

    if (hit) {
      this.selectedIndex = i;
      this.dragging = true;
      this.offsetX = x - t.x;
      this.offsetY = y - t.y;
      break; // sirf top wala select ho
    }
  }
  this.redraw();
}

  mouseMove(e: MouseEvent) {
    if (!this.dragging || this.selectedIndex == null) return;
    const t = this.items[this.selectedIndex];
    t.x = e.offsetX - this.offsetX;
    t.y = e.offsetY - this.offsetY;
    requestAnimationFrame(() => this.redraw());
  }

    setEmojiFilter(ef: CanvasItem['emojiFilter']) {
  if (this.selectedItem) {
    this.selectedItem.emojiFilter = ef;
    this.redraw();

  }
}

undo() {
  if (this.history.length === 0) return;

  const lastState = this.history.pop();
  this.redoStack.push(JSON.parse(JSON.stringify(this.items)));

  this.items = lastState!;
  this.redraw();
}

redo() {
  if (this.redoStack.length === 0) return;

  const nextState = this.redoStack.pop();
  this.history.push(JSON.parse(JSON.stringify(this.items)));

  this.items = nextState!;
  this.redraw();
}

  mouseUp() { this.dragging = false; }

  @HostListener('window:keydown', ['$event'])
  handleKey(e: KeyboardEvent) {
    if (e.key === 'Delete') this.deleteSelected();
  }

  deleteSelected() {
    if (this.selectedIndex == null) return;
    this.items.splice(this.selectedIndex, 1);
    this.selectedIndex = null;
    this.redraw();
  }

  get selectedItem() {
    return this.selectedIndex != null ? this.items[this.selectedIndex] : null;
  }

  setAnimation(a: CanvasItem['animation']) {
  if (this.selectedItem) {
    this.selectedItem.animation = a;
  }
}

async testKey() {
  try {
    const res = await fetch('https://api.openai.com/v1/models', {
      headers: { 
        'Authorization': `Bearer ${environment.openaiKey}` 
      }
    });
    const data = await res.json();
    if (data.data) {
      alert('✅ Key Working! Models: ' + data.data.length);
    } else {
      alert('❌ Error: ' + JSON.stringify(data));
    }
  } catch(e) {
    alert('❌ Error: ' + e);
  }
}

download() {
  const hasAnimation = this.items.some(i => i.animation && i.animation !== 'none');

  if (!hasAnimation) {
    // No animation — simple PNG
    const link = document.createElement('a');
    link.download = 'meme.png';
    link.href = this.canvasRef.nativeElement.toDataURL();
    link.click();
    return;
  }

  // Has animation — record as WebM video
  const canvas = this.canvasRef.nativeElement;
  const stream = canvas.captureStream(30); // 30fps
  const recorder = new MediaRecorder(stream, {
    mimeType: 'video/webm'
  });

  const chunks: Blob[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = 'meme.webm';
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Record for 3 seconds
  recorder.start();
  setTimeout(() => recorder.stop(), 3000);
}
}