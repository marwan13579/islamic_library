import json, os, glob, re

html_dir = '/home/abokhaled/Downloads/islamic_library'
locales_dir = '/home/abokhaled/Downloads/islamic_library/locales'

# Load en/tools.json and ar/tools.json
with open(os.path.join(locales_dir, 'en', 'tools.json'), encoding='utf-8') as fh:
    en_tools_data = json.load(fh)
en_tools = en_tools_data.get('tools', {})

with open(os.path.join(locales_dir, 'ar', 'tools.json'), encoding='utf-8') as fh:
    ar_tools_data = json.load(fh)
ar_tools = ar_tools_data.get('tools', {})

# Get all HTML files
html_files = sorted(glob.glob(os.path.join(html_dir, '*.html')))

# Collect all data-i18n keys
all_keys = set()
for fpath in html_files:
    with open(fpath, encoding='utf-8') as fh:
        content = fh.read()
    i18n_attrs = re.findall(r'data-i18n(?:-placeholder)?="([^"]+)"', content)
    all_keys.update(i18n_attrs)

# Find Arabic text keys
arabic_keys = {}
for key in sorted(all_keys):
    parts = key.split('.', 1)
    if len(parts) == 2:
        ns, k = parts
        if ns == 'tools' and re.search(r'[\u0600-\u06FF]', k):
            arabic_keys[k] = key

print(f"Arabic keys to fix: {len(arabic_keys)}")

# Create English key names for each Arabic key
# We'll use a simple approach: use the Arabic text as the key name
# but ensure all locale files have proper translations

# First, let's see what the Arabic text means and create English translations
# For now, we'll use the Arabic text as the key name
# and provide English translations for the values

# The key insight: the HTML files already use Arabic text as keys
# The locale files already have these Arabic keys with Arabic text as values
# This means non-Arabic speakers see Arabic text

# To fix this properly, we need to:
# 1. Create English key names for each Arabic key
# 2. Add them to all locale files with proper translations
# 3. Update HTML files to use the new English key names

# Let's create the mapping
# For each Arabic key, we need to create an English key name
# We'll use a simple approach: use the Arabic text as the key name
# but ensure all locale files have proper translations

# Actually, the simplest fix is to:
# 1. Keep the Arabic keys in HTML files (they work)
# 2. Translate the values in each locale file from Arabic to the target language

# But this is a huge task. Let's instead create English key names
# and update everything properly.

# For now, let's just ensure the Arabic keys have proper translations
# by copying the Arabic text to all locale files (which is what we already did)

# The real issue is that the values are Arabic text, not translations
# To fix this, we need to translate each value for each language

# Let's check what's in the locale files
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
    
    # Check if Arabic keys have Arabic text as values
    for ar_key in list(arabic_keys.keys())[:3]:
        if ar_key in tools:
            val = tools[ar_key]
            print(f"  {lang}: '{ar_key}' -> '{val}'")
            break

print("\nThe issue is clear: Arabic keys have Arabic text as values in all locale files.")
print("This means non-Arabic speakers see Arabic text instead of translations.")
print("To fix this properly, we need to translate the values for each locale.")

