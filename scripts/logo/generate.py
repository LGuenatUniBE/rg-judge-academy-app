import math
NAVY='#1b2a5e'; VIO='#8e44c9'; VIO2='#c48be8'; GREEN='#6aa636'; GREEN2='#8cc152'; GOLD='#d9a521'

def laurel(cx, cy, r, a0, a1, side, n=8, leaf=(30,12)):
    """branch along an arc; side=-1 left, 1 right"""
    out=[]
    pts=[]
    for i in range(n+1):
        a=math.radians(a0+(a1-a0)*i/n)
        pts.append((cx+r*math.cos(a), cy+r*math.sin(a)))
    d='M'+' L'.join(f'{x:.1f},{y:.1f}' for x,y in pts)
    out.append(f'<path d="{d}" fill="none" stroke="{GREEN}" stroke-width="5" stroke-linecap="round"/>')
    for i in range(1,n+1):
        a=a0+(a1-a0)*i/n
        x=cx+r*math.cos(math.radians(a)); y=cy+r*math.sin(math.radians(a))
        tang=a+90*(1 if a1>a0 else -1)
        for k,off in enumerate((-40,40)):
            ang=tang+off
            L,W=leaf
            sc=1-0.35*(i/n)
            col=GREEN if (i+k)%2 else GREEN2
            out.append(f'<ellipse cx="{x+math.cos(math.radians(ang))*L*0.55*sc:.1f}" cy="{y+math.sin(math.radians(ang))*L*0.55*sc:.1f}" rx="{L*0.55*sc:.1f}" ry="{W*0.5*sc:.1f}" transform="rotate({ang:.1f} {x+math.cos(math.radians(ang))*L*0.55*sc:.1f} {y+math.sin(math.radians(ang))*L*0.55*sc:.1f})" fill="{col}"/>')
    return '\n'.join(out)

def limb(p1,w1,p2,w2,col=NAVY):
    (x1,y1),(x2,y2)=p1,p2
    dx,dy=x2-x1,y2-y1; L=math.hypot(dx,dy) or 1; nx,ny=-dy/L,dx/L
    pts=[(x1+nx*w1/2,y1+ny*w1/2),(x2+nx*w2/2,y2+ny*w2/2),(x2-nx*w2/2,y2-ny*w2/2),(x1-nx*w1/2,y1-ny*w1/2)]
    d='M'+' L'.join(f'{x:.1f},{y:.1f}' for x,y in pts)+'Z'
    return f'<path d="{d}" fill="{col}"/><circle cx="{x1}" cy="{y1}" r="{w1/2}" fill="{col}"/><circle cx="{x2}" cy="{y2}" r="{w2/2}" fill="{col}"/>'

def gymnast():
    hip=(258,262); knee=(260,330); ankle=(262,392); toe=(264,410)
    fknee=(318,238); fankle=(378,214); ftoe=(402,206)
    waist=(250,222); chest=(242,186); sh=(240,174)
    out=[]
    out.append(limb(hip,24,knee,17)); out.append(limb(knee,17,ankle,10)); out.append(limb(ankle,10,toe,6))
    out.append(limb(hip,22,fknee,16)); out.append(limb(fknee,16,fankle,9)); out.append(limb(fankle,9,ftoe,5))
    out.append(limb(hip,26,waist,19)); out.append(limb(waist,19,chest,26)); out.append(limb(chest,26,sh,22))
    out.append(limb((238,170),9,(234,154),9))
    # raised arm up-left with ribbon stick
    out.append(limb((236,176),10,(214,140),8)); out.append(limb((214,140),8,(204,104),6)); out.append(limb((204,104),6,(201,94),7))
    # other arm diagonally to the right, echoing the leg
    out.append(limb((246,178),9,(284,166),7)); out.append(limb((284,166),7,(326,150),5))
    g='\n'.join(out)
    return g+f'<circle cx="232" cy="140" r="16" fill="{NAVY}"/><circle cx="246" cy="130" r="8" fill="{NAVY}"/>' + f'<path d="M201,94 L184,58" stroke="{NAVY}" stroke-width="4" stroke-linecap="round"/>'

def bez(p0,p1,p2,p3,t):
    u=1-t
    return (u**3*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t**3*p3[0], u**3*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t**3*p3[1])

def ribbon(scale=1.0):
    segs=[((184,58),(120,20),(96,120),(160,160)),((160,160),(224,200),(332,170),(346,104)),((346,104),(358,44),(286,30),(272,76)),((272,76),(258,122),(352,150),(372,206)),((372,206),(386,246),(336,276),(300,292))]
    pts=[]
    for sg in segs:
        for i in range(30): pts.append(bez(*sg,i/30))
    pts.append(segs[-1][3])
    n=len(pts); front=[]; back=[]; polys=[]
    for i in range(n-1):
        (x1,y1),(x2,y2)=pts[i],pts[i+1]
        dx,dy=x2-x1,y2-y1; L=math.hypot(dx,dy) or 1; nx,ny=-dy/L,dx/L
        t=i/(n-1)
        w=(16*scale)*math.cos(t*math.pi*3.2)*(1-0.55*t)*min(1,0.25+t*7)
        polys.append(((x1,y1),(x2,y2),nx,ny,w))
    out=[]
    for k in range(len(polys)-1):
        (a,b,nx,ny,w)=polys[k]; (_,_,nx2,ny2,w2)=polys[k+1]
        quad=[(a[0]+nx*w,a[1]+ny*w),(b[0]+nx2*w2,b[1]+ny2*w2),(b[0]-nx2*w2,b[1]-ny2*w2),(a[0]-nx*w,a[1]-ny*w)]
        col=VIO if w>=0 else VIO2
        out.append('<path d="M'+' L'.join(f'{x:.1f},{y:.1f}' for x,y in quad)+f'Z" fill="{col}" stroke="{col}" stroke-width=".8"/>')
    return '\n'.join(out)

def book():
    return f'''
<path d="M120,412 Q190,384 256,410 Q322,384 392,412 L392,428 Q322,402 256,428 Q190,402 120,428 Z" fill="{GREEN2}"/>
<path d="M108,426 Q186,398 256,426 Q326,398 404,426 L404,444 Q326,418 256,446 Q186,418 108,444 Z" fill="{NAVY}"/>
'''

def apparatus():
    return f'''
<circle cx="126" cy="250" r="34" fill="none" stroke="{GOLD}" stroke-width="7"/>
<circle cx="126" cy="250" r="34" fill="none" stroke="{VIO}" stroke-width="3" stroke-dasharray="10 9"/>
<circle cx="168" cy="330" r="20" fill="{VIO}"/><circle cx="161" cy="323" r="6" fill="#fff" opacity=".55"/>
<g stroke-linecap="round"><path d="M352,300 L396,356" stroke="{VIO}" stroke-width="9"/><path d="M396,300 L352,356" stroke="{VIO}" stroke-width="9"/>
<circle cx="350" cy="297" r="6" fill="{GOLD}"/><circle cx="398" cy="297" r="6" fill="{GOLD}"/></g>
'''

def svg(content, vb='0 0 512 512', bg=None, rx=0):
    b=f'<rect width="512" height="512" rx="{rx}" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{b}{content}</svg>'

L=laurel(256,250,175,120,220,-1)+laurel(256,250,175,60,-40,1)
full = L + apparatus() + ribbon() + gymnast() + book()
# icon: simplified, bigger figure, fewer details
icon_inner = laurel(256,262,190,118,215,-1,n=7,leaf=(42,17))+laurel(256,262,190,62,-35,1,n=7,leaf=(42,17)) + ribbon(1.25) + gymnast() + book()
open('scripts/logo/mark.svg','w').write(svg(full))
open('scripts/logo/icon.svg','w').write(svg(f'<g transform="translate(256 268) scale(1.08) translate(-256 -250)">{icon_inner}</g>', bg='#ffffff', rx=112))
open('scripts/logo/icon-square.svg','w').write(svg(f'<g transform="translate(256 268) scale(1.08) translate(-256 -250)">{icon_inner}</g>', bg='#ffffff'))
open('scripts/logo/icon-maskable.svg','w').write(svg(f'<g transform="translate(256 262) scale(0.82) translate(-256 -250)">{icon_inner}</g>', bg='#ffffff'))
