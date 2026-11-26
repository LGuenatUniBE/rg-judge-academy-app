import re
def txt_pages(path):
    """Split a pdftotext-style dump (footer precedes each page) into {page: text}."""
    t = open(path).read()
    parts = re.split(r'Rhythmic Gymnastics – 2025-2028 Code of Points\s*Page (\d+)/23\d', t)
    res = {1: parts[0]}
    for i in range(1, len(parts), 2):
        res[int(parts[i])] = parts[i + 1]
    return res
