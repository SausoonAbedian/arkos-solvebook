using System.IO;
using System.Windows;
using Microsoft.Data.Sqlite;
using Solvebook.Core;
using Velopack;

namespace Solvebook.App;

public partial class App : Application
{
    private Mutex? _only;

    [STAThread]
    private static void Main()
    {
        // Installing, updating and removing start the app with words of their own; it answers them here and ends, before it touches any work.
        VelopackApp.Build().SetAutoApplyOnStartup(false).Run();
        var app = new App();
        app.InitializeComponent();
        app.Run();
    }

    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        // For tests: another folder than the one with the person's work.
        var folder = Environment.GetEnvironmentVariable("SOLVEBOOK_FOLDER") is { Length: > 0 } other
            ? Path.GetFullPath(other)
            : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Arkos Solvebook");
        // Two windows on the same work would overwrite each other.
        _only = new Mutex(true, "Arkos Solvebook " + Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(folder.ToUpperInvariant()))), out var first);
        if (!first)
        {
            MessageBox.Show("Arkos Solvebook is already open.", "Arkos Solvebook");
            Shutdown();
            return;
        }
        Directory.CreateDirectory(folder);
        var work = Path.Combine(folder, "solvebook.db");
        try
        {
            // Read all of it once: damage anywhere is said here, before a window that could not show the work.
            new Store(work).Load();
        }
        catch (SqliteException x)
        {
            MessageBox.Show($"Your work could not be opened. Nothing was changed or deleted. Keep a copy of this file before you try anything else:\n\n{work}\n\n{x.Message}", "Arkos Solvebook");
            Shutdown();
            return;
        }
        new MainWindow(folder, e.Args.FirstOrDefault(a => a.EndsWith(".arkos", StringComparison.OrdinalIgnoreCase))).Show();
    }
}
