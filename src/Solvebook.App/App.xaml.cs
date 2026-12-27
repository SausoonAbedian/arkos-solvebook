using System.IO;
using System.Windows;

namespace Solvebook.App;

public partial class App : Application
{
    private Mutex? _only;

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
        new MainWindow(folder, e.Args.FirstOrDefault(a => a.EndsWith(".arkos", StringComparison.OrdinalIgnoreCase))).Show();
    }
}
