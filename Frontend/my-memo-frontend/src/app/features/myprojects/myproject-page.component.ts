import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-my-projects',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './myproject-page.component.html',
  styleUrls: ['./myproject-page.component.css']
})
export class ProjectsComponent implements OnInit {

  projectName: string = '';

  projects: any[] = [];

  constructor(private router: Router) {}

  ngOnInit(): void {

    const savedProjects = localStorage.getItem('memoProjects');

    if(savedProjects){
      this.projects = JSON.parse(savedProjects);
    }
  }

  createProject(){

    if(!this.projectName.trim()){
      alert("Enter project name");
      return;
    }

    const newProject = {
      id: Date.now(),
      name: this.projectName,
      createdAt: new Date().toLocaleDateString(),
      favorite: false
    };

    this.projects.push(newProject);

    localStorage.setItem(
      'memoProjects',
      JSON.stringify(this.projects)
    );

    this.projectName = '';
  }

  deleteProject(id:number){

    this.projects = this.projects.filter(
      x => x.id !== id
    );

    localStorage.setItem(
      'memoProjects',
      JSON.stringify(this.projects)
    );
  }

  openImageEditor(project:any){

    localStorage.setItem(
      'currentProject',
      JSON.stringify(project)
    );

    this.router.navigate(['/meme-create']);
  }

  openVideoEditor(project:any){

    localStorage.setItem(
      'currentProject',
      JSON.stringify(project)
    );

    this.router.navigate(['/vedio-editor']);
  }

  goBack(){
    this.router.navigate(['/dashboard']);
  }

}