# Builds the installer into "releases". The version stands in src/Solvebook.App/Solvebook.App.csproj; another one is only for trying an update.
param([string] $Version = ([xml](Get-Content "$PSScriptRoot/src/Solvebook.App/Solvebook.App.csproj")).Project.PropertyGroup.Version, [string] $Out = "$PSScriptRoot/releases")
$ErrorActionPreference = 'Stop'
function Invoke-Step([scriptblock] $step) { & $step; if ($LASTEXITCODE) { throw "Failed: $step" } }

$app = "$PSScriptRoot/src/Solvebook.App/bin/pack"
if (Test-Path $app) { Remove-Item -Recurse -Force $app }
# npm.cmd: "npm" is a script here, which would read $PSScriptRoot as its own folder.
Invoke-Step { npm.cmd --prefix "$PSScriptRoot/ui" ci }
Invoke-Step { npm.cmd --prefix "$PSScriptRoot/ui" run build }
# .NET comes with the app: fetching it would need an administrator.
Invoke-Step { dotnet publish "$PSScriptRoot/src/Solvebook.App" -c Release -r win-x64 --self-contained -p:Version=$Version -o $app }
# The packId is the folder in %LOCALAPPDATA% that is deleted when the app is removed. The work is in "Arkos Solvebook", so it must never be called that. It can't change after the first release.
Invoke-Step {
    dotnet tool exec vpk@1.2.161 --yes -- pack --packId ArkosSolvebookApp --packVersion $Version --runtime win-x64 --packDir $app --mainExe 'Arkos Solvebook.exe' `
        --packTitle 'Arkos Solvebook' --packAuthors Arkos --icon "$PSScriptRoot/src/Solvebook.App/app.ico" --framework webview2 --noPortable --outputDir $Out
}
