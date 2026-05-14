using System.ComponentModel.DataAnnotations;
namespace MemoAPI.Models
{
    public class Projects
    {
        public int Id { get; set; }

        public string ?Name { get; set; }

        public int UserId { get; set; }

        public DateTime CreatedAt { get; set; }

        public User? User { get; set; } 

        public List<ProjectFiles>? Files { get; set; }
    }
}