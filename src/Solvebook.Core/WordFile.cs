using System.IO.Compression;
using System.Xml;
using System.Xml.Linq;

namespace Solvebook.Core;

public static class WordFile
{
    private const long MostText = 20_000_000;

    /// <summary>The text of a Word file, a line for each paragraph.</summary>
    public static string Text(Stream file)
    {
        try
        {
            using var zip = new ZipArchive(file, ZipArchiveMode.Read);
            var entry = zip.GetEntry("word/document.xml") ?? throw new AiException("This is not a Word file.");
            // a small file can unpack to an enormous one
            if (entry.Length > MostText) throw new AiException("This Word file is too large.");
            using var reader = XmlReader.Create(entry.Open(), new XmlReaderSettings { DtdProcessing = DtdProcessing.Prohibit, MaxCharactersInDocument = MostText });
            XNamespace w = "http://schemas.openxmlformats.org/wordprocessingml/2006/main", m = "http://schemas.openxmlformats.org/officeDocument/2006/math";
            var lines = XDocument.Load(reader).Descendants(w + "p")
                .Select(p => string.Concat(p.Descendants().Where(e => e.Name == w + "t" || e.Name == m + "t").Select(e => e.Value)));
            return string.Join('\n', lines);
        }
        catch (Exception e) when (e is InvalidDataException or XmlException)
        {
            throw new AiException("This Word file can't be read.");
        }
    }
}
