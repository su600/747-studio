"""Validate exported binary glTF dimensions, mesh data, references and embedded textures. No third-party packages."""
import sys,struct,json,math
from pathlib import Path

def inspect(path):
    data=Path(path).read_bytes()
    magic,version,length=struct.unpack_from('<4sII',data,0)
    assert (magic,version,length)==(b'glTF',2,len(data))
    size,fmt=struct.unpack_from('<I4s',data,12)
    assert fmt==b'JSON'
    doc=json.loads(data[20:20+size]);start=28+size
    size,fmt=struct.unpack_from('<I4s',data,start-8)
    assert fmt==b'BIN\0' and size+start==length
    def buf(idx):
        view=doc['bufferViews'][idx];offset=start+view.get('byteOffset',0)
        assert view['buffer']==0 and offset+view['byteLength']<=length
        return memoryview(data)[offset:offset+view['byteLength']]
    def accessor(idx):
        a=doc['accessors'][idx];fmt={5126:'f',5125:'I',5123:'H',5121:'B'}[a['componentType']]
        count={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]*a['count']
        values=buf(a['bufferView'])[a.get('byteOffset',0):].cast(fmt)[:count]
        assert len(values)==count
        return values
    bounds=[[],[],[]];tris=0;radome=[];stations={}
    for node in doc['nodes']:
        if 'mesh' in node:
            assert not any(k in node for k in ['scale','rotation','translation','matrix'])
    for item in doc['meshes']:
        for m in item['primitives']:
            a=m['attributes'];p=accessor(a['POSITION']);ix=accessor(m['indices'])
            assert len(ix)%3==0 and max(ix)<len(p)//3
            assert m['material']<len(doc['materials'])
            # The only untextured trim before the first cabin window is the
            # radome joint. Inspect the exported mesh, not the source constant.
            mat=doc['materials'][m['material']].get('pbrMetallicRoughness',{})
            if 'baseColorTexture' in mat and min(p[2::3])<.001:
                # Recover true side and plan envelopes from the two fuselage
                # shells. Exclude aerials, trim, windshield and pitot meshes.
                for x,y,z in zip(p[0::3],p[1::3],p[2::3]):
                    if z>11:continue
                    r=stations.setdefault(z,[0,0,0]);r[0]=max(r[0],y);r[1]=max(r[1],-x);r[2]=max(r[2],x)
            if 'baseColorTexture' not in mat and min(p[2::3])<1.65:
                radome.extend((p[i],p[i+1],p[i+2]) for i in range(0,len(p),3) if p[i+2]<1.65)
            tris+=len(ix)//3
            for key in a:assert all(map(math.isfinite,accessor(a[key])))
            for i in range(3):
                bounds[i].extend([min(p[i::3]),max(p[i::3])])
    dims=[max(x)-min(x) for x in bounds]
    print('X Y Z (m):',*[round(v,4) for v in dims]);print('Triangles:',tris,'Materials:',len(doc['materials']))
    names={x.get('name','') for x in doc['nodes']}
    up='Closed_doors' in names or 'Closed doors' in names
    assert abs(dims[0]-68.4)<.02 and abs(dims[2]-76.25)<.02 and 18.97<=max(bounds[1])<=19.51
    if up:
        assert not any('Truck' in n or n=='noseLeg' for n in names) and .7<min(bounds[1])<1.2
    else:
        assert 'noseLeg' in names and sum(n.endswith('Truck') for n in names)==4 and abs(min(bounds[1]))<.01
    print('Gear state:', 'up' if up else 'down')
    assert radome, 'Missing radome seam'
    xs,ys,zs=zip(*radome)
    assert abs(min(xs)+1.064)<.012 and abs(max(xs)-1.064)<.012
    assert abs(min(ys)-4.542)<.012 and abs(max(ys)-6.674)<.012
    # Visual fit: 5 mm seam radius, transverse joint.
    assert max(abs(z-1.018) for z in zs)<.0051, 'Tilted or displaced radome seam'
    print('Radome seam Z envelope (m):',round(min(zs),4),round(max(zs),4))
    # Regression checkpoints: DWG beam and aft profile; photo-fit upper nose forward of 4.12 m.
    import bisect
    zz=sorted(stations)
    def profile(z):
        i=bisect.bisect(zz,z);a,b=zz[i-1],zz[i];u=(z-a)/(b-a)
        return [s+u*(t-s) for s,t in zip(stations[a],stations[b])]
    for z,top,r in [(.55,6.338,.755),(1,6.655,1.046),(2.4,7.364,1.611),(4.3,8.282,2.122),(5.5,9.221,2.368),(7.15,9.680,2.643),(8.43,9.772,2.813)]:
        y,left,right=profile(z)
        assert abs(y-top)<.012 and max(abs(left-r),abs(right-r))<.012, ('Nose contour',z,y,left,right)
    def slope(a,b):return math.degrees(math.atan2(profile(b)[0]-profile(a)[0],b-a))
    ramp=slope(1.5,4.05);screen=slope(4.21,5.07)
    assert 24.0<ramp<24.6 and 39.35<screen<40.2
    print('Side silhouette secants (deg):',round(ramp,2),round(screen,2))
    images=[]
    for i in doc['images']:
        b=buf(i['bufferView']);assert b[:8]==b'\x89PNG\r\n\x1a\n';images.append(struct.unpack_from('>II',b,16))
    assert images.count((8192,1024))==2 and images.count((2048,1024))>=2
    assert (4096,2048) in images, 'Missing ventral texture'
    print('Embedded textures:',images);print('PASS')
if __name__=='__main__':inspect(sys.argv[1])
