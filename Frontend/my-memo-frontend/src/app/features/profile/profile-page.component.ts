import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile-page.component.html',
  styleUrls: ['./profile-page.css']
})
export class ProfileComponent implements OnInit {

  profileImage: string = 'assets/default-user.png';

  username: string = '';
  email: string = '';
  password: string = '';

  constructor(private router: Router) {}

  ngOnInit(): void {

    // LOCAL STORAGE SE USER DATA LO
    const userData = localStorage.getItem('user');

    if(userData){

      const user = JSON.parse(userData);

      this.username = user.username;
      this.email = user.email;

      // PROFILE IMAGE
      if(user.profileImage){
        this.profileImage = user.profileImage;
      }

    }else{

      // AGAR LOGIN NAHI HAI TO LOGIN PAGE
      this.router.navigate(['/login']);
    }
  }

  // IMAGE CHANGE
  onImageChange(event: any){

    const file = event.target.files[0];

    if(file){

      const reader = new FileReader();

      reader.onload = () => {

        this.profileImage = reader.result as string;

        // UPDATE LOCAL STORAGE
        const userData = localStorage.getItem('user');

        if(userData){

          const user = JSON.parse(userData);

          user.profileImage = this.profileImage;

          localStorage.setItem('user', JSON.stringify(user));
        }
      };

      reader.readAsDataURL(file);
    }
  }

  // UPDATE PROFILE
  updateProfile(){

    const updatedUser: any = {

      username: this.username,
      email: this.email,
      profileImage: this.profileImage
    };

    // PASSWORD TABHI SAVE KARO AGAR USER NE CHANGE KIYA
    if(this.password.trim() !== ''){
      updatedUser['password'] = this.password;
    }

    localStorage.setItem('user', JSON.stringify(updatedUser));

    alert('Profile Updated Successfully');
  }

  // BACK BUTTON
  goBack(){

    this.router.navigate(['/dashboard']);
  }

  // LOGOUT
  logout(){

    localStorage.removeItem('user');

    this.router.navigate(['/login']);
  }
}