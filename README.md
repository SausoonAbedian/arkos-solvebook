# Arkos Solvebook

A notebook for learning and doing math on a Windows PC. Everything is made with a toolbox: geometry with real instruments, formulas, written arithmetic and charts. An AI checks your steps and gives hints, but never gives anything away unasked.

**The AI needs your own key,** which you put in under Settings. Without one, everything but the AI works. It is made for keys from Anthropic, OpenAI and Google, and for any AI that speaks like OpenAI's. Each check or hint is paid from your own account.

This is an early version. What comes next is in the [roadmap](ROADMAP.md).

## Install it

The installer will be under [Releases](https://github.com/SausoonAbedian/arkos-solvebook/releases) with the first release; there is none yet. It is one file for Windows 10 and 11 (64-bit), asks nothing and needs no administrator. Windows will warn that it doesn't know the publisher, because the app is not signed: More info, then Run anyway.

When there is a newer version, a line on Home says so, and nothing changes until you click it. To find out, the app asks GitHub when it starts, and later at most every six hours; GitHub then sees your internet address, as every website does, and nothing of your work. Removing the app in Windows' settings keeps your work.

## The folders

| Folder | What's in it |
| --- | --- |
| `ui` | The screens: React, TypeScript, Vite |
| `src/Solvebook.Core` | Storage and AI, a .NET library that knows nothing about Windows |
| `src/Solvebook.App` | The Windows app: a thin window that shows the screens |
| `tests` | Tests of the .NET part. Those of the screens are beside their code |
| `docs` | The [plan](docs/math-app-tree.md) with every decision, and the design: open `docs/design/arkos-solvebook.html` in a browser |

## Run it

You need .NET 10 or newer and Node 22 or newer.

```
cd ui && npm install && npm run build
dotnet run --project src/Solvebook.App
```

Your work is kept in `%LOCALAPPDATA%\Arkos Solvebook`. Keys are encrypted for your Windows account and never leave the PC, except to the company they belong to.

To see it full, with thousands of made-up problems and months of sheets:

```
npm --prefix ui run sample
```

The sample has a folder of its own, `%LOCALAPPDATA%\Arkos Solvebook sample`, and never touches your work. Delete that folder to begin anew.

## Build the installer

```
powershell -ExecutionPolicy Bypass -File pack.ps1
```

It comes into `releases`. For a release, change the version in `src/Solvebook.App/Solvebook.App.csproj` and push a tag such as `v0.1.0`: GitHub builds it and makes a draft release, which is published by hand.

To try an update, start the installed app with `SOLVEBOOK_FOLDER` set to an empty folder, so that your work is left alone, and `SOLVEBOOK_UPDATES` set to a folder with a newer version.

## Test it

```
cd ui && npm test
dotnet test --project tests/Solvebook.Tests
```

The main path, clicked in the real Windows app, on a folder of its own:

```
npm --prefix ui run build
dotnet build src/Solvebook.App
node --test tests/main-path.mjs
```

## How it is made

I design and direct Arkos Solvebook, and Claude, an AI by Anthropic, writes most of the code and draws the screens with me. I decide what the app does, how it should feel and what is good enough to stay. Every change goes through automatic tests, and [BEHAVIOUR.md](BEHAVIOUR.md) says openly what is tested and what is not.

## License

The code is under the [GNU Affero General Public License 3.0](LICENSE). The Arkos name and logo are not part of it. The fonts Playpen Sans, Oxanium and Tektur are under the SIL Open Font License, with their texts in `ui/src/look/licenses`; most icons are from Lucide, under the ISC License.
