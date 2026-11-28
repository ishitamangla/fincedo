using System.Text;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Fincedo.Api.Data;
using Fincedo.Api.Models;
using Fincedo.Api.Services;

var builder = WebApplication.CreateBuilder(args);
var cfg = builder.Configuration;

var jwtSecret = cfg["Jwt:Secret"];
if (string.IsNullOrWhiteSpace(jwtSecret) || jwtSecret.Length < 32)
    throw new InvalidOperationException("Jwt:Secret must be set to a random string of at least 32 characters.");

builder.Services.AddDbContext<AppDb>(o =>
{
    if (string.Equals(cfg["Database:Provider"], "Postgres", StringComparison.OrdinalIgnoreCase))
        o.UseNpgsql(cfg.GetConnectionString("Default"));
    else
        o.UseSqlite(cfg.GetConnectionString("Default"));
});

builder.Services.AddScoped<TokenService>();
builder.Services.AddScoped<NotificationService>();

if (!string.IsNullOrWhiteSpace(cfg["Storage:Bucket"]))
    builder.Services.AddSingleton<IFileStorage, S3FileStorage>();
else
    builder.Services.AddSingleton<IFileStorage, LocalFileStorage>();

if (!string.IsNullOrWhiteSpace(cfg["Ai:ApiKey"]))
    builder.Services.AddHttpClient<IAiAssistant, LlmAssistant>();
else
    builder.Services.AddSingleton<IAiAssistant, RuleBasedAssistant>();

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o =>
{
    o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true, ValidIssuer = cfg["Jwt:Issuer"],
        ValidateAudience = true, ValidAudience = cfg["Jwt:Issuer"],
        ValidateLifetime = true, ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
        ClockSkew = TimeSpan.FromMinutes(1)
    };
});
builder.Services.AddAuthorization();

builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
    p.WithOrigins(cfg.GetSection("Cors:Origins").Get<string[]>() ?? Array.Empty<string>())
     .AllowAnyHeader().AllowAnyMethod()));

builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("auth", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
});

builder.Services.Configure<ForwardedHeadersOptions>(o =>
    o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDb>();
    db.Database.EnsureCreated();

    var agentEmail = cfg["Seed:AgentEmail"];
    var agentPassword = cfg["Seed:AgentPassword"];
    if (!string.IsNullOrWhiteSpace(agentEmail) && !string.IsNullOrWhiteSpace(agentPassword)
        && !db.Users.Any(u => u.Role == "agent"))
    {
        db.Users.Add(new User
        {
            Id = "UAGENT1",
            Name = string.IsNullOrWhiteSpace(cfg["Seed:AgentName"]) ? "Fincedo Agent" : cfg["Seed:AgentName"]!,
            Email = agentEmail.Trim().ToLowerInvariant(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(agentPassword),
            Role = "agent"
        });
        db.SaveChanges();
    }
}

app.UseForwardedHeaders();

app.Use(async (ctx, next) =>
{
    ctx.Response.Headers["X-Content-Type-Options"] = "nosniff";
    ctx.Response.Headers["X-Frame-Options"] = "DENY";
    ctx.Response.Headers["Referrer-Policy"] = "no-referrer";
    await next();
});

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();
