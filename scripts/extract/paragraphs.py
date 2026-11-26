"""Extract every numbered paragraph of the Code with its page, part and chapter.
Output: official English text (source of truth), status 'extracted'."""
import pymupdf, re, json, sys
d = pymupdf.open(sys.argv[1])
FIRST, LAST, PART2 = (8, 235, 135) if d.page_count == 235 else (7, 234, 134)
FOOT = re.compile(r'Rhythmic Gymnastics – 2025-2028 Code of Points\s*|Page \d+/23\d')
CHAP = re.compile(r'^([A-E])\.\s*(GENERALITIES|DIFFICULTY \(D\)|ARTISTRY \(A\)|EXECUTION \(E\)|ANNEX)')
NUM = re.compile(r'^(\d{1,2}(?:\.\d{1,2}){0,4})\.?\s*(.*)$')
chap_titles = {}
paras = []
cur = None
part = None; chap = None
def flush():
    global cur
    if cur:
        cur['text'] = re.sub(r'[ \t]+', ' ', '\n'.join(cur['lines'])).strip()
        del cur['lines']
        paras.append(cur)
    cur = None
last_num = {}
seen_nums = set(); cur_top = {}
for pno in range(FIRST, LAST + 1):
    part = 'I' if pno < PART2 else 'G'
    lines = [l.strip() for l in FOOT.sub('', d[pno-1].get_text()).split('\n')]
    i = 0
    while i < len(lines):
        l = lines[i]
        if not l: i += 1; continue
        if re.match(r'^PART [12]', l): i += 1; continue
        m = CHAP.match(l) if len(l) < 60 else None
        if l in ('A.', 'B.', 'C.', 'D.', 'E.') and i + 1 < len(lines) and CHAP.match(l + ' ' + lines[i+1]):
            m = CHAP.match(l + ' ' + lines[i+1]); i += 1
        if m:
            flush(); chap = m.group(1); i += 1; continue
        n = NUM.match(l)
        # numbered paragraph: number followed by text or by a line break (pymupdf splits)
        if n and chap and not re.match(r'^\d+(\.\d+)?\s*(p\.|°|x|m|seconds|sec|cm)', l) and not re.match(r'^\d+\.\d+$', l.split()[0] if l.split() else '') or (n and chap and re.match(r'^\d+\.\d+(\.\d+)*\.$', l)):
            num = n.group(1); rest = n.group(2)
            depth = num.count('.') + 1
            # Heuristics to avoid false positives (values like 0.30, list numbers "1." inside tables)
            if num.startswith('0') or (depth == 1 and not (rest[:3].isupper() or rest == '')):
                if cur: cur['lines'].append(l)
                i += 1; continue
            if depth == 1 and rest == '' and i + 1 < len(lines) and not lines[i+1][:3].isupper():
                if cur: cur['lines'].append(l)
                i += 1; continue
            top = num.split('.')[0]
            key = (part, chap, num)
            ok = key not in seen_nums
            if depth == 1:
                ok = ok and rest[:4].isupper() and int(top) == cur_top.get((part, chap), 0) + 1
            else:
                ok = ok and int(top) == cur_top.get((part, chap), -1)
            if not ok:
                if cur: cur['lines'].append(l)
                i += 1; continue
            seen_nums.add(key)
            if depth == 1: cur_top[(part, chap)] = int(top)
            flush()
            cur = {'part': part, 'chapter': chap, 'num': num, 'page': pno, 'lines': [rest] if rest else []}
            i += 1; continue
        if cur: cur['lines'].append(l)
        i += 1
flush()
# ids & titles
seen = {}
for p in paras:
    base = f"{p['part']}.{p['chapter']}.{p['num']}"
    k = seen.get(base, 0); seen[base] = k + 1
    p['id'] = base if k == 0 else f"{base}~{k+1}"
    first = p['text'].split('\n')[0]
    p['title'] = first if (len(first) < 90 and (first.isupper() or p['num'].count('.') <= 1)) else None
    p['depth'] = p['num'].count('.') + 1
    p['status'] = 'extracted'
json.dump(paras, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
print(len(paras))
dups = [k for k, v in seen.items() if v > 1]
print('dups', len(dups), dups[:40])
