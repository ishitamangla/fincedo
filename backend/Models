namespace Fincedo.Api.Models;

public record RegisterRequest(string Name, string Email, string Password);
public record LoginRequest(string Email, string Password);
public record ProfileRequest(string? Name, string? Phone, string? Address);
public record UserDto(string Id, string Name, string Email, string Role, string Phone, string Address, string? Token);

public record DecisionRequest(string Status, string? Remark);

public record FileDto(int Id, string Key, string Name);
public record HistoryDto(string Status, DateTime At, string? By, string Remark);
public record ApplicationDto(string Id, string UserId, string ApplicantName, string Product,
    Dictionary<string, string> Summary, Dictionary<string, List<string>> Documents, List<FileDto> Files,
    string Status, List<HistoryDto> History, DateTime CreatedAt);

public record NotificationDto(string Id, string UserId, string Message, bool Read, DateTime CreatedAt);

public record CreateTicketRequest(string Subject, string Message, string? ApplicationId);
public record AddMessageRequest(string Text);
public record MessageDto(string AuthorRole, string AuthorName, string Text, DateTime At);
public record AiDto(string Summary, string Sentiment, double SentimentScore, string SuggestedReply,
    List<string> NextBestActions, DateTime? AnalyzedAt);
public record TicketDto(string Id, string CustomerId, string CustomerName, string Subject, string? ApplicationId,
    string Status, DateTime CreatedAt, List<MessageDto> Messages, AiDto? Ai);
