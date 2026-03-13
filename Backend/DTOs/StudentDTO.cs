using System.ComponentModel.DataAnnotations;

namespace Backend.DTOs;

public class StudentDTO
{
    [Required]
    [StringLength(100, MinimumLength = 2)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [StringLength(100, MinimumLength = 2)]
    public string Department { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    [StringLength(150)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [RegularExpression("^[6-9][0-9]{9}$", ErrorMessage = "Phone must be a valid 10-digit Indian mobile number.")]
    public string Phone { get; set; } = string.Empty;
}
