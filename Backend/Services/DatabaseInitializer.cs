using Backend.Data;
using Npgsql;

namespace Backend.Services;

public class DatabaseInitializer
{
    private readonly DbConnection _dbConnection;

    public DatabaseInitializer(DbConnection dbConnection)
    {
        _dbConnection = dbConnection;
    }

    public async Task InitializeAsync()
    {
        await using var conn = _dbConnection.CreateConnection();
        await conn.OpenAsync();

        const string sql = """
            CREATE TABLE IF NOT EXISTS students (
                id SERIAL PRIMARY KEY,
                name TEXT NOT NULL,
                department TEXT NOT NULL,
                email TEXT NOT NULL,
                phone TEXT NOT NULL
            );

            CREATE UNIQUE INDEX IF NOT EXISTS ux_students_email
            ON students (LOWER(email));
            """;

        await using var cmd = new NpgsqlCommand(sql, conn);
        await cmd.ExecuteNonQueryAsync();
    }
}
