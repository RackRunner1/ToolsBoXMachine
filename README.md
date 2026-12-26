# ToolsBoXMachine
A project by the ToolsBoXCompany.

---

<a href="https://tbxm.org"><img width="1920" height="1080" alt="Frame 1" src="https://github.com/user-attachments/assets/c9384412-bbda-47a5-b6f0-09da94362ac6" /></a>

---

## About

**ToolsBoXMachine (TBXM)** is a free, open-source collection of browser-based utility tools. Every tool runs entirely client-side: no data is ever sent to any server. Built for privacy, speed, and simplicity.

**Live:** [tbxm.org](https://www.tbxm.org)

## Technologies

- **HTML5 / CSS3**: vanilla, no frameworks, with CSS custom properties and glassmorphism UI
- **Vanilla JavaScript**: ES6+ with ES Modules, no bundler, no transpiler
- **Canvas API**: used by the blur tool for image manipulation
- **Python** (dev only): Pillow script for generating Open Graph banner images
- **GitHub Actions**: CI for OG image generation and releases

No `package.json`, no build step, no dependencies. Serve the folder with any static HTTP server (see [Local Development](#local-development)): the shared UI and catalog are loaded with `fetch` and root-relative paths, so opening `index.html` directly via `file://` does not work.

## Tools

| Tool | Description |
|------|-------------|
| Blur Image | Protect privacy by blurring sensitive parts of images |
| Calculator | Perform basic arithmetic calculations |
| Password Generator | Generate secure passwords or passphrases |
| QR Code Generator | Create custom QR codes for any link or text |
| QR Code Reader | Scan and decode QR codes to see what is inside |
| Timer | Set a countdown timer with fullscreen mode, alarm sounds and stats |
| Stopwatch | Measure elapsed time with lap times, fullscreen mode and themes |
| Emoji Keyboard | Browse and copy emojis with one click |
| Notes | Create, save, and manage notes locally |
| Clock | A customizable clock with analog and digital display |
| Typing Speed Test | Measure your typing speed and accuracy |
| New Year Countdown | Time until and since New Year, in your timezone |
## Project Structure

```
tbxm/
├── index.html              # Homepage
├── style.css               # Global styles (CSS custom properties)
├── ui/                     # Shared components (navbar, footer, loader)
├── tools/                  # One folder per tool (HTML + JS)
│   ├── blur/
│   ├── calculator/
│   ├── clock/
│   ├── emoji-keyboard/
│   ├── keyboard-speed/
│   ├── new-year-countdown/
│   ├── note/
│   ├── password-gen/
│   ├── qr-gen/
│   ├── qr-reader/
│   ├── stopwatch/
│   └── timer/
├── pages/                  # Static pages (about, privacy, terms, philosophy)
├── public/                 # Machine-readable endpoints (JSON, MCP, agent-skills)
├── og/                     # Generated Open Graph images
├── scripts/                # Dev scripts (OG image and catalog generation)
└── .github/workflows/      # CI/CD (OG generation, releases)
```

## Local Development

No build tools required: just a static file server.

```bash
git clone https://github.com/ToolsBoXCompany/ToolsBoXMachine.git
cd ToolsBoXMachine
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Getting Help and Contributing

| Topic | Where |
| --- | --- |
| Ideas | [GitHub Discussions](https://github.com/ToolsBoXCompany/ToolsBoXMachine/discussions) on `ToolsBoXCompany/ToolsBoXMachine` |
| Help and other questions | [GitHub Discussions](https://github.com/ToolsBoXCompany/ToolsBoXMachine/discussions) on `ToolsBoXCompany/ToolsBoXMachine` |
| Bugs | [Issues](https://github.com/ToolsBoXCompany/ToolsBoXMachine/issues) on `ToolsBoXCompany/ToolsBoXMachine` |
| Fixes and features | [Pull requests](https://github.com/ToolsBoXCompany/ToolsBoXMachine/pulls) on `ToolsBoXCompany/ToolsBoXMachine` |
| Security reports | Email [security@tbxm.org](mailto:security@tbxm.org) or use the [Security tab](https://github.com/ToolsBoXCompany/ToolsBoXMachine/security) of `ToolsBoXCompany/ToolsBoXMachine` |

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting a PR.

- Never push directly to `main`
- Use Conventional Commits (`feat:`, `fix:`, `chore:`, etc.)
- One tool = one folder in `tools/`

## Security

To report a vulnerability, please follow the [Security Policy](SECURITY.md) and report it privately. Do not open a public issue for unfixed security problems.

## License

[Unlicense](LICENSE): public domain.
