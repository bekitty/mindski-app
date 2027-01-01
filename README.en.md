# MindSki

Learn skiing and snowboarding in 3D. [中文](README.md)

### 👉 Try it now: [mindski.pro](https://mindski.pro/en/)

[![MindSki](src/share/cover-en.jpg)](https://mindski.pro/en/)

Ski lessons run from the wedge to carving, moguls and powder. Snowboard lessons run from one-foot gliding to carving and moguls, plus Skytime, a small jumping game. Turn the rider around and see which muscles work, where the pressure goes, and how to fix common mistakes. Works in Chinese and English, on phones and computers.

The movements and muscle values are computed illustrations, not measurements, and no coach has reviewed them yet. If you teach skiing and something looks wrong, please open an [issue](https://github.com/bekitty/mindski-app/issues).

## Run it locally

You need Node 22.

```
npm install
OFFLINE=1 npm run build
npx serve dist
```

No accounts or keys are needed. The feedback box, the counters and the Skytime leaderboard only work when deployed to EdgeOne. Analytics only run on mindski.pro, so your own copy sends us nothing.

`src/` holds the site, `tools/` the build scripts and `tests/` the checks. The [Chinese README](README.md) has the full developer notes. mindski.pro is not deployed from this repository; maintainers carry merged changes over to the site. Issues and pull requests in English are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

- Code: [MIT](LICENSE).
- Lessons, drills, quiz, images and clips: [CC BY 4.0](LICENSE-CONTENT). Credit MindSki and link to https://mindski.pro.
- The body model and fonts are other people's work under their own licences. See [src/CREDITS.txt](src/CREDITS.txt) and [licenses/](licenses/), and keep the credits when you redistribute them.
- The MindSki name and logo are not licensed. You may say "based on MindSki", but give your own site a different name and logo.
