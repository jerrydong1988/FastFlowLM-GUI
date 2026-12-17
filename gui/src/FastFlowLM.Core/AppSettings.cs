using System.Globalization;
using System.Text.Json;

namespace FastFlowLM.Core;

public sealed class AppSettings
{
    public string Language { get; set; } = "";

    public static string DefaultPath { get; } = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "FastFlowLM",
        "Manager",
        "settings.json");

    public static AppSettings Load() => Load(DefaultPath);

    public static AppSettings Load(string path)
    {
        try
        {
            if (File.Exists(path))
            {
                var stored = JsonSerializer.Deserialize<AppSettings>(File.ReadAllText(path));
                if (stored is not null && (stored.Language == TextCatalog.Chinese || stored.Language == TextCatalog.English))
                {
                    return stored;
                }
            }
        }
        catch (IOException)
        {
        }
        catch (JsonException)
        {
        }
        catch (UnauthorizedAccessException)
        {
        }

        var culture = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName;
        return new AppSettings { Language = culture == TextCatalog.Chinese ? TextCatalog.Chinese : TextCatalog.English };
    }

    public void Save() => Save(DefaultPath);

    public void Save(string path)
    {
        var directory = Path.GetDirectoryName(path);
        if (!string.IsNullOrEmpty(directory))
        {
            Directory.CreateDirectory(directory);
        }

        File.WriteAllText(path, JsonSerializer.Serialize(this));
    }
}
