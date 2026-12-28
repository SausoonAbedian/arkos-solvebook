using System.IO.Compression;
using System.Net;
using System.Text;
using System.Text.Json.Nodes;
using Solvebook.Core;

namespace Solvebook.Tests;

public sealed class CoreTests : IDisposable
{
    private readonly string _folder = Directory.CreateTempSubdirectory("solvebook-test").FullName;
    public void Dispose() => Directory.Delete(_folder, true);

    private sealed class Reversed : IKeyLock
    {
        public string Lock(string key) => new([.. key.Reverse()]);
        public string Open(string locked) => new([.. locked.Reverse()]);
    }

    /// <summary>Stands in for the internet and remembers what was sent.</summary>
    private sealed class Web(Func<HttpRequestMessage, string, (HttpStatusCode, string)> answer) : HttpMessageHandler
    {
        public List<(HttpRequestMessage Request, string Body)> Sent { get; } = [];
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken stop)
        {
            var body = request.Content is null ? "" : await request.Content.ReadAsStringAsync(stop);
            Sent.Add((request, body));
            var (status, text) = answer(request, body);
            return new HttpResponseMessage(status) { Content = new StringContent(text, Encoding.UTF8, "application/json") };
        }
    }
    private const string Models = """{"data":[{"id":"claude-sonnet-5-6"},{"id":"claude-opus-5-6"},{"id":"claude-opus-5-5"}]}""";
    private static string Said(string json, string reason = "end_turn") =>
        new JsonObject { ["stop_reason"] = reason, ["content"] = new JsonArray(new JsonObject { ["type"] = "thinking", ["thinking"] = "" }, new JsonObject { ["type"] = "text", ["text"] = json }) }.ToJsonString();
    private AiList List(Web web) => new(Path.Combine(_folder, "ais.json"), new Reversed(), new HttpClient(web));
    private static CancellationToken Now => TestContext.Current.CancellationToken;

    [Fact]
    public void Documents_survive_and_a_save_is_all_or_nothing()
    {
        var file = Path.Combine(_folder, "a.db");
        new Store(file).Save(new Dictionary<string, string> { ["a"] = "1", ["b"] = "∠ × 'quoted'" }, []);
        var store = new Store(file);
        store.Save(new Dictionary<string, string> { ["a"] = "2" }, ["b", "never there"]);
        Assert.Equal([new("a", "2")], store.Load());
        Assert.ThrowsAny<Exception>(() => store.Save(new Dictionary<string, string> { ["a"] = "3", ["c"] = null! }, []));
        Assert.Equal([new("a", "2")], new Store(file).Load());
    }

    [Fact]
    public void A_damaged_file_is_refused_and_left_as_it_was()
    {
        var file = Path.Combine(_folder, "a.db");
        new Store(file).Save(Enumerable.Range(0, 500).ToDictionary(i => "n" + i, _ => new string('x', 500)), []);
        var whole = File.ReadAllBytes(file);
        foreach (var damaged in new[] { "not a database at all, but long enough to be read"u8.ToArray(), whole[..(whole.Length / 2)] })
        {
            File.WriteAllBytes(file, damaged);
            Assert.Throws<Microsoft.Data.Sqlite.SqliteException>(() => new Store(file).Load());
            Assert.Equal(damaged, File.ReadAllBytes(file));
        }
    }

    [Fact]
    public async Task A_key_is_kept_locked_and_only_its_end_is_shown()
    {
        var web = new Web((_, _) => (HttpStatusCode.OK, Models));
        var list = List(web);
        await list.Add(" sk-ant-secret-3F7Q ", null, null, Now);
        var ai = Assert.Single(List(web).All);
        Assert.Equal(("Claude", "3F7Q", "claude-opus-5-6"), (ai.Name, ai.Tail, ai.Model));
        Assert.DoesNotContain("sk-ant-secret", await File.ReadAllTextAsync(Path.Combine(_folder, "ais.json"), Now), StringComparison.Ordinal);
        Assert.Equal("sk-ant-secret-3F7Q", Assert.Single(web.Sent[0].Request.Headers.GetValues("x-api-key")));
    }

    [Fact]
    public async Task A_bad_key_is_not_kept_and_an_unknown_one_goes_nowhere()
    {
        var web = new Web((_, _) => (HttpStatusCode.Unauthorized, "{}"));
        var list = List(web);
        Assert.Contains("not accepted", (await Assert.ThrowsAsync<AiException>(() => list.Add("sk-ant-wrong-key", null, null, Now))).Message, StringComparison.Ordinal);
        web.Sent.Clear();
        Assert.Equal("ADDRESS", (await Assert.ThrowsAsync<AiException>(() => list.Add("unknown-key-123", null, null, Now))).Message);
        await Assert.ThrowsAsync<AiException>(() => list.Add("unknown-key-123", "http://example.com/v1", null, Now));
        await Assert.ThrowsAsync<AiException>(() => list.Add("short", null, null, Now));
        Assert.Empty(web.Sent);
        Assert.Empty(list.All);
    }

    [Fact]
    public async Task Each_company_is_only_sent_its_own_key()
    {
        var web = new Web((r, _) => (HttpStatusCode.OK, r.RequestUri!.Host.Contains("google", StringComparison.Ordinal)
            ? """{"models":[{"name":"models/gemini-3-pro","supportedGenerationMethods":["generateContent"]}]}"""
            : """{"data":[{"id":"gpt-6","created":2},{"id":"gpt-6-audio","created":3}]}"""));
        var list = List(web);
        await list.Add("sk-openai-key", null, null, Now);
        await list.Add("AIza-google-key", null, null, Now);
        await list.Add("other-key-1234", "http://localhost:1234/v1", null, Now);
        Assert.Equal(["api.openai.com", "generativelanguage.googleapis.com", "localhost"], web.Sent.Select(s => s.Request.RequestUri!.Host));
        Assert.Equal(["gpt-6", "gemini-3-pro", "gpt-6"], list.All.Select(a => a.Model));
        Assert.Equal([null, null, "http://localhost:1234/v1"], list.All.Select(a => a.Address));
        Assert.DoesNotContain(web.Sent, s => s.Request.RequestUri!.Query.Contains("key", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public async Task An_AI_can_be_renamed_without_its_key_and_the_key_goes_to_no_other_address()
    {
        var web = new Web((_, _) => (HttpStatusCode.OK, Models));
        var list = List(web);
        await list.Add("sk-ant-key-1111", null, null, Now);
        var id = list.All[0].Id;
        web.Sent.Clear();
        await list.Add("", null, id, Now, " Mine ");
        Assert.Contains("paste the key", (await Assert.ThrowsAsync<AiException>(() => list.Add("", "https://example.com/v1", id, Now, "Mine"))).Message, StringComparison.Ordinal);
        Assert.Empty(web.Sent);
        Assert.Equal(("Mine", "1111"), (List(web).All[0].Name, List(web).All[0].Tail));
        await list.Add("sk-ant-key-2222", null, id, Now);
        Assert.Equal(("Mine", "2222"), (list.All[0].Name, list.All[0].Tail));
        await list.Add("", null, id, Now, "Claude");
        await list.Add("local-key-3333", "http://localhost:1234/v1", id, Now);
        Assert.Equal("AI", list.All[0].Name);
        await list.Add("local-key-4444", "http://localhost:1234/v1", null, Now, "Nemotron");
        Assert.Equal("Nemotron", list.All[1].Name);
    }

    [Fact]
    public async Task An_address_without_an_AI_is_said_plainly()
    {
        var list = List(new Web((_, _) => (HttpStatusCode.OK, """{"error":"Unexpected endpoint or method. (GET /models)"}""")));
        Assert.Contains("/v1", (await Assert.ThrowsAsync<AiException>(() => list.Add("lm-studio", "http://localhost:1234", null, Now))).Message, StringComparison.Ordinal);
        Assert.Empty(list.All);
    }

    [Fact]
    public async Task When_the_first_AI_fails_the_next_one_takes_over()
    {
        var down = false;
        var web = new Web((r, _) => r.Method == HttpMethod.Get ? (HttpStatusCode.OK, Models)
            : down && r.Headers.GetValues("x-api-key").Single().EndsWith('1') ? (HttpStatusCode.InternalServerError, "") : (HttpStatusCode.OK, Said("""{"say":"Look at x."}""")));
        var list = List(web);
        await list.Add("sk-ant-key-1", null, null, Now);
        await list.Add("sk-ant-key-2", null, null, Now);
        down = true;
        Assert.Equal("Look at x.", (string?)JsonNode.Parse(await list.Ask("hint", "2x = 4", [new Picture("image/png", "AAAA")], Now))!["say"]);
        var body = JsonNode.Parse(web.Sent[^1].Body)!;
        Assert.Equal("json_schema", (string?)body["output_config"]!["format"]!["type"]);
        Assert.Equal(["image", "text"], body["messages"]![0]!["content"]!.AsArray().Select(c => (string?)c!["type"]));
        // one that is turned off is not asked, also not when another one fails, and it stays off with a new key
        var second = list.All[1].Id;
        list.Turn(second, true);
        await list.Add("sk-ant-key-3", null, second, Now);
        list = List(web);
        Assert.Equal([false, true], list.All.Select(a => a.Off));
        web.Sent.Clear();
        await Assert.ThrowsAsync<AiException>(() => list.Ask("hint", "2x = 4", [], Now));
        Assert.Single(web.Sent);
        list.Turn(list.All[0].Id, true);
        Assert.StartsWith("Turn on", (await Assert.ThrowsAsync<AiException>(() => list.Ask("hint", "2x = 4", [], Now))).Message, StringComparison.Ordinal);
        list.Turn(second, false);
        await list.Ask("hint", "2x = 4", [], Now);
        list.Delete(list.All[0].Id);
        list.Delete(list.All[0].Id);
        Assert.Empty(List(web).All);
        Assert.Contains("Settings", (await Assert.ThrowsAsync<AiException>(() => list.Ask("hint", "2x = 4", [], Now))).Message, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("sk-ant-key-1", null, """
        event: content_block_delta
        data: {"type":"content_block_delta","delta":{"type":"thinking_delta","thinking":"Hm. "}}

        data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"{\"say\":"}}
        data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"\"Hi\"}"}}
        data: {"type":"message_delta","delta":{"stop_reason":"end_turn"}}
        """)]
    [InlineData("local-key-1", "http://localhost:1234/v1", """
        data: {"choices":[{"delta":{"role":"assistant","reasoning_content":"Hm. "},"finish_reason":null}]}
        data: {"choices":[{"delta":{"content":"{\"say\":"}}]}
        data: {"choices":[{"delta":{"content":"\"Hi\"}"}}]}
        data: {"choices":[{"delta":{},"finish_reason":"stop"}]}
        data: {"choices":[],"usage":{}}
        data: [DONE]
        """)]
    [InlineData("AIza-key-1", null, """
        data: {"candidates":[{"content":{"parts":[{"thought":true,"text":"Hm. "}]}}]}
        data: {"candidates":[{"content":{"parts":[{"text":"{\"say\":"}]}}]}
        data: {"candidates":[{"content":{"parts":[{"text":"\"Hi\"}"}]},"finishReason":"STOP"}]}
        """)]
    public async Task An_answer_is_heard_piece_by_piece(string key, string? address, string stream)
    {
        var models = key.StartsWith("AIza", StringComparison.Ordinal) ? """{"models":[{"name":"models/gemini-3-pro","supportedGenerationMethods":["generateContent"]}]}""" : Models;
        var web = new Web((r, _) => (HttpStatusCode.OK, r.Method == HttpMethod.Get ? models : stream));
        var list = List(web);
        await list.Add(key, address, null, Now);
        List<Piece> heard = [];
        Assert.Equal("Hi", (string?)JsonNode.Parse(await list.Ask("hint", "x", [], Now, heard.Add))!["say"]);
        Assert.Equal(["begin", "think", "text", "text"], heard.Select(p => p.Kind));
        Assert.Equal("Hm. ", heard[1].Text);
        // what breaks off is not an answer
        var half = List(new Web((r, _) => (HttpStatusCode.OK, r.Method == HttpMethod.Get ? models : string.Join('\n', stream.Split('\n').Where(l => !l.Contains("stop", StringComparison.OrdinalIgnoreCase))))));
        await Assert.ThrowsAsync<AiException>(() => half.Ask("hint", "x", [], Now, heard.Add));
    }

    [Fact]
    public async Task DeepSeek_is_asked_in_the_only_way_it_accepts()
    {
        // it knows no json_schema, and wants the word JSON and the shape in the instructions
        var said = """{"say":"Look at x."}""";
        var web = new Web((r, body) => r.Method == HttpMethod.Get ? (HttpStatusCode.OK, """{"data":[{"id":"deepseek-flash"}]}""")
            : body.Contains("json_schema", StringComparison.Ordinal) ? (HttpStatusCode.BadRequest, """{"error":{"message":"This response_format type is unavailable now"}}""")
            : (HttpStatusCode.OK, new JsonObject { ["choices"] = new JsonArray(new JsonObject { ["finish_reason"] = "stop", ["message"] = new JsonObject { ["content"] = said } }) }.ToJsonString()));
        var list = List(web);
        await list.Add("sk-deepseek-key", "https://api.deepseek.com", null, Now);
        Assert.Equal("Look at x.", (string?)JsonNode.Parse(await list.Ask("hint", "2x = 4", [], Now))!["say"]);
        var body = JsonNode.Parse(web.Sent[^1].Body)!;
        Assert.Equal("json_object", (string?)body["response_format"]!["type"]);
        Assert.Contains("JSON", (string?)body["messages"]![0]!["content"], StringComparison.Ordinal);
        Assert.Contains("\"say\"", (string?)body["messages"]![0]!["content"], StringComparison.Ordinal);
        // nothing makes it keep to the shape, so an answer in another shape is not used
        said = """{"hint":"Look at x."}""";
        await Assert.ThrowsAsync<AiException>(() => list.Ask("hint", "2x = 4", [], Now));
    }

    [Fact]
    public async Task An_answer_that_cannot_be_read_is_asked_for_once_more()
    {
        // what an AI that is held to no shape can send: a lone backslash of a formula breaks the whole answer
        Queue<string> says = new(["""{"say":"Use $\angle AOB$."}""", """{"say":"Look at x."}"""]);
        var web = new Web((r, _) => (HttpStatusCode.OK, r.Method == HttpMethod.Get ? Models : Said(says.Count > 1 ? says.Dequeue() : says.Peek())));
        var list = List(web);
        await list.Add("sk-ant-key-1", null, null, Now);
        web.Sent.Clear();
        Assert.Equal("Look at x.", (string?)JsonNode.Parse(await list.Ask("hint", "x", [], Now))!["say"]);
        Assert.Equal(2, web.Sent.Count);
        // once more, and not for ever: every answer is paid
        says = new(["not json"]);
        web.Sent.Clear();
        await Assert.ThrowsAsync<AiException>(() => list.Ask("hint", "x", [], Now));
        Assert.Equal(2, web.Sent.Count);
    }

    [Fact]
    public async Task An_AI_that_reads_no_pictures_is_named_as_a_reason()
    {
        var list = List(new Web((r, _) => r.Method == HttpMethod.Get ? (HttpStatusCode.OK, Models) : (HttpStatusCode.BadRequest, "{}")));
        await list.Add("sk-ant-key-1", null, null, Now);
        Assert.Contains("pictures", (await Assert.ThrowsAsync<AiException>(() => list.Ask("hint", "x", [new Picture("image/jpeg", "AAAA")], Now))).Message, StringComparison.Ordinal);
        Assert.DoesNotContain("pictures", (await Assert.ThrowsAsync<AiException>(() => list.Ask("hint", "x", [], Now))).Message, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("""{"state":"right"}""", "max_tokens")]
    [InlineData("not json", "end_turn")]
    [InlineData("[]", "end_turn")]
    public async Task Half_an_answer_is_never_used(string text, string reason)
    {
        var list = List(new Web((r, _) => (HttpStatusCode.OK, r.Method == HttpMethod.Get ? Models : Said(text, reason))));
        await list.Add("sk-ant-key-1", null, null, Now);
        await Assert.ThrowsAsync<AiException>(() => list.Ask("check", "x", [], Now));
    }

    [Theory]
    [InlineData("check"), InlineData("hint"), InlineData("solve"), InlineData("problems"), InlineData("making"), InlineData("curriculum")]
    public void Every_shape_is_closed_all_the_way_down(string task)
    {
        static void Look(JsonNode? n)
        {
            if (n is JsonArray a) foreach (var x in a) Look(x);
            if (n is not JsonObject o) return;
            if ((o["type"] as JsonValue)?.ToString() == "object")
            {
                Assert.False((bool)o["additionalProperties"]!);
                Assert.Equal(o["properties"]!.AsObject().Select(p => p.Key), o["required"]!.AsArray().Select(r => (string)r!));
            }
            foreach (var (_, x) in o) Look(x);
        }
        Look(AiTask.Find(task).Shape);
    }

    [Fact]
    public void The_text_of_a_word_file_is_read()
    {
        static MemoryStream Zip(string name, string text)
        {
            var file = new MemoryStream();
            using (var zip = new ZipArchive(file, ZipArchiveMode.Create, true)) using (var w = new StreamWriter(zip.CreateEntry(name).Open())) w.Write(text);
            file.Position = 0;
            return file;
        }
        const string W = "xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\"";
        Assert.Equal("Find x.\n2x = 4", WordFile.Text(Zip("word/document.xml", $"<w:document {W}><w:p><w:r><w:t>Find </w:t><w:t>x.</w:t></w:r></w:p><w:p><w:r><w:t>2x = 4</w:t></w:r></w:p></w:document>")));
        Assert.Throws<AiException>(() => WordFile.Text(Zip("other.xml", "")));
        Assert.Throws<AiException>(() => WordFile.Text(new MemoryStream([1, 2, 3])));
        Assert.Throws<AiException>(() => WordFile.Text(Zip("word/document.xml", "<!DOCTYPE a [<!ENTITY b \"c\">]><a>&b;</a>")));
    }
}
