using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Fincedo.Api.Data;
using Fincedo.Api.Models;
using Fincedo.Api.Services;

namespace Fincedo.Api.Controllers;

[ApiController, Authorize]
[Route("api/tickets")]
public class TicketsController : ControllerBase
{
    private readonly AppDb _db;
    private readonly IAiAssistant _ai;
    private readonly NotificationService _notify;
    public TicketsController(AppDb db, IAiAssistant ai, NotificationService notify)
    { _db = db; _ai = ai; _notify = notify; }

    private string Me => User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    private string MyName => User.FindFirstValue(ClaimTypes.Name) ?? "";
    private bool IsAgent => User.IsInRole("agent");

    private async Task<TicketDto> ToDto(Ticket t)
    {
        var name = (await _db.Users.FindAsync(t.CustomerId))?.Name ?? "";
        AiDto? ai = t.AnalyzedAt == null ? null : new AiDto(
            t.AiSummary ?? "", t.Sentiment ?? "Neutral", t.SentimentScore ?? 0, t.SuggestedReply ?? "",
            JsonSerializer.Deserialize<List<string>>(t.NextActionsJson ?? "[]") ?? new(), t.AnalyzedAt);

        if (!IsAgent) ai = null;
        return new TicketDto(t.Id, t.CustomerId, name, t.Subject, t.ApplicationId, t.Status, t.CreatedAt,
            t.Messages.OrderBy(m => m.At).ThenBy(m => m.Id).Select(m => new MessageDto(m.AuthorRole, m.AuthorName, m.Text, m.At)).ToList(), ai);
    }

    private async Task<Ticket?> Load(string id)
    {
        var t = await _db.Tickets.Include(x => x.Messages).FirstOrDefaultAsync(x => x.Id == id);
        return t == null || (!IsAgent && t.CustomerId != Me) ? null : t;
    }

    [HttpPost, Authorize(Roles = "customer")]
    public async Task<ActionResult<TicketDto>> Create(CreateTicketRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Subject) || string.IsNullOrWhiteSpace(req.Message))
            return BadRequest(new { message = "Subject and message are required" });
        if (req.ApplicationId != null && !await _db.Applications.AnyAsync(a => a.Id == req.ApplicationId && a.UserId == Me))
            return BadRequest(new { message = "Application not found" });

        var t = new Ticket { Id = Ids.New("TKT-"), CustomerId = Me, Subject = req.Subject.Trim(), ApplicationId = req.ApplicationId };
        t.Messages.Add(new TicketMessage { AuthorRole = "customer", AuthorName = MyName, Text = req.Message.Trim() });
        _db.Tickets.Add(t);
        await _db.SaveChangesAsync();
        return Ok(await ToDto(t));
    }

    [HttpGet]
    public async Task<List<TicketDto>> List()
    {
        var q = _db.Tickets.Include(t => t.Messages).AsQueryable();
        if (!IsAgent) q = q.Where(t => t.CustomerId == Me);
        var list = await q.OrderByDescending(t => t.CreatedAt).ToListAsync();
        var result = new List<TicketDto>();
        foreach (var t in list) result.Add(await ToDto(t));
        return result;
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<TicketDto>> Get(string id)
    {
        var t = await Load(id);
        return t == null ? NotFound(new { message = "Ticket not found" }) : Ok(await ToDto(t));
    }

    [HttpPost("{id}/messages")]
    public async Task<ActionResult<TicketDto>> AddMessage(string id, AddMessageRequest req)
    {
        var t = await Load(id);
        if (t == null) return NotFound(new { message = "Ticket not found" });
        if (string.IsNullOrWhiteSpace(req.Text)) return BadRequest(new { message = "Message cannot be empty" });
        if (t.Status == "Resolved") return BadRequest(new { message = "This ticket is resolved" });

        t.Messages.Add(new TicketMessage { TicketId = t.Id, AuthorRole = IsAgent ? "agent" : "customer", AuthorName = MyName, Text = req.Text.Trim() });
        if (IsAgent) _notify.Add(t.CustomerId, $"Support replied to your ticket {t.Id}: \"{t.Subject}\".");
        await _db.SaveChangesAsync();
        return Ok(await ToDto(t));
    }

    [HttpPost("{id}/analyze"), Authorize(Roles = "agent")]
    public async Task<ActionResult<TicketDto>> Analyze(string id, CancellationToken ct)
    {
        var t = await Load(id);
        if (t == null) return NotFound(new { message = "Ticket not found" });
        var app = t.ApplicationId == null ? null : await _db.Applications.FindAsync(t.ApplicationId);

        var r = await _ai.AnalyzeAsync(t, app, ct);
        t.AiSummary = r.Summary; t.Sentiment = r.Sentiment; t.SentimentScore = r.SentimentScore;
        t.SuggestedReply = r.SuggestedReply; t.NextActionsJson = JsonSerializer.Serialize(r.NextBestActions);
        t.AnalyzedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return Ok(await ToDto(t));
    }

    [HttpPost("{id}/resolve"), Authorize(Roles = "agent")]
    public async Task<ActionResult<TicketDto>> Resolve(string id)
    {
        var t = await Load(id);
        if (t == null) return NotFound(new { message = "Ticket not found" });
        t.Status = "Resolved";
        _notify.Add(t.CustomerId, $"Your ticket {t.Id} has been resolved.");
        await _db.SaveChangesAsync();
        return Ok(await ToDto(t));
    }
}
