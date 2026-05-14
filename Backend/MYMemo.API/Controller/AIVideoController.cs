using Microsoft.AspNetCore.Mvc;

namespace MyMemoApp.API.Controllers
{
    [ApiController]
    [Route("api/ai-video")]
    public class AIVideoController : ControllerBase
    {
        [HttpPost("generate")]
        public IActionResult GenerateVideo()
        {
            var videoPath = Path.Combine(Directory.GetCurrentDirectory(), "sample.mp4");

            if (!System.IO.File.Exists(videoPath))
                return NotFound("sample.mp4 not found");

            var videoBytes = System.IO.File.ReadAllBytes(videoPath);

            return File(videoBytes, "video/mp4");
        }
    }
}
