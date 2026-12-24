import * as T from './vendor/three.module.min.js?v=0.13.0';

// Model small painted props as indexed, flat-shaded faces. A finished object
// consumes one material and one geometry regardless of its number of colours.
export const pigment=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const swatch=new T.Color();
export function paintKit() {
  const vertices=[],indexes=[],colors=[];
  function face(color,...points) {
    const start=vertices.length/3;
    swatch.set(color);
    for(const p of points) {
      vertices.push(...p);
      colors.push(swatch.r,swatch.g,swatch.b);
    }
    for(let n=2;n<points.length;n++)indexes.push(start,start+n-1,start+n);
  }
  // Join two open or closed rings. The points on both rings share the same order.
  function link(color,a,b,closed=true) {
    const end=closed?a.length:a.length-1;
    for(let i=0;i<end;i++) {
      const j=(i+1)%a.length;
      face(Array.isArray(color)?color[i%color.length]:color,a[i],a[j],b[j],b[i]);
    }
  }
  function ring(x,y,z,rx,rz,n=8,phase=0) {
    return Array.from({length:n},(_,i)=>{
      const a=i*Math.PI*2/n+phase;
      return [x+Math.cos(a)*rx,y,z+Math.sin(a)*rz];
    });
  }
  function cylinder(color,x,y,z,h,r,top=r,n=8) {
    const a=ring(x,y-h/2,z,r,r,n),b=ring(x,y+h/2,z,top,top,n);
    link(color,a,b);
    face(color,...a);face(color,...b.reverse());
  }
  function block(color,x,y,z,w,h,d) {
    const rect=yy=>[[x-w/2,yy,z-d/2],[x+w/2,yy,z-d/2],
                   [x+w/2,yy,z+d/2],[x-w/2,yy,z+d/2]];
    const a=rect(y-h/2),b=rect(y+h/2);
    link(color,a,b);
    face(color,...a);face(color,...b.reverse());
  }
  function rod(color,from,to,r,ends=5) {
    const a=new T.Vector3(...from),axis=new T.Vector3(...to).sub(a).normalize();
    const u=new T.Vector3(0,1,0);
    if(Math.abs(axis.y)>.96)u.set(0,0,1);
    u.cross(axis).normalize().multiplyScalar(r);
    const v=new T.Vector3().crossVectors(axis,u);
    const ring=p=>Array.from({length:ends},(_,i)=>{
      const t=i*Math.PI*2/ends;
      return p.map((coord,k)=>coord+Math.cos(t)*u.getComponent(k)+Math.sin(t)*v.getComponent(k));
    });
    link(color,ring(from),ring(to));
  }
  function finish() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(indexes);
    g.computeVertexNormals();g.computeBoundingSphere();
    return g;
  }
  return {face,link,ring,cylinder,block,rod,finish};
}
