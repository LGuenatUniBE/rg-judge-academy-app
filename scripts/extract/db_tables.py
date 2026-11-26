import pymupdf, re, json, sys
d = pymupdf.open(sys.argv[1])
RANGES = {'jump': (74, 79), 'balance': (86, 89), 'rotation': (97, 100)}
if len(sys.argv) > 3 and sys.argv[3] == '2025-04':
    RANGES = {'jump': (76, 81), 'balance': (88, 90), 'rotation': (98, 101)}
CODE = re.compile(r'^([123])\.(\d{3,4})$')
out = []; issues = []
for group, (a, b) in RANGES.items():
    for pno in range(a, b + 1):
        p = d[pno - 1]
        words = p.get_text('words')  # x0,y0,x1,y1,word,block,line,wn
        badges = [dr['rect'] for dr in p.get_drawings() if dr.get('fill') is not None and sum(dr['fill']) < 0.3 and 20 < dr['rect'].width < 45 and 7 < dr['rect'].height < 14]
        def visible(w):
            cx, cy = (w[0]+w[2])/2, (w[1]+w[3])/2
            return any(b.x0 <= cx <= b.x1 and b.y0 <= cy <= b.y1 for b in badges)
        # header values
        heads = []
        for i, w in enumerate(words):
            if re.match(r'^0\.\d0$', w[4]) and i + 1 < len(words) and words[i+1][4] == 'p.':
                heads.append(((w[0] + words[i+1][2]) / 2, float(w[4]), w[1]))
        if heads:
            top = min(h[2] for h in heads)
            incell = [h for h in heads if h[2] > top + 5]
            heads = sorted(h for h in heads if h[2] <= top + 5)
        if not heads:
            issues.append({'page': pno, 'issue': 'no header'}); continue
        head_y = max(h[2] for h in heads)
        left_edge = heads[0][0] - (heads[1][0] - heads[0][0]) / 2
        # row labels
        labels = [w for w in words if re.match(r'^\d+\.$', w[4]) and w[0] < left_edge - 4 and w[1] > head_y]
        labels.sort(key=lambda w: w[1])
        # subheaders (e.g. "Balances executed on the foot") above header
        sub = ' '.join(w[4] for w in words if w[1] < head_y - 2 and w[0] > left_edge - 5 and w[1] > 40 and not re.match(r'^(Value|0\.\d0|p\.)$', w[4]))
        rows = []
        for k, lab in enumerate(labels):
            y0 = lab[1] - 2
            y1 = labels[k+1][1] - 2 if k + 1 < len(labels) else 800
            txt = ' '.join(w[4] for w in sorted([w for w in words if w[0] < left_edge - 4 and y0 <= w[1] < y1 and not CODE.match(w[4]) and not w[4].startswith('Rhythmic')], key=lambda w: (round(w[1]), w[0])))
            rows.append({'num': int(lab[4][:-1]), 'y0': y0, 'y1': y1, 'text': re.sub(r'^\d+\.\s*', '', txt)})
        colw = heads[1][0] - heads[0][0]
        for w in words:
            m = CODE.match(w[4])
            if not m or not visible(w): continue
            cx = (w[0] + w[2]) / 2
            # code badge sits at left of the cell: use left x of badge
            col = min(heads, key=lambda h: abs((h[0] - colw/2) - w[0]))
            for h in incell:
                if abs(h[0] - (w[0]+w[2])/2) < colw*0.6 and 0 < w[1] - h[2] < 20:
                    col = h
            row = next((r for r in rows if r['y0'] <= w[1] < r['y1']), None)
            suffix_val = int(m.group(2)[-2:]) / 100 * 10 / 10
            code_val = int(m.group(2)[-2:]) / 10
            rec = {'code': w[4], 'group': group, 'page': pno, 'column_value': col[1],
                   'code_suffix_value': code_val, 'row': row['num'] if row else None,
                   'row_text': row['text'] if row else None, 'subtable': sub,
                   'cell_bbox': [round(col[0]-colw/2,1), round(row['y0'] if row else w[1],1), round(col[0]+colw/2,1), round(row['y1'] if row and row['y1']<800 else w[1]+90,1)],
                   'badge_bbox': [round(x,1) for x in w[:4]]}
            row_prefix = m.group(2)[:-2]
            if row and str(row['num']) != row_prefix:
                rec['flag'] = f"code row prefix {row_prefix} != table row {row['num']}"
            if abs(col[1] - code_val) > 1e-6:
                rec['flag'] = (rec.get('flag', '') + f"; column {col[1]} != code suffix {code_val}").strip('; ')
            out.append(rec)
json.dump({'records': out, 'issues': issues}, open(sys.argv[2], 'w'), indent=1, ensure_ascii=False)
print(len(out), 'codes')
for r in out:
    if 'flag' in r: print('FLAG', r['code'], r['page'], r['flag'], '|', (r['row_text'] or '')[:60])
