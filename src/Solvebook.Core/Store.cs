using Microsoft.Data.Sqlite;

namespace Solvebook.Core;

/// <summary>Keeps documents under their names in one SQLite file: each sheet, each problem, the curriculums and the groups.</summary>
public sealed class Store
{
    private readonly string _connection;

    public Store(string file)
    {
        _connection = new SqliteConnectionStringBuilder { DataSource = file, Pooling = false }.ToString();
        using var db = Open();
        Run(db, null, "PRAGMA journal_mode = WAL");
        Run(db, null, "CREATE TABLE IF NOT EXISTS document (name TEXT PRIMARY KEY, body TEXT NOT NULL) WITHOUT ROWID");
    }

    public Dictionary<string, string> Load()
    {
        using var db = Open();
        using var command = db.CreateCommand();
        command.CommandText = "SELECT name, body FROM document";
        using var reader = command.ExecuteReader();
        var all = new Dictionary<string, string>();
        while (reader.Read()) all[reader.GetString(0)] = reader.GetString(1);
        return all;
    }

    /// <summary>Writes and deletes in one go: either all of it is kept or nothing.</summary>
    public void Save(IReadOnlyDictionary<string, string> set, IEnumerable<string> delete)
    {
        using var db = Open();
        using var transaction = db.BeginTransaction();
        foreach (var (name, body) in set)
            Run(db, transaction, "INSERT INTO document VALUES ($name, $body) ON CONFLICT (name) DO UPDATE SET body = $body", ("$name", name), ("$body", body));
        foreach (var name in delete) Run(db, transaction, "DELETE FROM document WHERE name = $name", ("$name", name));
        transaction.Commit();
    }

    private SqliteConnection Open()
    {
        var db = new SqliteConnection(_connection);
        db.Open();
        return db;
    }

    private static void Run(SqliteConnection db, SqliteTransaction? transaction, string sql, params (string, string)[] values)
    {
        using var command = db.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = sql;
        foreach (var (name, value) in values) command.Parameters.AddWithValue(name, value);
        command.ExecuteNonQuery();
    }
}
