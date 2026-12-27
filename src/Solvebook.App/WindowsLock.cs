using System.Security.Cryptography;
using System.Text;
using Solvebook.Core;

namespace Solvebook.App;

/// <summary>Keys are encrypted by Windows for the account that is signed in. On another PC or account they can't be opened.</summary>
public sealed class WindowsLock : IKeyLock
{
    public string Lock(string key) => Convert.ToBase64String(ProtectedData.Protect(Encoding.UTF8.GetBytes(key), null, DataProtectionScope.CurrentUser));

    public string Open(string locked)
    {
        try
        {
            return Encoding.UTF8.GetString(ProtectedData.Unprotect(Convert.FromBase64String(locked), null, DataProtectionScope.CurrentUser));
        }
        catch (Exception e) when (e is CryptographicException or FormatException)
        {
            throw new AiException("This key can't be read on this PC. Enter it again in Settings.");
        }
    }
}
