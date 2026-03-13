using Backend.DTOs;
using Backend.Models;
using Backend.Data;
using Backend.Exceptions;
using Npgsql;
using System.Text;

namespace Backend.Services;

public class StudentService
{
    private readonly DbConnection _dbConnection;

    public StudentService(DbConnection dbConnection)
    {
        _dbConnection = dbConnection;
    }

    public async Task<PagedResponseDTO<Student>> GetAllAsync(StudentQueryDTO query)
    {
        var students = new List<Student>();
        await using var conn = _dbConnection.CreateConnection();
        await conn.OpenAsync();

        var normalizedSearch = query.Search?.Trim() ?? string.Empty;
        var normalizedDepartment = query.Department?.Trim() ?? string.Empty;
        var sortColumn = ResolveSortColumn(query.SortBy ?? string.Empty);
        var sortDirection = string.Equals(query.SortDirection, "desc", StringComparison.OrdinalIgnoreCase) ? "DESC" : "ASC";

        var whereBuilder = new StringBuilder(" WHERE 1 = 1 ");
        var parameters = new List<NpgsqlParameter>();

        if (!string.IsNullOrWhiteSpace(normalizedSearch))
        {
            whereBuilder.Append(" AND (name ILIKE @search OR email ILIKE @search OR department ILIKE @search OR phone ILIKE @search) ");
            parameters.Add(new NpgsqlParameter("@search", $"%{normalizedSearch}%"));
        }

        if (!string.IsNullOrWhiteSpace(normalizedDepartment))
        {
            whereBuilder.Append(" AND department ILIKE @department ");
            parameters.Add(new NpgsqlParameter("@department", $"%{normalizedDepartment}%"));
        }

        var countSql = $"SELECT COUNT(*) FROM students {whereBuilder}";
        await using var countCmd = new NpgsqlCommand(countSql, conn);
        countCmd.Parameters.AddRange(parameters.Select(CloneParameter).ToArray());
        var totalCount = Convert.ToInt32(await countCmd.ExecuteScalarAsync());

        var offset = (query.PageNumber - 1) * query.PageSize;
        var sql = $"""
            SELECT id, name, department, email, phone
            FROM students
            {whereBuilder}
            ORDER BY {sortColumn} {sortDirection}, id ASC
            LIMIT @pageSize OFFSET @offset
            """;
        await using var cmd = new NpgsqlCommand(sql, conn);
        cmd.Parameters.AddRange(parameters.Select(CloneParameter).ToArray());
        cmd.Parameters.AddWithValue("@pageSize", query.PageSize);
        cmd.Parameters.AddWithValue("@offset", offset);

        await using var reader = await cmd.ExecuteReaderAsync();

        while (await reader.ReadAsync())
        {
            students.Add(new Student
            {
                Id = reader.GetInt32(0),
                Name = reader.GetString(1),
                Department = reader.GetString(2),
                Email = reader.GetString(3),
                Phone = reader.GetString(4)
            });
        }

        return new PagedResponseDTO<Student>
        {
            Items = students,
            PageNumber = query.PageNumber,
            PageSize = query.PageSize,
            TotalCount = totalCount,
            TotalPages = totalCount == 0 ? 0 : (int)Math.Ceiling(totalCount / (double)query.PageSize)
        };
    }

    public async Task<Student?> GetByIdAsync(int id)
    {
        await using var conn = _dbConnection.CreateConnection();
        await conn.OpenAsync();

        const string sql = "SELECT id, name, department, email, phone FROM students WHERE id = @id";
        await using var cmd = new NpgsqlCommand(sql, conn);
        cmd.Parameters.AddWithValue("@id", id);

        await using var reader = await cmd.ExecuteReaderAsync();
        if (await reader.ReadAsync())
        {
            return new Student
            {
                Id = reader.GetInt32(0),
                Name = reader.GetString(1),
                Department = reader.GetString(2),
                Email = reader.GetString(3),
                Phone = reader.GetString(4)
            };
        }

        return null;
    }

    public async Task<int> CreateAsync(StudentDTO dto)
    {
        var normalizedDto = NormalizeStudent(dto);
        await using var conn = _dbConnection.CreateConnection();
        await conn.OpenAsync();

        if (await EmailExistsAsync(conn, normalizedDto.Email))
        {
            throw new ApiException(StatusCodes.Status409Conflict, "A student with this email already exists.");
        }

        const string sql = @"INSERT INTO students (name, department, email, phone)
                             VALUES (@name, @department, @email, @phone)
                             RETURNING id";
        await using var cmd = new NpgsqlCommand(sql, conn);
        cmd.Parameters.AddWithValue("@name", normalizedDto.Name);
        cmd.Parameters.AddWithValue("@department", normalizedDto.Department);
        cmd.Parameters.AddWithValue("@email", normalizedDto.Email);
        cmd.Parameters.AddWithValue("@phone", normalizedDto.Phone);

        var result = await cmd.ExecuteScalarAsync();
        return Convert.ToInt32(result);
    }

    public async Task<bool> UpdateAsync(int id, StudentDTO dto)
    {
        var normalizedDto = NormalizeStudent(dto);
        await using var conn = _dbConnection.CreateConnection();
        await conn.OpenAsync();

        if (await GetByIdAsync(id) == null)
        {
            return false;
        }

        if (await EmailExistsAsync(conn, normalizedDto.Email, id))
        {
            throw new ApiException(StatusCodes.Status409Conflict, "A student with this email already exists.");
        }

        const string sql = @"UPDATE students
                             SET name = @name, department = @department, email = @email, phone = @phone
                             WHERE id = @id";
        await using var cmd = new NpgsqlCommand(sql, conn);
        cmd.Parameters.AddWithValue("@id", id);
        cmd.Parameters.AddWithValue("@name", normalizedDto.Name);
        cmd.Parameters.AddWithValue("@department", normalizedDto.Department);
        cmd.Parameters.AddWithValue("@email", normalizedDto.Email);
        cmd.Parameters.AddWithValue("@phone", normalizedDto.Phone);

        var rows = await cmd.ExecuteNonQueryAsync();
        return rows > 0;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        await using var conn = _dbConnection.CreateConnection();
        await conn.OpenAsync();

        const string sql = "DELETE FROM students WHERE id = @id";
        await using var cmd = new NpgsqlCommand(sql, conn);
        cmd.Parameters.AddWithValue("@id", id);

        var rows = await cmd.ExecuteNonQueryAsync();
        return rows > 0;
    }

    private static string ResolveSortColumn(string sortBy)
    {
        return sortBy.Trim().ToLowerInvariant() switch
        {
            "name" => "name",
            "department" => "department",
            "email" => "email",
            "phone" => "phone",
            _ => "id"
        };
    }

    private static StudentDTO NormalizeStudent(StudentDTO dto)
    {
        return new StudentDTO
        {
            Name = dto.Name.Trim(),
            Department = dto.Department.Trim(),
            Email = dto.Email.Trim().ToLowerInvariant(),
            Phone = new string(dto.Phone.Where(char.IsDigit).ToArray())
        };
    }

    private static NpgsqlParameter CloneParameter(NpgsqlParameter parameter)
    {
        return new NpgsqlParameter(parameter.ParameterName, parameter.Value);
    }

    private static async Task<bool> EmailExistsAsync(NpgsqlConnection conn, string email, int? excludeId = null)
    {
        var sql = "SELECT COUNT(*) FROM students WHERE LOWER(email) = @email";
        if (excludeId.HasValue)
        {
            sql += " AND id <> @excludeId";
        }

        await using var cmd = new NpgsqlCommand(sql, conn);
        cmd.Parameters.AddWithValue("@email", email.ToLowerInvariant());
        if (excludeId.HasValue)
        {
            cmd.Parameters.AddWithValue("@excludeId", excludeId.Value);
        }

        var count = Convert.ToInt32(await cmd.ExecuteScalarAsync());
        return count > 0;
    }
}
