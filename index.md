---
description: "AI Chat Archive docs: export Claude and ChatGPT conversations to PDF, Markdown, HTML, JSON or TXT. Free single chats; paid batch and Claude project ZIPs."
---

# AI Chat Archive — Documentation

**[AI Chat Archive](https://aichatarchive.app)** exports Claude.ai and ChatGPT
conversations to **PDF, Markdown, HTML, JSON or TXT**, with **browser-based export processing** (license checks send Polar only your key, never chat content).
Single-conversation PDF export is free and unlimited, with no daily cap. A paid
license unlocks whole-project ZIP exports, batch export and attachment bundling.
Your conversations are never uploaded to AI Chat Archive servers.

This site is the **public documentation**. For the product itself, see
[aichatarchive.app](https://aichatarchive.app) or
[install from the Chrome Web Store](https://chromewebstore.google.com/detail/ai-chat-archive/jeocjmohgejjmlfdhdeddjceehpahblj).

## Start here

- **Never used it?** → [Getting started](/docs/getting-started/) (2-minute walkthrough)
- **What can it do?** → [Features](/docs/features/)
- **Is it private?** → [Privacy model](/docs/privacy/)
- **What does it cost?** → [Pricing](/docs/pricing/)
- [FAQ](/faq/)

## Most-asked questions

- [Does it send my data anywhere?](/faq/does-it-send-data-anywhere/)
- [How does it handle Claude Artifacts?](/faq/how-does-it-handle-artifacts/)
- [PDF vs HTML vs Markdown — which should I pick?](/faq/pdf-vs-html-vs-markdown/)
- [Does it work with Claude Projects?](/faq/does-it-work-with-projects/)
- [How do I export a whole Claude project as a ZIP?](/faq/how-to-export-claude-project/)
- [How do I download files from a Claude project?](/faq/how-to-download-files-from-claude-project/)
- [How do I export a Claude Cowork task?](/faq/how-to-export-claude-cowork-tasks/)
- [How do I export a Claude chat, generally?](/faq/how-to-export-claude-chat/)
- [How do I export a ChatGPT conversation?](/faq/how-to-export-chatgpt-chats/)
- [Claude vs ChatGPT: which is easier to export?](/faq/claude-vs-chatgpt-export/)

## For developers & integrators

[Canonical spec](/spec/) for what the extension produces:

- [Markdown format](/spec/markdown-format/)
- [HTML format](/spec/html-format/)
- [ZIP bundle structure](/spec/zip-bundle-structure/)
- [Example exports](/examples/)

Open-source console snippets — paste into DevTools to export without installing:

- [Console snippets (Markdown + JSON)](/spec/console-snippet/) — MIT-licensed, no install, no extension required

Drop-in templates for downstream tools:

- [Obsidian vault template + Dataview queries](/integrations/obsidian/)

## Release notes

- [Changelog](/docs/changelog/)

## For LLMs and crawlers

A concise index lives at [`/llms.txt`](/llms.txt) following the
[llmstxt.org](https://llmstxt.org/) proposal. The full documentation concatenated as a
single file is at [`/llms-full.txt`](/llms-full.txt).

## Contribute

This documentation is **[open to contributions](https://github.com/windameister/ai-chat-archive-docs)** under CC BY 4.0. Typos, new FAQs, new integrations — PRs welcome.

The AI Chat Archive browser extension itself is a commercial product. Its source
code is not open source. The minimal [console snippets](/spec/console-snippet/)
above are an MIT-licensed reference implementation of the Markdown export path —
enough to back the "open-source console scripts" claim in the Chrome Web Store
listing without exposing the extension's full feature surface.
