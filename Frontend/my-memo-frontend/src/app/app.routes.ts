import { Routes } from '@angular/router';

export const routes: Routes = [
  { 
    path: '', 
    redirectTo: 'login', 
    pathMatch: 'full' 
  },
  { 
    path: 'meme-create', 
    loadComponent: () => import('./features/meme/meme-create/meme-create.component')
      .then(m => m.MemeCreateComponent) 
  },
  { 
    path: 'video-editor', 
    loadComponent: () => import('./features/vedio-editor/components/video-editor/video-editor.component')
      .then(m => m.VideoEditorComponent) 
  }
  ,
  { 
    path: 'dashboard', 
    loadComponent: () => import('./features/dashboard/dashboard.component')
      .then(m => m.DashboardComponent) 
  },
   { 
    path: 'login', 
    loadComponent: () => import('./features/login-page/login-page.component')
      .then(m => m.LoginComponent) 
  },
  { 
    path: 'profile', 
    loadComponent: () => import('./features/profile/profile-page.component')
      .then(m => m.ProfileComponent) 
  },
   { 
    path: 'projects', 
    loadComponent: () => import('./features/myprojects/myproject-page.component')
      .then(m => m.ProjectsComponent) 
  },
   { 
    path: 'vedio-editor',   // ✅ tumhari spelling bhi handle karo
    redirectTo: 'video-editor',
    pathMatch: 'full'
  }
];