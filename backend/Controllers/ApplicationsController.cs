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
[Route("api/applications")]
public class ApplicationsController : ControllerBase
{
    private readonly AppDb _db;
    private readonly IFileStorage _storage;
    private readonly NotificationService _notify;
    public ApplicationsController(AppDb db, IFileStorage storage, NotificationService notify)
    { _db = db; _storage = storage; _notify = notify; }

    private string Me => User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    private bool IsAgent => User.IsInRole("agent");

    private static readonly Dictionary<string, string[]> RequiredDocs = new()
    {
        ["Personal Loan"] = new[] { "panCard", "idAddressProof", "incomeProof" },
        ["Credit Card"] = new[] { "panCard", "idAddressProof", "incomeProof" },
        ["Savings Account"] = new[] { "panCard", "idAddressProof" },
    };
    private static readonly string[] AllowedTypes = { "application/pdf", "image/jpeg", "image/png" };
    private static readonly string[] AllowedExt = { ".pdf", ".jpg", ".jpeg", ".png" };
    private const long MaxFileBytes = 5 * 1024 * 1024;

    private static readonly Dictionary<string, string[]> Transitions = new()
    {
        ["Submitted"] = new[] { "Under Review" },
        ["Under Review"] = new[] { "Approved", "Rejected" },
    };

    private static async Task<bool> LooksLikeRealFile(IFormFile f)
    {
        var head = new byte[4];
        await using var s = f.OpenReadStream();
        var n = await s.ReadAsync(head.AsMemory(0, 4));
        if (n < 4) return false;
        var pdf = head[0] == 0x25 && head[1] == 0x50 && head[2] == 0x44 && head[3] == 0x46;
        var png = head[0] == 0x89 && head[1] == 0x50 && head[2] == 0x4E && head[3] == 0x47;
        var jpg = head[0] == 0xFF && head[1] == 0xD8 && head[2] == 0xFF;
        return pdf || png || jpg;
    }

    private IQueryable<BankApplication> Query() =>
        _db.Applications.Include(a => a.Documents).Include(a => a.History).AsSplitQuery();

    public static ApplicationDto ToDto(BankApplication a) => new(
        a.Id, a.UserId, a.ApplicantName, a.Product,
        JsonSerializer.Deserialize<Dictionary<string, string>>(a.SummaryJson) ?? new(),
        a.Documents.GroupBy(d => d.Key).ToDictionary(g => g.Key, g => g.Select(d => d.FileName).ToList()),
        a.Documents.Select(d => new FileDto(d.Id, d.Key, d.FileName)).ToList(),
        a.Status,
        a.History.OrderBy(h => h.At).ThenBy(h => h.Id).Select(h => new HistoryDto(h.Status, h.At, h.By, h.Remark)).ToList(),
        a.CreatedAt);

    [HttpPost, Authorize(Roles = "customer")]
    [RequestSizeLimit(40 * 1024 * 1024)]
    public async Task<ActionResult<ApplicationDto>> Create([FromForm] string product, [FromForm] string summary)
    {
        if (!RequiredDocs.TryGetValue(product ?? "", out var required))
            return BadRequest(new { message = "Unknown product" });

        Dictionary<string, string> summaryDict;
        try
        {
            var raw = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(summary ?? "{}") ?? new();
            summaryDict = raw.ToDictionary(kv => kv.Key, kv => kv.Value.ToString());
        }
        catch { return BadRequest(new { message = "Invalid application details" }); }
        if (!summaryDict.TryGetValue("Applicant", out var applicant) || string.IsNullOrWhiteSpace(applicant))
            return BadRequest(new { message = "Applicant name is required" });

        var files = Request.Form.Files;
        foreach (var key in required)
            if (!files.Any(f => f.Name == key && f.Length > 0))
                return BadRequest(new { message = $"Missing document: {key}" });

        foreach (var f in files)
        {
            if (!required.Contains(f.Name)) return BadRequest(new { message = $"Unexpected file field: {f.Name}" });
            if (f.Length > MaxFileBytes) return BadRequest(new { message = $"{f.FileName}: file is larger than 5 MB" });
            if (!AllowedTypes.Contains(f.ContentType) || !AllowedExt.Contains(Path.GetExtension(f.FileName).ToLowerInvariant()))
                return BadRequest(new { message = $"{f.FileName}: only PDF, JPG or PNG allowed" });
            if (!await LooksLikeRealFile(f))
                return BadRequest(new { message = $"{f.FileName}: file content does not match its type" });
        }

        var now = DateTime.UtcNow;
        var app = new BankApplication
        {
            Id = Ids.New("APP-"), UserId = Me, ApplicantName = applicant, Product = product!,
            SummaryJson = JsonSerializer.Serialize(summaryDict), Status = "Submitted", CreatedAt = now,
            History = { new HistoryEntry { Status = "Submitted", At = now } }
        };
        foreach (var f in files)
        {
            var stored = await _storage.SaveAsync(f);
            app.Documents.Add(new StoredDocument
            { Key = f.Name, FileName = Path.GetFileName(f.FileName), StoredName = stored, ContentType = f.ContentType, Size = f.Length });
        }

        _db.Applications.Add(app);
        _notify.Add(Me, $"Your {product} application {app.Id} has been submitted.");
        await _db.SaveChangesAsync();
        return Ok(ToDto(app));
    }

    [HttpGet, Authorize(Roles = "customer")]
    public async Task<List<ApplicationDto>> MyApplications() =>
        (await Query().Where(a => a.UserId == Me).OrderByDescending(a => a.CreatedAt).ToListAsync()).Select(ToDto).ToList();

    [HttpGet("all"), Authorize(Roles = "agent")]
    public async Task<List<ApplicationDto>> All() =>
        (await Query().OrderByDescending(a => a.CreatedAt).ToListAsync()).Select(ToDto).ToList();

    [HttpGet("{id}")]
    public async Task<ActionResult<ApplicationDto>> Get(string id)
    {
        var app = await Query().FirstOrDefaultAsync(a => a.Id == id);

        if (app == null || (!IsAgent && app.UserId != Me)) return NotFound(new { message = "Application not found" });
        return Ok(ToDto(app));
    }

    [HttpPost("{id}/decision"), Authorize(Roles = "agent")]
    public async Task<ActionResult<ApplicationDto>> Decide(string id, DecisionRequest req)
    {
        var app = await Query().FirstOrDefaultAsync(a => a.Id == id);
        if (app == null) return NotFound(new { message = "Application not found" });
        if (!Transitions.TryGetValue(app.Status, out var allowed) || !allowed.Contains(req.Status))
            return BadRequest(new { message = $"Cannot move an application from {app.Status} to {req.Status}" });
        var remark = req.Remark?.Trim() ?? "";
        if (req.Status == "Rejected" && remark == "")
            return BadRequest(new { message = "A reason is required to reject an application" });

        app.Status = req.Status;
        app.History.Add(new HistoryEntry { ApplicationId = app.Id, Status = req.Status, By = User.FindFirstValue(ClaimTypes.Name), Remark = remark });

        var message = req.Status switch
        {
            "Under Review" => $"Your {app.Product} application {app.Id} is now under review.",
            "Approved" => $"Congratulations! Your {app.Product} application {app.Id} has been approved." + (remark != "" ? $" Note: {remark}" : ""),
            _ => $"We are sorry, your {app.Product} application {app.Id} was not approved. Reason: {remark}"
        };
        _notify.Add(app.UserId, message);
        await _db.SaveChangesAsync();
        return Ok(ToDto(app));
    }

    [HttpGet("{id}/documents/{docId:int}")]
    public async Task<IActionResult> Download(string id, int docId)
    {
        var app = await Query().FirstOrDefaultAsync(a => a.Id == id);
        if (app == null || (!IsAgent && app.UserId != Me)) return NotFound();
        var doc = app.Documents.FirstOrDefault(d => d.Id == docId);
        if (doc == null) return NotFound();
        var stream = await _storage.OpenAsync(doc.StoredName);
        return stream == null ? NotFound() : File(stream, doc.ContentType, doc.FileName);
    }
}
