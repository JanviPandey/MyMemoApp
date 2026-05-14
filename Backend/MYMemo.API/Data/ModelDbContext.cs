using Microsoft.EntityFrameworkCore;
using MemoAPI.Models;

namespace MemoAPI.Data
{
    public class MemoDbContext : DbContext
    {
        public MemoDbContext(DbContextOptions<MemoDbContext> options)
            : base(options)
        {
        }


      public DbSet<ProjectFiles> ProjectFiles { get; set; }
      public DbSet<Projects> Projects { get; set; }
        public DbSet<User> Users { get; set; }


  
       
    }
}