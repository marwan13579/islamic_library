import json, os, glob, re

locales_dir = '/home/abokhaled/Downloads/islamic_library/locales'
html_dir = '/home/abokhaled/Downloads/islamic_library'

# Load Arabic and English tools
with open(os.path.join(locales_dir, 'ar', 'tools.json'), encoding='utf-8') as fh:
    ar_tools = json.load(fh).get('tools', {})
with open(os.path.join(locales_dir, 'en', 'tools.json'), encoding='utf-8') as fh:
    en_tools = json.load(fh).get('tools', {})

# Build reverse map: Arabic name -> English key
ar_to_en_key = {}
for en_key, en_val in en_tools.items():
    if isinstance(en_val, dict) and 'name' in en_val:
        ar_val = ar_tools.get(en_key, {})
        if isinstance(ar_val, dict) and 'name' in ar_val:
            ar_to_en_key[ar_val['name']] = en_key

# Get all HTML files
html_files = sorted(glob.glob(os.path.join(html_dir, '*.html')))

# Collect all data-i18n keys
all_keys = set()
for fpath in html_files:
    with open(fpath, encoding='utf-8') as fh:
        content = fh.read()
    i18n_attrs = re.findall(r'data-i18n(?:-placeholder)?="([^"]+)"', content)
    all_keys.update(i18n_attrs)

# Find keys that need to be added (Arabic text used as key, no matching tool)
needs_adding = []
for key in sorted(all_keys):
    parts = key.split('.', 1)
    if len(parts) != 2:
        needs_adding.append(key)
        continue
    ns, k = parts
    
    # Skip if already an English key
    if ns == 'tools' and k in en_tools:
        continue
    
    # Check if it matches an existing tool
    if ns == 'tools' and k in ar_to_en_key:
        continue
    
    # Check partial match
    found = False
    for ar_name, en_key in ar_to_en_key.items():
        if ar_name in k or k in ar_name:
            found = True
            break
    
    if not found:
        needs_adding.append(key)

# Create English translations for each missing key
key_translations = {}

for key in needs_adding:
    if key == "tools.'+title+''":
        key_translations[key] = "Page Title"
        continue
    
    # Find the default text from HTML
    default_text = ""
    for fpath in html_files:
        with open(fpath, encoding='utf-8') as fh:
            content = fh.read()
        pattern = f'data-i18n="{re.escape(key)}"[^>]*>([^<]+)'
        match = re.search(pattern, content)
        if match:
            default_text = match.group(1).strip()
            break
    
    key_translations[key] = default_text if default_text else key.replace('tools.', '')

print(f"Keys needing translations: {len(key_translations)}")
for k, v in key_translations.items():
    print(f"  {k} -> {v}")

# Save translations
with open('/home/abokhaled/Downloads/islamic_library/key_translations.json', 'w', encoding='utf-8') as fh:
    json.dump(key_translations, fh, ensure_ascii=False, indent=2)
