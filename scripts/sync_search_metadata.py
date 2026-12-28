"""Sync static metadata from visible content; --check never writes files.

Does not generate dates, reviews, commercial claims, or new landing pages.
"""
import argparse
import html
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urljoin
from search_content import Content

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://ss49d1t1tech.in"
BRAND = "SS49 D1T1TECH"
LEGAL = "SS49 D1T1TECH (OPC) PRIVATE LIMITED"
CIN = "U63119ME2026OPC477598"
IMAGE = ORIGIN + "/assets/brand/ss49-mark.png?v=20261007-share"
FONT = "/assets/fonts/manrope-variable.woff2"
SCHEMA = re.compile(r'<script type="application/ld\+json">([\s\S]*?)</script>')
REGIONS = {"en-US": "/us/", "en-GB": "/uk/", "en-AE": "/uae/", "x-default": "/regions/"}


def product_list(content, canonical):
    entries = []
    for link in content.find("a"):
        name = link.attrs.get("data-product")
        if not name:
            continue
        url = urljoin(canonical, link.attrs["href"])
        entries.append({"@type": "ListItem", "position": len(entries) + 1,
                        "item": {"@type": "SoftwareApplication", "@id": url + "#software",
                                 "name": name, "url": url, "publisher": {"@id": ORIGIN + "/#organization"}}})
    if entries:
        return {"@context": "https://schema.org", "@type": "ItemList",
                "@id": canonical + "#products", "name": "Featured SS49 products",
                "itemListElement": entries}


def plain(value):
    value = re.sub(r"<br\s*/?>", " ", value, flags=re.I)
    return " ".join(html.unescape(re.sub(r"<[^>]+>", "", value)).split())


def questions(source):
    return [{"@type": "Question", "name": q,
             "acceptedAnswer": {"@type": "Answer", "text": a}}
            for q, a in Content(source).questions()]


def company_references(value):
    # One complete company definition per page; nested uses refer to that entity.
    if isinstance(value, dict):
        if value.get("@id") == ORIGIN + "/#organization":
            return {"@id": value["@id"]}
        return {key: company_references(child) for key, child in value.items()}
    if isinstance(value, list):
        return [company_references(child) for child in value]
    return value


def company():
    return {"@context": "https://schema.org", "@type": "Organization",
            "@id": ORIGIN + "/#organization", "name": LEGAL, "legalName": LEGAL,
            "identifier": {"@type": "PropertyValue", "propertyID": "CIN", "value": CIN},
            "alternateName": ["SS49", BRAND, "SS49 Tech"], "url": ORIGIN + "/",
            "description": "SS49 D1T1TECH is a technology product company based in Nagpur, Maharashtra, India. We build software products for businesses, enterprises and institutions across industries.",
            "logo": ORIGIN + "/assets/brand/ss49-mark.png",
            "sameAs": ["https://www.instagram.com/ss49tech/",
                       "https://www.linkedin.com/company/ss49d1t1tech/",
                       "https://share.google/ye9MjSSmT0RUikH2d",
                       "https://clutch.co/profile/ss49-d1t1tech-opc-private",
                       "https://www.goodfirms.co/company/ss49-d1t1tech-opc-private-limited"],
            "email": "founder@ss49d1t1tech.in", "telephone": "+91-9270925106",
            "founder": {"@id": ORIGIN + "/about/#founder", "name": "Shubham Singh"},
            "address": {"@type": "PostalAddress", "addressLocality": "Nagpur",
                        "addressRegion": "Maharashtra", "addressCountry": "IN"},
            "areaServed": ["India", "United Arab Emirates", "United Kingdom", "United States"]}


def sync(source):
    if re.search(r'http-equiv="refresh"', source, re.I):
        return source
    # Keep verified company profiles visible alongside their structured identity.
    def social_footer(match):
        footer = match.group(0)
        if f'CIN: {CIN}' not in footer:
            footer = footer.replace(f'{LEGAL}.', f'{LEGAL}. CIN: {CIN}.')
        if 'https://www.linkedin.com/company/ss49d1t1tech/' not in footer:
            footer = re.sub(
                r'(<li><a href="https://www.instagram.com/ss49tech/"[^>]*>.*?</a></li>)',
                r'\1\n            <li><a href="https://www.linkedin.com/company/ss49d1t1tech/" target="_blank" rel="noopener">LinkedIn</a></li>',
                footer)
        if 'https://share.google/ye9MjSSmT0RUikH2d' not in footer:
            footer = re.sub(
                r'(<li><a href="https://www.linkedin.com/company/ss49d1t1tech/"[^>]*>.*?</a></li>)',
                r'\1\n            <li><a href="https://share.google/ye9MjSSmT0RUikH2d" target="_blank" rel="noopener">Google Business Profile</a></li>',
                footer)
        return footer
    source = re.sub(r'<footer\b[\s\S]*?</footer>', social_footer, source)
    if '<meta name="robots"' not in source:
        source = source.replace('</head>', '  <meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">\n</head>')
    title = plain(re.search(r"<title>(.*?)</title>", source).group(1))
    description = html.unescape(re.search(r'<meta name="description" content="([^"]+)"', source).group(1))
    canonical = re.search(r'rel="canonical" href="([^"]+)"', source).group(1)
    language = re.search(r'<html lang="([^"]+)"', source).group(1)
    content = Content(source)
    system = next((h.attrs["data-system"] for h in content.find("h1") if "data-system" in h.attrs), None)
    services = content.services(canonical)
    products = product_list(content, canonical)
    preview = content.preview(canonical)
    nodes = [json.loads(m.group(1)) for m in SCHEMA.finditer(source)]
    output = []
    for node in nodes:
        if node.get("@type") == "FAQPage" or node.get("@id") in (
                ORIGIN + "/#organization", canonical + "#software", canonical + "#products"):
            continue
        node = company_references(node)
        if system and node.get("@id") == canonical + "#service":
            node.update(name=system + " implementation", serviceType="Software implementation",
                        description=f"Setup, workflow review and rollout planning for {system}.",
                        url=canonical)
        if node.get("@id") == ORIGIN + "/about/#founder":
            node["url"] = node["@id"]
        if node.get("@type") == "OfferCatalog" and services:
            if all(item["@type"] == "SoftwareApplication" for item in services):
                node["name"] = "Featured SS49 software products"
            node["itemListElement"] = [
                {"@type": "Offer", "itemOffered": {**service, "provider": {"@id": ORIGIN + "/#organization"}}}
                for service in services]
        if node.get("@type") == "Article":
            node.update(headline=content.find("h1")[0].text(), description=description,
                        image=preview["url"] if preview else IMAGE)
        if node.get("@type") == "WebSite":
            node.update(name=BRAND, alternateName=["SS49", "SS49 Tech"], publisher={"@id": ORIGIN + "/#organization"})
        if node.get("@type") in ("WebPage", "AboutPage", "CollectionPage"):
            node.update(name=title, description=description, inLanguage=language,
                        isPartOf={"@id": ORIGIN + "/#website"}, about={"@id": ORIGIN + "/#organization"})
        output.append(node)
    if not any(n.get("@type") in ("WebPage", "AboutPage", "CollectionPage") for n in output):
        output.append({"@context": "https://schema.org", "@type": "WebPage",
                       "@id": canonical + "#webpage", "url": canonical, "name": title,
                       "description": description, "inLanguage": language,
                       "isPartOf": {"@id": ORIGIN + "/#website"},
                       "about": {"@id": ORIGIN + "/#organization"}})
    if system:
        features = next(n.text() for n in content.find("p") if "data-features" in n.attrs)
        output.append({"@context": "https://schema.org", "@type": "SoftwareApplication",
                       "@id": canonical + "#software", "name": system, "url": canonical,
                       "applicationCategory": "BusinessApplication", "description": description,
                       "featureList": features, "publisher": {"@id": ORIGIN + "/#organization"},
                       "mainEntityOfPage": {"@id": canonical + "#webpage"}})
    if products:
        output.append(products)
    output.append(company())
    faq = questions(source)
    if faq:
        output.append({"@context": "https://schema.org", "@type": "FAQPage",
                       "@id": canonical + "#faq", "mainEntity": faq})
    source = SCHEMA.sub("", source)
    source = re.sub(r'  <meta (?:property="(?:og:|article:)[^"]+"|name="twitter:[^"]+")[^>]*>\n', "", source)
    article = next((n for n in output if n.get("@type") == "Article"), None)
    page = next(n for n in output if n.get("@type") in ("WebPage", "AboutPage", "CollectionPage"))
    page["publisher"] = {"@id": ORIGIN + "/#organization"}
    if system:
        page["mainEntity"] = {"@id": canonical + "#software"}
        page["mentions"] = [{"@id": canonical + "#service"}]
    if products:
        page["mainEntity"] = {"@id": products["@id"]}
        page["mentions"] = [{"@id": canonical + "#itemlist"}]
    if article:
        page["mainEntity"] = {"@id": article["@id"]}
    image = preview if article and preview else {"url": IMAGE, "width": "512", "height": "512", "alt": BRAND + " company logo"}
    image_type = "image/jpeg" if image["url"].endswith((".jpg", ".jpeg")) else "image/png"
    meta = {"og:locale": language.replace("-", "_") if "-" in language else "en_IN",
            "og:title": title, "og:description": description,
            "og:type": "article" if article else "website", "og:url": canonical,
            "og:image": image["url"], "og:image:secure_url": image["url"], "og:image:type": image_type,
            "og:image:width": image["width"], "og:image:height": image["height"],
            "og:image:alt": image["alt"], "og:site_name": LEGAL,
            "twitter:card": "summary_large_image" if article and preview else "summary",
            "twitter:title": title, "twitter:description": description,
            "twitter:image": image["url"], "twitter:image:alt": image["alt"]}
    if article:
        for key, field in [("article:published_time", "datePublished"), ("article:modified_time", "dateModified")]:
            if article.get(field):
                meta[key] = article[field]
    tags = []
    for key, value in meta.items():
        attr = "name" if key.startswith("twitter:") else "property"
        tags.append(f'  <meta {attr}="{key}" content="{html.escape(value, quote=True)}">')
    source = re.sub(r'  <link rel="preload" href="/assets/fonts/[^"]+"[^>]*>\n', "", source)
    font_preload = f'  <link rel="preload" href="{FONT}" as="font" type="font/woff2" crossorigin>'
    home_stylesheet = r'(  <link rel="stylesheet" href="assets/css/home\.css(?:\?[^"]*)?">)'
    if re.search(home_stylesheet, source):
        source = re.sub(home_stylesheet, lambda match: font_preload + "\n" + match[0], source, count=1)
    else:
        tags.insert(0, font_preload)
    source = re.sub(r'(assets/css/enterprise\.css)(?:\?[^"\s]+)?', r'\1?v=20261105-coral-accents', source)
    if canonical.removeprefix(ORIGIN) in REGIONS.values():
        source = re.sub(r'  <link rel="alternate" hreflang="[^"]+" href="[^"]+">\n', "", source)
        tags += [f'  <link rel="alternate" hreflang="{lang}" href="{ORIGIN}{path}">' for lang, path in REGIONS.items()]
    for node in output:
        serialized = json.dumps(node, ensure_ascii=True, indent=2).replace("<", "\\u003c")
        tags.append('  <script type="application/ld+json">\n' + serialized + '\n  </script>')
    source = re.sub(r"^[ \t]*\n", "", source, flags=re.M)
    return source.replace("</head>", "\n".join(tags) + "\n</head>")


def sync_brief(source, pages, expanded, products=()):
    # Keep the editorial introduction; rebuild the directory from public pages only.
    heading = "## Public page directory"
    intro = source.partition(heading)[0].rstrip()
    for product in products:
        url = product["url"]
        link = f"- [{product['name']}]({url}): "
        intro = re.sub("^" + re.escape(link) + ".*$",
                       lambda _: link + product["featureList"], intro, flags=re.M)
    lines = [intro, "", heading, ""]
    for url, (title, description, answers) in sorted(pages.items()):
        link = f"[{title}]({url})"
        if not expanded:
            lines.append("- " + link)
            continue
        # Keep the former brand on its original pages, not in the current identity brief.
        lines.extend(["### " + link, ""])
        if not re.search(r"srs[ -]?logics", description, re.I):
            lines.extend([description, ""])
        for question, answer in answers:
            if re.search(r"srs[ -]?logics", question + " " + answer, re.I):
                continue
            lines.extend([f"- {question}", f"  {answer}"])
        if answers:
            lines.append("")
    return "\n".join(lines).rstrip() + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    urls = ET.parse(ROOT / "sitemap.xml").findall("{*}url/{*}loc")
    files = []
    for loc in urls:
        url = loc.text
        if not url.startswith(ORIGIN + "/") or not url.endswith("/") or ".." in url or "//" in url[len(ORIGIN):]:
            raise ValueError(f"Invalid sitemap URL: {url}")
        files.append(url.removeprefix(ORIGIN + "/") + "index.html")
    pages = {}
    products = []
    changed = []
    for file in files:
        path = ROOT / file
        source = path.read_text()
        updated = sync(source)
        if 'http-equiv="refresh"' not in updated:
            nodes = [json.loads(m[1]) for m in SCHEMA.finditer(updated)]
            products.extend(n for n in nodes if n["@type"] == "SoftwareApplication")
            page = next(n for n in nodes if n.get("@type") in ("WebPage", "AboutPage", "CollectionPage"))
            pages[page["url"]] = (page["name"], page["description"], Content(updated).questions())
        if updated != source:
            changed.append(file)
            if not args.check:
                path.write_text(updated)
    for file in ("llms.txt", "llms-full.txt"):
        path = ROOT / file
        source = path.read_text()
        updated = sync_brief(source, pages, expanded=file == "llms-full.txt", products=products)
        if updated != source:
            changed.append(file)
            if not args.check:
                path.write_text(updated)
    print(f"{'Out of sync' if args.check else 'Updated'}: {len(changed)} files")
    if args.check and changed:
        raise SystemExit("\n".join(changed))


if __name__ == "__main__":
    main()
