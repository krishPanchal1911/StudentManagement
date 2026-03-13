using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Backend.DTOs;
using Backend.Exceptions;
using Microsoft.IdentityModel.Tokens;

namespace Backend.Services;

public class AuthService
{
    private readonly IConfiguration _configuration;

    public AuthService(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public LoginResponseDTO Login(LoginRequestDTO request)
    {
        var configuredUsername = _configuration["AdminUser:Username"] ?? "admin";
        var configuredPassword = _configuration["AdminUser:Password"] ?? "admin123";

        if (!string.Equals(request.Username, configuredUsername, StringComparison.Ordinal) ||
            !string.Equals(request.Password, configuredPassword, StringComparison.Ordinal))
        {
            throw new ApiException(StatusCodes.Status401Unauthorized, "Invalid username or password.");
        }

        var key = _configuration["Jwt:Key"] ?? throw new InvalidOperationException("JWT key is not configured.");
        var issuer = _configuration["Jwt:Issuer"] ?? "StudentManagementSystem";
        var audience = _configuration["Jwt:Audience"] ?? "StudentManagementSystemUsers";
        var expiryMinutes = int.TryParse(_configuration["Jwt:ExpiryMinutes"], out var parsedExpiryMinutes)
            ? parsedExpiryMinutes
            : 120;

        var expiresAt = DateTime.UtcNow.AddMinutes(expiryMinutes);
        var claims = new List<Claim>
        {
            new(ClaimTypes.Name, configuredUsername),
            new(ClaimTypes.Role, "Admin")
        };

        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)),
            SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: expiresAt,
            signingCredentials: credentials);

        return new LoginResponseDTO
        {
            Token = new JwtSecurityTokenHandler().WriteToken(token),
            Username = configuredUsername,
            ExpiresAt = expiresAt
        };
    }
}
