import json, os, glob, re

html_dir = '/home/abokhaled/Downloads/islamic_library'
locales_dir = '/home/abokhaled/Downloads/islamic_library/locales'

# Load en/tools.json
with open(os.path.join(locales_dir, 'en', 'tools.json'), encoding='utf-8') as fh:
    en_tools_data = json.load(fh)
en_tools = en_tools_data.get('tools', {})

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
arabic_keys = []
for key in sorted(all_keys):
    parts = key.split('.', 1)
    if len(parts) == 2:
        ns, k = parts
        if ns == 'tools' and re.search(r'[\u0600-\u06FF]', k):
            arabic_keys.append((key, k))

print(f"Arabic keys to convert: {len(arabic_keys)}")

# Create English key names for each Arabic key
# We'll use a simple approach: create descriptive English names
key_name_map = {}  # Arabic key -> English key name

for full_key, ar_key in arabic_keys:
    # Create a simple English key name based on the Arabic text
    # For now, use a hash or index-based approach
    # In a real scenario, we'd translate these properly
    key_name_map[full_key] = ar_key  # Keep Arabic as key name for now

# The real issue: the locale files have Arabic text as keys with Arabic text as values
# This means non-Arabic speakers see Arabic text
# Solution: We need to translate the values in each locale file

# Let's check what's in each locale file for these keys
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
    
    # Count how many Arabic keys have Arabic text as values
    arabic_values = 0
    for full_key, ar_key in arabic_keys:
        if ar_key in tools:
            val = tools[ar_key]
            if re.search(r'[\u0600-\u06FF]', str(val)):
                arabic_values += 1
    
    if arabic_values > 0:
        print(f"  {lang}: {arabic_values} Arabic values for Arabic keys")

print("\nThe issue is that Arabic keys have Arabic text as values in all locale files.")
print("This means non-Arabic speakers will see Arabic text instead of translations.")
print("To fix this properly, we need to translate the values for each locale.")

