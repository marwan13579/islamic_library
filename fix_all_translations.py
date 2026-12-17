import json, os, glob, re

html_dir = '/home/abokhaled/Downloads/islamic_library'
locales_dir = '/home/abokhaled/Downloads/islamic_library/locales'

# Load Arabic tools for reference
with open(os.path.join(locales_dir, 'ar', 'tools.json'), encoding='utf-8') as fh:
    ar_tools_ref = json.load(fh).get('tools', {})

# Get all HTML files
html_files = sorted(glob.glob(os.path.join(html_dir, '*.html')))

# Collect all data-i18n keys
all_keys = set()
for fpath in html_files:
    with open(fpath, encoding='utf-8') as fh:
        content = fh.read()
    i18n_attrs = re.findall(r'data-i18n(?:-placeholder)?="([^"]+)"', content)
    all_keys.update(i18n_attrs)

# Find Arabic text keys that need to be replaced
arabic_keys_to_replace = []
for key in sorted(all_keys):
    parts = key.split('.', 1)
    if len(parts) == 2:
        ns, k = parts
        if ns == 'tools' and re.search(r'[\u0600-\u06FF]', k):
            arabic_keys_to_replace.append(key)

print(f"Arabic keys to replace: {len(arabic_keys_to_replace)}")

# Create mapping from Arabic key to English key name
# We'll use a simple transliteration/translation approach
# For keys that are already in en/tools.json (added earlier), use those
with open(os.path.join(locales_dir, 'en', 'tools.json'), encoding='utf-8') as fh:
    en_tools = json.load(fh).get('tools', {})

# Build mapping: Arabic key -> English key name
# The English key name should be the same as what was added to en/tools.json
key_mapping = {}
for ar_key in arabic_keys_to_replace:
    parts = ar_key.split('.', 1)
    if len(parts) == 2:
        ns, k = parts
        # Check if this Arabic text exists as a key in en/tools.json
        if k in en_tools:
            # The key already exists in en/tools.json with Arabic text as key name
            # We need to find what English key name was used
            # For now, use the Arabic text as the key name (since we added it that way)
            key_mapping[ar_key] = ar_key  # Keep as-is for now
        else:
            key_mapping[ar_key] = ar_key

# Actually, the keys were added to en/tools.json with Arabic text as the key name
# So the HTML files already have the correct keys
# The issue is that the locale files have Arabic text as keys, not English keys

# Let's verify by checking if the Arabic keys exist in en/tools.json
for ar_key in arabic_keys_to_replace[:5]:
    parts = ar_key.split('.', 1)
    if len(parts) == 2:
        ns, k = parts
        exists = k in en_tools
        value = en_tools.get(k, 'NOT FOUND')
        print(f"  '{k}' in en/tools.json: {exists}, value='{value}'")

print("\nThe Arabic keys are already in en/tools.json as keys.")
print("The HTML files are using the correct keys.")
print("The issue is that the locale files have Arabic text as keys,")
print("which means non-Arabic speakers will see Arabic text instead of translations.")

