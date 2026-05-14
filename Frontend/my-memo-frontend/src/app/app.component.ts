import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { environment } from '../../../../Frontend/my-memo-frontend/src/app/environments/environments';


@Component({
  selector: 'app-root',
  standalone:true,
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('my-memo-frontend');

  async testKey() {
  try {
    const res = await fetch('https://api.openai.com/v1/models', {
      headers: { 
        'Authorization': `Bearer ${environment.openaiKey}` 
      }
    });
    const data = await res.json();
    if (data.data) {
      alert('✅ Key Working! Models found: ' + data.data.length);
    } else {
      alert('❌ Error: ' + JSON.stringify(data));
    }
  } catch(e) {
    alert('❌ Fetch Error: ' + e);
  }
}

  
}
