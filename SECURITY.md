# Security Policy

ToolsBoXMachine (TBXM) is a static collection of browser-based tools. Every tool runs entirely client-side: there is no backend, no user account, and no data is sent to a server. This document explains how to report a security issue and what is covered by this policy.

## Supported versions

Security fixes are applied to the current contents of the `main` branch, the live site at [tbxm.org](https://www.tbxm.org), and all supported editions.

When an edition is superseded by a newer one, it enters **Extended Support Edition (ESE)** status. An ESE edition continues to receive security fixes for **one month only**, starting from the date it enters ESE. After that one-month period, the edition is no longer supported and will not receive security fixes.

## Reporting a vulnerability

Please report security issues **privately**. Do not open a public GitHub issue, pull request, or discussion for an unfixed vulnerability.

You can use either of the following channels:

- **GitHub Security Advisories (preferred):** [Report a vulnerability](https://github.com/ToolsBoXCompany/ToolsBoXMachine/security/advisories/new)
- **Email:** [security@tbxm.org](mailto:security@tbxm.org)

### What to include

- A clear description of the issue and its potential impact.
- The affected page, tool, or workflow, with its URL or file path.
- Step-by-step reproduction instructions or a minimal proof of concept.
- The browser, operating system, and version used, when relevant.
- Any suggested fix or mitigation, if you have one.

Please do not include real user data, secrets, or other sensitive information in your report. Test only against your own local copy or data.

## Response and disclosure

This is a volunteer-maintained project, so no guaranteed response time is promised. Reports are reviewed on a best-effort basis, and you may be contacted for clarification or to confirm a fix.

We follow coordinated disclosure: we aim to publish details no earlier than **90 days after the report** or **once a fix is available**, whichever comes first, unless another schedule is agreed with the reporter. Please keep the issue confidential until then.

We do not offer a paid bug bounty. With your permission, we are happy to credit you in the release notes, the advisory, or this document unless you prefer to remain anonymous.

## Safe harbor

We consider security research conducted in good faith and in accordance with this policy to be authorized. We will not pursue legal action against researchers for accidental, good-faith violations of this policy while investigating or reporting an issue.

This applies when you:

- Act in good faith and avoid harming users, their data, or the availability of the service.
- Only test against your own local copy or your own data, or use minimal, non-destructive tests against the live site.
- Stop testing and report the issue as soon as you identify a vulnerability.
- Do not access, modify, store, or disclose other users' data, and do not degrade the service or attack third-party infrastructure.
- Give us a reasonable opportunity to fix the issue before sharing it publicly.

## Scope

This policy covers the entire site (`tbxm.org`), all tools in `tools/`, the shared UI and pages, and the repository's CI/CD workflows and configuration.

Because the project is fully client-side, the areas of highest interest are:

- **Injection and local data:** DOM-based XSS, HTML/JavaScript injection, unsafe handling of user content (notes, QR code contents, search fields, imported or encoded data), and unexpected access to or persistence of `localStorage` data.
- **External resources and supply chain:** any client-side fetch of an external script, stylesheet, font, image, or asset; unexpected outbound network requests; compromised or over-privileged GitHub Actions workflows; leaked secrets; or unreviewed dependencies and build scripts.
- **Privacy and data handling:** tools that transmit, retain, or expose data they should process locally, including images in the blur tool, notes, generated passwords, and scanned QR codes.
- **Contributor and PR security:** malicious or obfuscated pull requests, code that exfiltrates data, hidden external requests, or changes that weaken the security model of the site.

## Out of scope

The following are generally not considered security vulnerabilities for this project:

- Issues that require a compromised device, browser, or malicious extension.
- Social engineering, phishing, or physical access attacks.
- Self-XSS or attacks that require the victim to paste malicious code into their own browser console.
- Automated scanner reports without a concrete, reproducible impact.
- Denial of service, volumetric attacks, or resource exhaustion against the static hosting provider.
- Vulnerabilities in the browser itself or in unsupported/outdated browsers.
- Issues in third-party services we do not control, such as GitHub or the hosting provider.

## Contact

For anything security-related, use [security@tbxm.org](mailto:security@tbxm.org) or GitHub Security Advisories. General bugs and feature requests should go through the public issue tracker.
