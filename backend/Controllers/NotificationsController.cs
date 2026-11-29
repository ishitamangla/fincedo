using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Fincedo.Api.Data;
using Fincedo.Api.Models;

namespace Fincedo.Api.Controllers;

[ApiController, Authorize]
[Route("api/notifications")]
public class NotificationsController : ControllerBase
{
    private readonly AppDb _db;
    public NotificationsController(AppDb db) => _db = db;
    private string Me => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    [HttpGet]
    public async Task<List<NotificationDto>> List() =>
        (await _db.Notifications.Where(n => n.UserId == Me).OrderByDescending(n => n.CreatedAt).ToListAsync())
        .Select(n => new NotificationDto(n.Id, n.UserId, n.Message, n.Read, n.CreatedAt)).ToList();

    [HttpPost("read-all")]
    public async Task<IActionResult> ReadAll()
    {
        await _db.Notifications.Where(n => n.UserId == Me && !n.Read)
            .ExecuteUpdateAsync(s => s.SetProperty(n => n.Read, true));
        return NoContent();
    }
}
