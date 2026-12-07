#!/usr/bin/env python3
"""Generate the machine-readable catalog files from public/tools/index.json.

The JSON manifest is the single source of truth for tool metadata, pages and
endpoints. This script rewrites:

  - llms.txt
  - sitemap.xml
  - public/seo/llms-full.txt

Run it after editing the manifest, or let the scheduled GitHub Action do it.
"""

import json
import os
import sys
from xml.sax.saxutils import escape

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFEST_PATH = os.path.join(PROJECT_ROOT, "public", "tools", "index.json")
LLMS_PATH = os.path.join(PROJECT_ROOT, "llms.txt")
SITEMAP_PATH = os.path.join(PROJECT_ROOT, "sitemap.xml")
LLMS_FULL_PATH = os.path.join(PROJECT_ROOT, "public", "seo", "llms-full.txt")

REQUIRED_SITE_KEYS = [
    "name",
    "shortName",
    "description",
    "url",
    "maintainer",
    "repository",
    "license",
    "tagline",
    "summary",
    "overview",
    "categories",
    "technical",
    "contentSignals",
    "endpoints",
    "pages",
    "tools",
    "suggestions",
]

REQUIRED_TOOL_KEYS = [
    "id",
    "name",
    "emoji",
    "description",
    "url",
    "category",
    "keywords",
]


def load_catalog():
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def validate_catalog(catalog):
    errors = []

    for key in REQUIRED_SITE_KEYS:
        if key not in catalog:
            errors.append(f"missing top-level key: {key}")

    tools = catalog.get("tools", [])
    ids = [tool.get("id") for tool in tools]
    urls = [tool.get("url") for tool in tools]

    if len(ids) != len(set(ids)):
        errors.append("tool ids are not unique")
    if len(urls) != len(set(urls)):
        errors.append("tool urls are not unique")

    categories = catalog.get("categories", {})
    for tool in tools:
        name = tool.get("id", "<unknown>")
        for key in REQUIRED_TOOL_KEYS:
            if key not in tool:
                errors.append(f"{name}: missing key '{key}'")
        if tool.get("category") not in categories:
            errors.append(
                f"{name}: category '{tool.get('category')}' is not in categories"
            )
        if not str(tool.get("url", "")).startswith("/tools/"):
            errors.append(f"{name}: url must start with /tools/")
        if not tool.get("keywords"):
            errors.append(f"{name}: keywords must not be empty")

    known_ids = set(ids)
    for source, related in catalog.get("suggestions", {}).items():
        if source not in known_ids:
            errors.append(f"suggestions: unknown tool id '{source}'")
        for related_id in related:
            if related_id not in known_ids:
                errors.append(
                    f"suggestions: '{source}' references unknown tool '{related_id}'"
                )
            if related_id == source:
                errors.append(f"suggestions: '{source}' references itself")

    return errors


def render_llms(catalog):
    lines = [
        f"# {catalog['name']} ({catalog['shortName']})",
        "",
        f"> {catalog['description']} {catalog['tagline']}",
        "",
        catalog["summary"],
        "",
        "## Tools",
        "",
    ]

    for tool in catalog["tools"]:
        lines.append(f"- [{tool['name']}]({tool['url']}): {tool['description']}")

    lines.extend(["", "## Machine-Readable Endpoints", ""])
    for endpoint in catalog["endpoints"]:
        if endpoint.get("self"):
            continue
        lines.append(
            f"- [{endpoint['title']}]({endpoint['url']}): {endpoint['description']}"
        )

    lines.extend(["", "## Content Signals", ""])
    for signal in catalog["contentSignals"]:
        lines.append(f"- {signal['label']}: {signal['value']}")

    lines.extend(["", "## About", ""])
    for page in catalog["pages"]:
        if "llms" in page:
            lines.append(
                f"- [{page['llms']['title']}]({page['url']}): "
                f"{page['llms']['description']}"
            )
    lines.extend(
        [
            f"- Maintained by {catalog['maintainer']}",
            f"- Source: {catalog['repository']}",
            f"- Open source under {catalog['license']}",
            "",
        ]
    )

    return "\n".join(lines)


def render_llms_full(catalog):
    lines = [
        f"# {catalog['name']} ({catalog['shortName']}): Full Documentation",
        "",
        "## Overview",
        "",
        catalog["overview"],
        "",
        f"**Maintained by:** {catalog['maintainer']}",
        f"**Source:** {catalog['repository']}",
        f"**License:** {catalog['license']}",
        f"**Domain:** {catalog['url']}",
        "",
        "## Tools",
        "",
    ]

    for tool in catalog["tools"]:
        category = catalog["categories"].get(
            tool["category"], tool["category"].title()
        )
        client_side = "Yes" if tool.get("clientSide", True) else "No"

        lines.append(f"### {tool['name']}")
        lines.append(f"- **URL:** {tool['url']}")
        lines.append(f"- **Description:** {tool['description']}")
        lines.append(f"- **Category:** {category}")
        lines.append(f"- **Client-side:** {client_side}")
        for label, value in tool.get("details", {}).items():
            lines.append(f"- **{label}:** {value}")
        lines.append("")

    lines.extend(["## Technical Details", ""])
    for item in catalog["technical"]:
        lines.append(f"- **{item['label']}:** {item['value']}")

    lines.extend(
        [
            "",
            "## Machine-Readable Endpoints",
            "",
            "| Endpoint | Format | Description |",
            "|---|---|---|",
        ]
    )
    for endpoint in catalog["endpoints"]:
        lines.append(
            f"| {endpoint['url']} | {endpoint['format']} | {endpoint['description']} |"
        )
    lines.append("")

    return "\n".join(lines)


def format_priority(value):
    if isinstance(value, str):
        return value
    return f"{float(value):.1f}"


def append_sitemap_entry(lines, loc, config):
    lines.append("  <url>")
    lines.append(f"    <loc>{escape(loc)}</loc>")
    if config.get("lastmod"):
        lines.append(f"    <lastmod>{config['lastmod']}</lastmod>")
    if config.get("changefreq"):
        lines.append(f"    <changefreq>{config['changefreq']}</changefreq>")
    if config.get("priority"):
        lines.append(
            f"    <priority>{format_priority(config['priority'])}</priority>"
        )
    lines.append("  </url>")


def render_sitemap(catalog):
    base_url = catalog["url"].rstrip("/")
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]

    for page in catalog["pages"]:
        if page["url"] == "/":
            append_sitemap_entry(lines, f"{base_url}/", page["sitemap"])

    for tool in catalog["tools"]:
        config = {
            "changefreq": "monthly",
            "priority": "0.8",
            **tool.get("sitemap", {}),
        }
        append_sitemap_entry(lines, f"{base_url}{tool['url']}", config)

    for page in catalog["pages"]:
        if page["url"] == "/":
            continue
        append_sitemap_entry(lines, f"{base_url}{page['url']}", page["sitemap"])

    lines.append("</urlset>")
    return "\n".join(lines) + "\n"


def write_if_changed(path, content):
    rel_path = os.path.relpath(path, PROJECT_ROOT)

    try:
        with open(path, "r", encoding="utf-8") as f:
            current = f.read()
    except FileNotFoundError:
        current = None

    if current == content:
        print(f"  unchanged: {rel_path}")
        return False

    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(content)

    print(f"  updated:   {rel_path}")
    return True


def main():
    catalog = load_catalog()
    errors = validate_catalog(catalog)

    if errors:
        print("Catalog validation failed:", file=sys.stderr)
        for error in errors:
            print(f"  - {error}", file=sys.stderr)
        sys.exit(1)

    print(f"Generating catalog files from {os.path.relpath(MANIFEST_PATH, PROJECT_ROOT)}")

    write_if_changed(LLMS_PATH, render_llms(catalog))
    write_if_changed(SITEMAP_PATH, render_sitemap(catalog))
    write_if_changed(LLMS_FULL_PATH, render_llms_full(catalog))


if __name__ == "__main__":
    main()
