import json, os, glob, re

html_dir = '/home/abokhaled/Downloads/islamic_library'
locales_dir = '/home/abokhaled/Downloads/islamic_library/locales'

# Load en/tools.json to see current state
with open(os.path.join(locales_dir, 'en', 'tools.json'), encoding='utf-8') as fh:
    en_tools = json.load(fh).get('tools', {})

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
arabic_keys = []
for key in sorted(all_keys):
    parts = key.split('.', 1)
    if len(parts) == 2:
        ns, k = parts
        if ns == 'tools' and re.search(r'[\u0600-\u06FF]', k):
            arabic_keys.append(key)

print(f"Arabic keys to fix: {len(arabic_keys)}")

# Create proper English key names for each Arabic key
# We'll use a simple approach: use the Arabic text as the key name
# but ensure all locale files have the same key with proper translations

# First, let's see what keys are already in en/tools.json with Arabic text
arabic_keys_in_en = {}
for k, v in en_tools.items():
    if re.search(r'[\u0600-\u06FF]', k):
        arabic_keys_in_en[k] = v

print(f"Arabic keys already in en/tools.json: {len(arabic_keys_in_en)}")

# The HTML files already use these Arabic keys
# The locale files already have these Arabic keys with Arabic text as values
# This means the translations will show Arabic text for all languages

# To fix this properly, we need to:
# 1. Create English key names for each Arabic key
# 2. Add them to all locale files with proper translations
# 3. Update HTML files to use the new English key names

# Let's create the mapping
key_name_mapping = {}  # Arabic key -> English key name

for ar_key in arabic_keys:
    parts = ar_key.split('.', 1)
    if len(parts) == 2:
        ns, k = parts
        # Create a simple English key name
        # For now, use the Arabic text as-is since we don't have English translations
        # In a real scenario, we'd translate these
        key_name_mapping[ar_key] = k  # Keep the Arabic text as key name

print(f"\nKey name mapping: {len(key_name_mapping)} entries")
print("The HTML files and locale files already use these Arabic keys.")
print("The issue is that the values in locale files are Arabic text,")
print("which means non-Arabic speakers will see Arabic text.")

# Let's check what's in the locale files for these keys
for lang_dir in sorted(glob.glob(os.path.join(locales_dir, '*'))):
    if not os.path.isdir(lang_dir):
        continue
    lang = os.path.basename(lang_dir)
    
    tools_path = os.path.join(lang_dir, 'tools.json')
    if not os.path.exists(tools_path):
        continue
    
    with open(tools_path, encoding='utf-8') as fh:
        data = json.load(fh)
    
    tools = data.get('tools', {})
    
    # Check a few Arabic keys
    for ar_key in list(arabic_keys)[:3]:
        parts = ar_key.split('.', 1)
        if len(parts) == 2:
            ns, k = parts
            if k in tools:
                val = tools[k]
                if lang == 'en':
                    print(f"  {lang}: '{k}' -> '{val}'")
                break

