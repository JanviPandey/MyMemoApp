using System.ComponentModel.DataAnnotations;
namespace MemoAPI.Models
{
    public class ProjectFiles
    {
        public int Id { get; set; }

        public int ProjectId { get; set; }

        public string? FileName { get; set; }

        public string ?FilePath { get; set; }

        public string ?FileType { get; set; }

        public bool Favorite { get; set; }

        public DateTime CreatedAt { get; set; }

        public Projects? Project { get; set; }
    }
}