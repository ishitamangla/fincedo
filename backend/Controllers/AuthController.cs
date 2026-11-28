using System.Security.Claims;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Fincedo.Api.Data;
using Fincedo.Api.Models;
using Fincedo.Api.Services;
using AppUser = Fincedo.Api.Models.User;

namespace Fincedo.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly AppDb _db;
    private readonly TokenService _tokens;
    public AuthController(AppDb db, TokenService tokens) { _db = db; _tokens = tokens; }

    private UserDto ToDto(AppUser u, bool withToken) =>
        new(u.Id, u.Name, u.Email, u.Role, u.Phone, u.Address, withToken ? _tokens.Create(u) : null);

    private static string? CheckPassword(string p)
    {
        if (string.IsNullOrEmpty(p) || p.Length < 8) return "Password must be at least 8 characters";
        if (!Regex.IsMatch(p, "[A-Z]")) return "Include at least one uppercase letter";
        if (!Regex.IsMatch(p, "[a-z]")) return "Include at least one lowercase letter";
        if (!Regex.IsMatch(p, "[0-9]")) return "Include at least one number";
        return null;
    }

    [EnableRateLimiting("auth"), HttpPost("register")]
    public async Task<ActionResult<UserDto>> Register(RegisterRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Name)) return BadRequest(new { message = "Full name is required" });
        if (!Regex.IsMatch(req.Email ?? "", @"^\S+@\S+\.\S+$")) return BadRequest(new { message = "Enter a valid email address" });
        var pwError = CheckPassword(req.Password);
        if (pwError != null) return BadRequest(new { message = pwError });

        var email = req.Email!.Trim().ToLowerInvariant();
        if (await _db.Users.AnyAsync(u => u.Email == email))
            return Conflict(new { message = "An account with this email already exists" });

        var user = new AppUser
        {
            Id = Ids.New("U"), Name = req.Name.Trim(), Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password), Role = "customer"
        };
        _db.Users.Add(user);
        await _db.SaveChangesAsync();
        return Ok(ToDto(user, true));
    }

    [EnableRateLimiting("auth"), HttpPost("login")]
    public async Task<ActionResult<UserDto>> Login(LoginRequest req)
    {
        var email = (req.Email ?? "").Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email);
        if (user == null || !BCrypt.Net.BCrypt.Verify(req.Password ?? "", user.PasswordHash))
            return Unauthorized(new { message = "Invalid email or password" });
        return Ok(ToDto(user, true));
    }

    [Authorize, HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me()
    {
        var user = await _db.Users.FindAsync(User.FindFirstValue(ClaimTypes.NameIdentifier));
        return user == null ? Unauthorized() : Ok(ToDto(user, false));
    }

    [Authorize, HttpPut("profile")]
    public async Task<ActionResult<UserDto>> UpdateProfile(ProfileRequest req)
    {
        var user = await _db.Users.FindAsync(User.FindFirstValue(ClaimTypes.NameIdentifier));
        if (user == null) return Unauthorized();
        if (req.Name != null && req.Name.Trim() != "") user.Name = req.Name.Trim();
        if (req.Phone != null) user.Phone = req.Phone;
        if (req.Address != null) user.Address = req.Address;
        await _db.SaveChangesAsync();
        return Ok(ToDto(user, true));
    }
}
