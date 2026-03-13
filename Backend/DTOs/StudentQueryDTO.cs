using System.ComponentModel.DataAnnotations;

namespace Backend.DTOs;

public class StudentQueryDTO
{
    [Range(1, int.MaxValue)]
    public int PageNumber { get; set; } = 1;

    [Range(1, 50)]
    public int PageSize { get; set; } = 5;

    public string? Search { get; set; }
    public string? Department { get; set; }
    public string? SortBy { get; set; }
    public string? SortDirection { get; set; }
}
