import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  imports: [CommonModule],
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {

  // Track active tab
  activeTab: string = 'dashboard';

  // Dummy data for recent items
  recentImages: any[] = [];
  recentVideos: any[] = [];
user: any;
  constructor(private router: Router) {}

  ngOnInit(): void {
    // Example data (replace with API calls later)
    this.recentImages = [
      { name: 'funny_cat_meme.png', url: 'assets/funny_cat.png', timestamp: '2 hours ago' },
      { name: 'code_meme.jpg', url: 'assets/code_meme.jpg', timestamp: '5 hours ago' }
    ];

    this.recentVideos = [
      { name: 'travel_vlog.mp4', url: 'assets/travel_vlog.mp4', timestamp: '3 hours ago' },
      { name: 'concert_highlights.mp4', url: 'assets/concert.mp4', timestamp: '1 day ago' }
    ];

    const userData = localStorage.getItem('user');

if(userData){
  this.user = JSON.parse(userData);
}
  }

  // Method for sidebar navigation
  navigate(tab: string): void {
    this.activeTab = tab;
    console.log('Navigated to:', tab);
    // यहाँ Angular Router भी use कर सकते हो अगर हर tab का अलग route चाहिए
  }

  onImage(){
    this.router.navigate(['/meme-create']);
  }

    onVedio(){
    this.router.navigate(['/vedio-editor']);
  }

    onmyproject(){
    this.router.navigate(['/projects']);
  }

    onProfile(){
    this.router.navigate(['/profile']);
  }

  logout(): void {

  localStorage.removeItem('user');

  this.router.navigate(['/login']);
}


}
