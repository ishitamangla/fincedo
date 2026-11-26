using Microsoft.EntityFrameworkCore;
using Fincedo.Api.Models;

namespace Fincedo.Api.Data;

public class AppDb : DbContext
{
    public AppDb(DbContextOptions<AppDb> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<BankApplication> Applications => Set<BankApplication>();
    public DbSet<HistoryEntry> History => Set<HistoryEntry>();
    public DbSet<StoredDocument> Documents => Set<StoredDocument>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<Ticket> Tickets => Set<Ticket>();
    public DbSet<TicketMessage> TicketMessages => Set<TicketMessage>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>().HasIndex(u => u.Email).IsUnique();
        b.Entity<BankApplication>().HasMany(a => a.Documents).WithOne().HasForeignKey(d => d.ApplicationId);
        b.Entity<BankApplication>().HasMany(a => a.History).WithOne().HasForeignKey(h => h.ApplicationId);
        b.Entity<Ticket>().HasMany(t => t.Messages).WithOne().HasForeignKey(m => m.TicketId);
    }
}
