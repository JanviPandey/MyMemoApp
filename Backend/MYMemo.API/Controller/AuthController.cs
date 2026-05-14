using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MemoAPI.Data;
using MemoAPI.DTOs;
using MemoAPI.Models;

namespace MemoAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly MemoDbContext _context;

        public AuthController(MemoDbContext context)
        {
            _context = context;
        }

        // =========================
        // REGISTER
        // =========================

        [HttpPost("register")]
        public async Task<IActionResult> Register(RegisterDTO dto)
        {
            var existingUser = await _context.Users
                .FirstOrDefaultAsync(x => x.Email == dto.Email);

            if (existingUser != null)
            {
                return BadRequest(new
                {
                    message = "Email already exists"
                });
            }

            User user = new User()
            {
                Username = dto.Username,
                Email = dto.Email,
                Password = dto.Password,
                ProfileImage = dto.ProfileImage
            };

            await _context.Users.AddAsync(user);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Registration successful"
            });
        }


        [HttpPut("update-profile")]
public async Task<IActionResult> UpdateProfile(UpdateProfileDTO dto)
{
    var user = await _context.Users.FindAsync(dto.Id);

    if(user == null)
    {
        return NotFound();
    }

    user.Username = dto.Username;
    user.Email = dto.Email;

    if(!string.IsNullOrEmpty(dto.Password))
    {
        user.Password = dto.Password;
    }

    await _context.SaveChangesAsync();

    return Ok(user);
}

        // =========================
        // LOGIN
        // =========================

        [HttpPost("login")]
        public async Task<IActionResult> Login(LoginDTO dto)
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(x =>
                    x.Email == dto.Email &&
                    x.Password == dto.Password);

            if (user == null)
            {
                return Unauthorized(new
                {
                    message = "Invalid Email or Password"
                });
            }

            return Ok(new
            {
                message = "Login successful",
                user
            });
        }
    }
}