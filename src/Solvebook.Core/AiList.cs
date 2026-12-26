using System.Text.Json;

namespace Solvebook.Core;

/// <summary>Turns a key into something that only this Windows account can read, and back.</summary>
public interface IKeyLock
{
    string Lock(string key);
    string Open(string locked);
}

/// <summary>What the screens may know of an AI. Of the key that is only its end.</summary>
public sealed record AiInfo(string Id, string Name, string Tail, string Model, IReadOnlyList<string> Models);

/// <summary>The AIs in their order. One answers; when it fails, the next one takes over.</summary>
public sealed class AiList(string file, IKeyLock locks, HttpClient http)
{
    private sealed record Kept(string Id, string Name, string Key, string Tail, string Model, List<string> Models, string? Address);

    private readonly List<Kept> _all = File.Exists(file) ? JsonSerializer.Deserialize<List<Kept>>(File.ReadAllText(file)) ?? [] : [];

    public IReadOnlyList<AiInfo> All => [.. _all.Select(a => new AiInfo(a.Id, a.Name, a.Tail, a.Model, a.Models))];

    /// <summary>Keeps a key once it has been shown to work. With an id it takes the place of that AI's key.</summary>
    public async Task Add(string key, string? address, string? id, CancellationToken stop)
    {
        key = key.Trim();
        if (key.Length < 8 || key.Any(c => c is < '!' or > '~')) throw new AiException("This key was not accepted. Did you copy all of it?");
        var company = Company.Of(http, key, address);
        var models = await company.ModelsFor(key, stop);
        var old = _all.FindIndex(a => a.Id == id);
        var model = old >= 0 && models.Contains(_all[old].Model) ? _all[old].Model : models[0];
        var kept = new Kept(old >= 0 ? id! : Guid.NewGuid().ToString("N"), company.Name, locks.Lock(key), key[^4..], model, models, address);
        if (old >= 0) _all[old] = kept;
        else _all.Add(kept);
        Write();
    }

    public void First(string id)
    {
        var a = Find(id);
        _all.Remove(a);
        _all.Insert(0, a);
        Write();
    }

    public void Delete(string id)
    {
        if (_all.Count < 2) throw new AiException("The last AI can't be removed, because the app needs one.");
        _all.Remove(Find(id));
        Write();
    }

    public void Use(string id, string model)
    {
        var a = Find(id);
        if (!a.Models.Contains(model)) throw new AiException("This AI has no such model.");
        _all[_all.IndexOf(a)] = a with { Model = model };
        Write();
    }

    public Task Test(string id, CancellationToken stop)
    {
        var a = Find(id);
        var key = locks.Open(a.Key);
        return Company.Of(http, key, a.Address).ModelsFor(key, stop);
    }

    public async Task<string> Ask(string task, string text, IReadOnlyList<Picture> pictures, CancellationToken stop)
    {
        var what = AiTask.Find(task);
        AiException? first = null;
        foreach (var a in _all.ToList())
        {
            try
            {
                var key = locks.Open(a.Key);
                return await Company.Of(http, key, a.Address).Ask(key, a.Model, what, text, pictures, stop);
            }
            catch (AiException e)
            {
                first ??= e;
            }
        }
        throw first ?? new AiException("There is no AI yet.");
    }

    private Kept Find(string id) => _all.Find(a => a.Id == id) ?? throw new AiException("This AI is not in the list any more.");

    /// <summary>First beside the old file, then in its place, so that a crash in between can't leave half a list.</summary>
    private void Write()
    {
        File.WriteAllText(file + ".new", JsonSerializer.Serialize(_all));
        File.Move(file + ".new", file, overwrite: true);
    }
}
