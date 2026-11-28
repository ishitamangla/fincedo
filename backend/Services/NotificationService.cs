using Fincedo.Api.Data;
using Fincedo.Api.Models;

namespace Fincedo.Api.Services;

public static class Ids
{
    public static string New(string prefix) => prefix + Guid.NewGuid().ToString("N")[..6].ToUpperInvariant();
}

public class NotificationService
{
    private readonly AppDb _db;
    public NotificationService(AppDb db) => _db = db;

    public void Add(string userId, string message) =>
        _db.Notifications.Add(new Notification { Id = Ids.New("N"), UserId = userId, Message = message });
}
