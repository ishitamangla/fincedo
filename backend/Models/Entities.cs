namespace Fincedo.Api.Models;

public class User
{
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = "customer";
    public string Phone { get; set; } = "";
    public string Address { get; set; } = "";
}

public class BankApplication
{
    public string Id { get; set; } = "";
    public string UserId { get; set; } = "";
    public string ApplicantName { get; set; } = "";
    public string Product { get; set; } = "";
    public string SummaryJson { get; set; } = "{}";
    public string Status { get; set; } = "Submitted";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public List<StoredDocument> Documents { get; set; } = new();
    public List<HistoryEntry> History { get; set; } = new();
}

public class HistoryEntry
{
    public int Id { get; set; }
    public string ApplicationId { get; set; } = "";
    public string Status { get; set; } = "";
    public DateTime At { get; set; } = DateTime.UtcNow;
    public string? By { get; set; }
    public string Remark { get; set; } = "";
}

public class StoredDocument
{
    public int Id { get; set; }
    public string ApplicationId { get; set; } = "";
    public string Key { get; set; } = "";
    public string FileName { get; set; } = "";
    public string StoredName { get; set; } = "";
    public string ContentType { get; set; } = "";
    public long Size { get; set; }
}

public class Notification
{
    public string Id { get; set; } = "";
    public string UserId { get; set; } = "";
    public string Message { get; set; } = "";
    public bool Read { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Ticket
{
    public string Id { get; set; } = "";
    public string CustomerId { get; set; } = "";
    public string Subject { get; set; } = "";
    public string? ApplicationId { get; set; }
    public string Status { get; set; } = "Open";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public List<TicketMessage> Messages { get; set; } = new();

    public string? AiSummary { get; set; }
    public string? Sentiment { get; set; }
    public double? SentimentScore { get; set; }
    public string? SuggestedReply { get; set; }
    public string? NextActionsJson { get; set; }
    public DateTime? AnalyzedAt { get; set; }
}

public class TicketMessage
{
    public int Id { get; set; }
    public string TicketId { get; set; } = "";
    public string AuthorRole { get; set; } = "customer";
    public string AuthorName { get; set; } = "";
    public string Text { get; set; } = "";
    public DateTime At { get; set; } = DateTime.UtcNow;
}
