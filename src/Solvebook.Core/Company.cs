using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json.Nodes;

namespace Solvebook.Core;

/// <summary>Something went wrong that the person should read.</summary>
public sealed class AiException(string message) : Exception(message);

public sealed record Picture(string Type, string Data);

/// <summary>A piece of an answer while it comes. Kind: "begin" when an AI starts, with its name, "think" for its thoughts, "text" for the answer itself.</summary>
public sealed record Piece(string Kind, string Text);

/// <summary>How one AI company is spoken to. The company shows in how its keys begin; a key is never tried out at another one.</summary>
public abstract class Company(HttpClient http, string address)
{
    protected const int MostTokens = 32000;

    public static readonly string[] Names = ["Claude", "OpenAI", "Gemini", "AI"];
    public abstract string Name { get; }
    protected abstract void Sign(HttpRequestMessage request, string key);
    protected abstract string ModelsPath { get; }
    protected abstract IEnumerable<string> Models(JsonNode answer);
    protected abstract (string Path, JsonObject Body) Question(string model, AiTask task, string text, IReadOnlyList<Picture> pictures);
    protected abstract string Answer(JsonNode answer);
    /// <summary>Changes a question so that its answer comes piece by piece, with the thoughts where the company shares them.</summary>
    protected virtual string Flowing(string path, string model, JsonObject body)
    {
        body["stream"] = true;
        return path;
    }
    /// <summary>What one event of such an answer brings, and how the answer ended once it has.</summary>
    protected abstract (string? Thought, string? Text, string? End) Read(JsonNode e);
    protected abstract string Whole { get; }

    public static Company Of(HttpClient http, string key, string? address)
    {
        if (!string.IsNullOrWhiteSpace(address)) return new OpenAi(http, Checked(address), "AI");
        if (key.StartsWith("sk-ant-", StringComparison.Ordinal)) return new Anthropic(http, "https://api.anthropic.com/v1/");
        if (key.StartsWith("AIza", StringComparison.Ordinal)) return new Google(http, "https://generativelanguage.googleapis.com/v1beta/");
        if (key.StartsWith("sk-", StringComparison.Ordinal)) return new OpenAi(http, "https://api.openai.com/v1/", "OpenAI");
        throw new AiException("ADDRESS");
    }

    /// <summary>A key only travels encrypted, except to an AI on this very PC.</summary>
    private static string Checked(string address)
    {
        if (!Uri.TryCreate(address.Trim(), UriKind.Absolute, out var uri) || !(uri.Scheme == "https" || (uri.Scheme == "http" && uri.IsLoopback)))
            throw new AiException("The address has to begin with https://, or with http://localhost for an AI on this PC.");
        return uri.ToString().TrimEnd('/') + "/";
    }

    /// <summary>The models this key can use, the one to begin with first. It costs nothing, so it is also the test of a key.</summary>
    public async Task<List<string>> ModelsFor(string key, CancellationToken stop)
    {
        var models = Models(await Send(new HttpRequestMessage(HttpMethod.Get, address + ModelsPath), key, r => Json(r, stop), stop)).ToList();
        return models.Count > 0 ? models : throw new AiException("This key works, but no model is open to it.");
    }

    public async Task<string> Ask(string key, string model, AiTask task, string text, IReadOnlyList<Picture> pictures, CancellationToken stop, Action<Piece>? heard = null)
    {
        var (path, body) = Question(model, task, text, pictures);
        if (heard is not null) path = Flowing(path, model, body);
        // an answer that can't be read is asked for once more, but not where it was already seen while it came
        for (var more = heard is null; ; more = false)
        {
            var request = new HttpRequestMessage(HttpMethod.Post, address + path) { Content = JsonContent.Create(body) };
            var answer = heard is null ? Answer(await Send(request, key, r => Json(r, stop), stop, pictures.Count > 0)) : await Send(request, key, r => Hear(r, heard, stop), stop, pictures.Count > 0);
            if (Fitting(answer, task) is { } good) return good;
            if (!more) throw new AiException("The AI's answer could not be read.");
        }
    }

    /// <summary>The answer, if it can be read and has the shape that was asked for: not every AI is held to it.</summary>
    private static string? Fitting(string answer, AiTask task)
    {
        try
        {
            return JsonNode.Parse(answer) is JsonObject o && task.Shape["properties"]!.AsObject().All(p => o.ContainsKey(p.Key)) ? o.ToJsonString() : null;
        }
        catch (System.Text.Json.JsonException)
        {
            return null;
        }
    }

    private static async Task<JsonNode> Json(HttpResponseMessage response, CancellationToken stop) =>
        await response.Content.ReadFromJsonAsync<JsonNode>(stop) ?? throw new AiException("The AI sent an empty answer.");

    /// <summary>Hands on every piece as it comes, and gives back the whole answer.</summary>
    private async Task<string> Hear(HttpResponseMessage response, Action<Piece> heard, CancellationToken stop)
    {
        var answer = new StringBuilder();
        string? end = null;
        using var lines = new StreamReader(await response.Content.ReadAsStreamAsync(stop));
        while (await lines.ReadLineAsync(stop) is { } line)
        {
            if (!line.StartsWith("data:", StringComparison.Ordinal) || line[5..].Trim() is "" or "[DONE]") continue;
            var e = JsonNode.Parse(line[5..])!;
            if (e["error"] is not null) throw new AiException("The AI stopped with an error.");
            var (thought, text, ended) = Read(e);
            if (!string.IsNullOrEmpty(thought)) heard(new("think", thought));
            if (!string.IsNullOrEmpty(text))
            {
                answer.Append(text);
                heard(new("text", text));
            }
            end = ended ?? end;
        }
        return end == Whole ? answer.ToString() : throw new AiException("The AI did not finish its answer.");
    }

    private async Task<T> Send<T>(HttpRequestMessage request, string key, Func<HttpResponseMessage, Task<T>> read, CancellationToken stop, bool pictures = false)
    {
        using (request)
        {
            Sign(request, key);
            try
            {
                // the time limit of the client counts until the answer begins; how long it takes after that is seen and can be stopped
                using var response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, stop);
                if (response.IsSuccessStatusCode) return await read(response);
                var said = await response.Content.ReadAsStringAsync(stop);
                throw new AiException(response.StatusCode switch
                {
                    HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden => "This key was not accepted. Did you copy all of it?",
                    HttpStatusCode.BadRequest when said.Contains("API key", StringComparison.OrdinalIgnoreCase) => "This key was not accepted. Did you copy all of it?",
                    HttpStatusCode.PaymentRequired => "There is no credit left for this key.",
                    HttpStatusCode.BadRequest when said.Contains("credit", StringComparison.OrdinalIgnoreCase) => "There is no credit left for this key.",
                    HttpStatusCode.TooManyRequests => "The AI has too much to do for this key right now, or its credit is used up.",
                    >= HttpStatusCode.InternalServerError => "The AI company has a problem right now.",
                    _ => $"The AI turned the question down ({(int)response.StatusCode}).{(pictures ? " Not every model reads pictures: choose another one in Settings." : "")}",
                });
            }
            catch (Exception e) when (e is HttpRequestException or IOException)
            {
                throw new AiException("The AI can't be reached. Is this PC connected to the internet?");
            }
            catch (OperationCanceledException) when (!stop.IsCancellationRequested)
            {
                throw new AiException("The AI took too long to answer.");
            }
            catch (System.Text.Json.JsonException)
            {
                throw new AiException("The AI's answer could not be read.");
            }
        }
    }

    private sealed class Anthropic(HttpClient http, string address) : Company(http, address)
    {
        public override string Name => "Claude";
        protected override string ModelsPath => "models?limit=100";
        protected override void Sign(HttpRequestMessage request, string key)
        {
            request.Headers.Add("x-api-key", key);
            request.Headers.Add("anthropic-version", "2026-10-21");
        }
        /// <summary>The list has the newest first. An Opus begins: it judges best, and a check stays at a few cents.</summary>
        protected override IEnumerable<string> Models(JsonNode answer) =>
            answer["data"]!.AsArray().Select(m => (string)m!["id"]!).OrderBy(id => id.StartsWith("claude-opus", StringComparison.Ordinal) ? 0 : 1);
        protected override (string, JsonObject) Question(string model, AiTask task, string text, IReadOnlyList<Picture> pictures) => ("messages", new JsonObject
        {
            ["model"] = model,
            ["max_tokens"] = MostTokens,
            ["system"] = task.Instructions,
            ["messages"] = new JsonArray(new JsonObject
            {
                ["role"] = "user",
                ["content"] = new JsonArray([
                    .. pictures.Select(p => (JsonNode)new JsonObject { ["type"] = "image", ["source"] = new JsonObject { ["type"] = "base64", ["media_type"] = p.Type, ["data"] = p.Data } }),
                    new JsonObject { ["type"] = "text", ["text"] = text }]),
            }),
            ["output_config"] = new JsonObject { ["format"] = new JsonObject { ["type"] = "json_schema", ["schema"] = task.Shape.DeepClone() } },
        });
        protected override string Answer(JsonNode answer) => (string?)answer["stop_reason"] == "end_turn"
            ? string.Concat(answer["content"]!.AsArray().Where(b => (string?)b!["type"] == "text").Select(b => (string?)b!["text"]))
            : throw new AiException("The AI did not finish its answer.");
        protected override string Whole => "end_turn";
        protected override string Flowing(string path, string model, JsonObject body)
        {
            // the models of 4.5 don't know this way of thinking and would refuse the question
            if (!model.Contains("-4-5", StringComparison.Ordinal)) body["thinking"] = new JsonObject { ["type"] = "adaptive", ["display"] = "summarized" };
            return base.Flowing(path, model, body);
        }
        protected override (string?, string?, string?) Read(JsonNode e) =>
            ((string?)e["delta"]?["thinking"], (string?)e["delta"]?["text"], (string?)e["delta"]?["stop_reason"]);
    }

    private sealed class OpenAi(HttpClient http, string address, string name) : Company(http, address)
    {
        private static readonly string[] Other = ["audio", "realtime", "image", "transcribe", "tts", "search", "embedding", "moderation", "whisper", "dall-e", "sora", "codex", "instruct"];
        /// <summary>DeepSeek knows no shapes, only JSON; there the shape is told in words.</summary>
        private readonly bool _shapes = !new Uri(address).Host.EndsWith("deepseek.com", StringComparison.OrdinalIgnoreCase);
        public override string Name => name;
        protected override string ModelsPath => "models";
        protected override void Sign(HttpRequestMessage request, string key) => request.Headers.Authorization = new("Bearer", key);
        protected override IEnumerable<string> Models(JsonNode answer) => (answer["data"]?.AsArray() ?? throw new AiException("No AI answered at this address. Most addresses end in /v1."))
            .Where(m => !Other.Any(((string)m!["id"]!).Contains))
            .OrderByDescending(m => name != "OpenAI" || ((string)m!["id"]!).StartsWith("gpt-", StringComparison.Ordinal))
            .ThenByDescending(m => (long?)m!["created"] ?? 0).Select(m => (string)m!["id"]!);
        protected override (string, JsonObject) Question(string model, AiTask task, string text, IReadOnlyList<Picture> pictures) => ("chat/completions", new JsonObject
        {
            ["model"] = model,
            ["messages"] = new JsonArray(
                new JsonObject { ["role"] = "system", ["content"] = _shapes ? task.Instructions : $"{task.Instructions}\n\nAnswer only with one JSON object that fits this JSON schema, every field in it:\n{task.Shape.ToJsonString()}" },
                new JsonObject
                {
                    ["role"] = "user",
                    ["content"] = new JsonArray([
                        .. pictures.Select(p => (JsonNode)new JsonObject { ["type"] = "image_url", ["image_url"] = new JsonObject { ["url"] = $"data:{p.Type};base64,{p.Data}" } }),
                        new JsonObject { ["type"] = "text", ["text"] = text }]),
                }),
            ["response_format"] = _shapes
                ? new JsonObject { ["type"] = "json_schema", ["json_schema"] = new JsonObject { ["name"] = "answer", ["strict"] = true, ["schema"] = task.Shape.DeepClone() } }
                : new JsonObject { ["type"] = "json_object" },
        });
        protected override string Answer(JsonNode answer) => (string?)answer["choices"]?[0]?["finish_reason"] == "stop"
            ? (string?)answer["choices"]![0]!["message"]?["content"] ?? throw new AiException("The AI did not answer this.")
            : throw new AiException("The AI did not finish its answer.");
        protected override string Whole => "stop";
        /// <summary>OpenAI keeps the thoughts to itself; an AI on this PC sends them as reasoning.</summary>
        protected override (string?, string?, string?) Read(JsonNode e)
        {
            var c = e["choices"]?.AsArray().FirstOrDefault();
            return ((string?)(c?["delta"]?["reasoning_content"] ?? c?["delta"]?["reasoning"]), (string?)c?["delta"]?["content"], (string?)c?["finish_reason"]);
        }
    }

    private sealed class Google(HttpClient http, string address) : Company(http, address)
    {
        public override string Name => "Gemini";
        protected override string ModelsPath => "models?pageSize=200";
        protected override void Sign(HttpRequestMessage request, string key) => request.Headers.Add("x-goog-api-key", key);
        protected override IEnumerable<string> Models(JsonNode answer) => answer["models"]!.AsArray()
            .Where(m => m!["supportedGenerationMethods"]?.AsArray().Any(x => (string?)x == "generateContent") == true)
            .Select(m => ((string)m!["name"]!).Replace("models/", "", StringComparison.Ordinal))
            .Where(id => id.StartsWith("gemini-", StringComparison.Ordinal) && !id.Contains("image") && !id.Contains("tts"))
            .OrderBy(id => id.Contains("preview") || id.Contains("exp")).ThenByDescending(id => id, StringComparer.Ordinal);
        protected override (string, JsonObject) Question(string model, AiTask task, string text, IReadOnlyList<Picture> pictures) => ($"models/{Uri.EscapeDataString(model)}:generateContent", new JsonObject
        {
            ["systemInstruction"] = new JsonObject { ["parts"] = new JsonArray(new JsonObject { ["text"] = task.Instructions }) },
            ["contents"] = new JsonArray(new JsonObject
            {
                ["role"] = "user",
                ["parts"] = new JsonArray([
                    .. pictures.Select(p => (JsonNode)new JsonObject { ["inlineData"] = new JsonObject { ["mimeType"] = p.Type, ["data"] = p.Data } }),
                    new JsonObject { ["text"] = text }]),
            }),
            ["generationConfig"] = new JsonObject { ["responseMimeType"] = "application/json", ["responseJsonSchema"] = task.Shape.DeepClone() },
        });
        protected override string Answer(JsonNode answer) => (string?)answer["candidates"]?[0]?["finishReason"] == "STOP"
            ? string.Concat(answer["candidates"]![0]!["content"]!["parts"]!.AsArray().Where(p => (bool?)p!["thought"] != true).Select(p => (string?)p!["text"]))
            : throw new AiException("The AI did not finish its answer.");
        protected override string Whole => "STOP";
        protected override string Flowing(string path, string model, JsonObject body)
        {
            if (!model.StartsWith("gemini-1", StringComparison.Ordinal) && !model.StartsWith("gemini-2.0", StringComparison.Ordinal))
                body["generationConfig"]!["thinkingConfig"] = new JsonObject { ["includeThoughts"] = true };
            return path.Replace(":generateContent", ":streamGenerateContent?alt=sse", StringComparison.Ordinal);
        }
        protected override (string?, string?, string?) Read(JsonNode e)
        {
            var c = e["candidates"]?.AsArray().FirstOrDefault();
            string Of(bool thought) => string.Concat((c?["content"]?["parts"]?.AsArray() ?? []).Where(p => ((bool?)p!["thought"] == true) == thought).Select(p => (string?)p!["text"]));
            return (Of(true), Of(false), (string?)c?["finishReason"]);
        }
    }
}
