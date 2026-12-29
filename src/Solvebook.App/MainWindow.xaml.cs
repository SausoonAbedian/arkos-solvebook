using System.ComponentModel;
using System.Globalization;
using System.IO;
using System.Net.Http;
using System.Text.Json;
using System.Windows;
using Microsoft.Web.WebView2.Core;
using Microsoft.Win32;
using Solvebook.Core;
using Velopack;
using Velopack.Sources;

namespace Solvebook.App;

/// <summary>A thin window that shows the screens, and the door through which they reach storage, files and the AIs.</summary>
public partial class MainWindow : Window
{
    private const string Host = "solvebook.example";
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    private static readonly Dictionary<string, string> Kinds = new() { [".tex"] = "LaTeX|*.tex", [".arkos"] = "Arkos file|*.arkos", [".png"] = "Picture|*.png", [".svg"] = "Picture|*.svg", [".pdf"] = "PDF|*.pdf" };

    private readonly string _folder;
    private readonly Store _store;
    private readonly AiList _ais;
    private readonly HttpClient _http = new() { Timeout = TimeSpan.FromMinutes(4) };
    private CancellationTokenSource _asking = new();
    private string? _file;
    private bool _saved;
    private bool _closing;
    // For tests: a folder with a newer version, instead of the releases on GitHub.
    private readonly UpdateManager _updates = new(Environment.GetEnvironmentVariable("SOLVEBOOK_UPDATES") is { Length: > 0 } folder
        ? new SimpleFileSource(new DirectoryInfo(folder))
        : new GithubSource("https://github.com/SausoonAbedian/arkos-solvebook", null, false));
    private UpdateInfo? _newer;
    private UpdateInfo? _fetched;
    private bool _update;

    public MainWindow(string folder, string? file)
    {
        (_folder, _file) = (folder, file);
        _store = new Store(Path.Combine(folder, "solvebook.db"));
        _ais = new AiList(Path.Combine(folder, "ais.json"), new WindowsLock(), _http);
        InitializeComponent();
        Loaded += async (_, _) => await Begin();
    }

    private async Task Begin()
    {
        try
        {
            await View.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null, Path.Combine(_folder, "window")));
        }
        catch (WebView2RuntimeNotFoundException)
        {
            MessageBox.Show("Arkos Solvebook needs Microsoft's WebView2, which is missing on this PC. It is free, at developer.microsoft.com/microsoft-edge/webview2.", "Arkos Solvebook");
            Close();
            return;
        }
        var web = View.CoreWebView2;
        web.Settings.AreDefaultContextMenusEnabled = false;
        web.Settings.AreBrowserAcceleratorKeysEnabled = false;
        web.Settings.IsStatusBarEnabled = false;
        web.Settings.IsPasswordAutosaveEnabled = false;
        web.Settings.IsGeneralAutofillEnabled = false;
        web.Settings.IsZoomControlEnabled = false;
        web.Settings.AreDevToolsEnabled = System.Diagnostics.Debugger.IsAttached;
        web.SetVirtualHostNameToFolderMapping(Host, Path.Combine(AppContext.BaseDirectory, "screens"), CoreWebView2HostResourceAccessKind.Deny);
        // The window shows the app's own pages and nothing else.
        web.NavigationStarting += (_, e) => e.Cancel = !Own(e.Uri);
        web.NewWindowRequested += (_, e) => e.Handled = true;
        web.PermissionRequested += (_, e) => e.State = CoreWebView2PermissionState.Deny;
        web.WebMessageReceived += Received;
        web.Navigate($"https://{Host}/index.html");
    }

    private static bool Own(string address) => Uri.TryCreate(address, UriKind.Absolute, out var uri) && uri.Scheme == "https" && uri.Host == Host;

    private async void Received(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (!Own(e.Source)) return;
        var message = JsonSerializer.Deserialize<Message>(e.WebMessageAsJson, Json)!;
        object answer;
        try
        {
            answer = new { message.Id, Value = await Do(message.Id, message.Name, message.Args) };
        }
        catch (OperationCanceledException)
        {
            answer = new { message.Id, Error = "STOPPED" };
        }
        catch (Exception x)
        {
            // What an AiException says is written for the person; anything else is said as it is, so that it can be reported.
            answer = new { message.Id, Error = x is AiException ? x.Message : $"Something went wrong: {x.Message}" };
        }
        if (!_saved) View.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(answer, Json));
    }

    /// <summary>A piece of an answer, for the screens to show while the rest is still coming.</summary>
    private void Tell(int id, Piece piece)
    {
        if (!_saved) View.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(new { id, piece }, Json));
    }

    private async Task<object?> Do(int id, string name, JsonElement args)
    {
        switch (name)
        {
            case "load": return await Task.Run(_store.Load);
            case "save":
                var save = args.Deserialize<SaveArgs>(Json)!;
                await Task.Run(() => _store.Save(save.Set, save.Del));
                return null;
            case "ais": return _ais.All;
            case "addAi":
                var add = args.Deserialize<AddArgs>(Json)!;
                await _ais.Add(add.Key, add.Address, add.Id, CancellationToken.None, add.Name);
                return _ais.All;
            case "setAi":
                var set = args.Deserialize<SetArgs>(Json)!;
                if (set.Do == "first") _ais.First(set.Id);
                else if (set.Do == "delete") _ais.Delete(set.Id);
                else if (set.Do is "on" or "off") _ais.Turn(set.Id, set.Do == "off");
                else _ais.Use(set.Id, set.Model ?? "");
                return _ais.All;
            case "testAi":
                await _ais.Test(args.GetProperty("id").GetString()!, CancellationToken.None);
                return null;
            case "ask":
                var ask = args.Deserialize<AskArgs>(Json)!;
                _asking = new CancellationTokenSource();
                return await _ais.Ask(ask.Task, ask.Text, ask.Pictures ?? [], _asking.Token, ask.Watch ? p => Tell(id, p) : null);
            case "stop":
                await _asking.CancelAsync();
                return null;
            case "saveFile":
                var file = args.Deserialize<FileArgs>(Json)!;
                if (AskWhere(file.Name) is not { } path) return false;
                if (file.Text) await File.WriteAllTextAsync(path, file.Data);
                else await File.WriteAllBytesAsync(path, Convert.FromBase64String(file.Data));
                return true;
            case "savePdf":
                var pdf = args.Deserialize<PdfArgs>(Json)!;
                if (AskWhere(pdf.Name) is not { } target) return false;
                var print = View.CoreWebView2.Environment.CreatePrintSettings();
                (print.PageWidth, print.PageHeight) = (pdf.Width / 25.4, pdf.Height / 25.4);
                print.MarginTop = print.MarginBottom = print.MarginLeft = print.MarginRight = 0;
                print.ShouldPrintBackgrounds = true;
                return await View.CoreWebView2.PrintToPdfAsync(target, print) ? true : throw new AiException("The PDF could not be written. Is it open somewhere?");
            case "wordText":
                using (var stream = new MemoryStream(Convert.FromBase64String(args.GetProperty("data").GetString()!))) return WordFile.Text(stream);
            case "opened":
                var opened = _file;
                _file = null;
                return opened is null ? null : await File.ReadAllTextAsync(opened);
            case "newVersion":
                _newer = _updates.IsInstalled ? await _updates.CheckForUpdatesAsync() : null;
                return _newer?.TargetFullRelease.Version.ToString();
            case "update":
                var newer = _newer ?? throw new AiException("There is no newer version.");
                await _updates.DownloadUpdatesAsync(newer);
                _fetched = newer;
                return null;
            case "restart":
                _update = _fetched is not null;
                _ = Dispatcher.BeginInvoke(Close);
                return null;
            case "closed":
                // A save that was stuck got through after the person chose to stay.
                if (!_closing) return null;
                _saved = true;
                _ = Dispatcher.BeginInvoke(Close);
                return null;
            default: throw new AiException("Unknown request.");
        }
    }

    private string? AskWhere(string name)
    {
        var kind = Path.GetExtension(name).ToLower(CultureInfo.InvariantCulture);
        var clean = string.Concat(name.Select(c => Path.GetInvalidFileNameChars().Contains(c) ? '-' : c));
        var dialog = new SaveFileDialog { FileName = clean, DefaultExt = kind, Filter = Kinds.GetValueOrDefault(kind, "File|*.*") };
        return dialog.ShowDialog(this) == true ? dialog.FileName : null;
    }

    /// <summary>The screens first write what is not saved yet, then the window closes. If they don't confirm within three seconds, the person is asked, so that no work is lost silently.</summary>
    protected override async void OnClosing(CancelEventArgs e)
    {
        base.OnClosing(e);
        if (_saved || View.CoreWebView2 is null) return;
        e.Cancel = true;
        if (_closing) return;
        _closing = true;
        View.CoreWebView2.PostWebMessageAsJson("""{"id":0}""");
        await Task.Delay(3000);
        if (!_saved && MessageBox.Show(this, "Your last changes may not be saved. Close anyway and lose them?", "Arkos Solvebook", MessageBoxButton.YesNo, MessageBoxImage.Warning, MessageBoxResult.No) == MessageBoxResult.Yes)
        {
            _saved = true;
            Close();
        }
        _closing = false;
        if (!_saved) _update = false;
    }

    /// <summary>The new version is put in only now, when everything is saved: Velopack ends an app that is still open after a minute.</summary>
    protected override void OnClosed(EventArgs e)
    {
        base.OnClosed(e);
        if (!_update) return;
        try
        {
            // Not silent: it shows that something is going on, so that nobody opens the app in between.
            _updates.WaitExitThenApplyUpdates(_fetched!, silent: false, restart: true);
        }
        catch (Exception x)
        {
            MessageBox.Show($"The new version could not be put in. Your work is saved. Open the app again.\n\n{x.Message}", "Arkos Solvebook");
        }
    }

    private sealed record Message(int Id, string Name, JsonElement Args);
    private sealed record SaveArgs(Dictionary<string, string> Set, List<string> Del);
    private sealed record AddArgs(string Key, string? Address, string? Id, string? Name);
    private sealed record SetArgs(string Id, string Do, string? Model);
    private sealed record AskArgs(string Task, string Text, List<Picture>? Pictures, bool Watch);
    private sealed record FileArgs(string Name, string Data, bool Text);
    private sealed record PdfArgs(string Name, double Width, double Height);
}
