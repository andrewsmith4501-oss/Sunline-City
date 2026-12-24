import * as T from './vendor/three.module.min.js?v=0.10.0';

// Keep the palette on the vertex stream instead of drawing each shoe, nose,
// jacket seam and door handle as a separate material.
const finish=new T.MeshPhongMaterial({color:0xffffff,vertexColors:true,shininess:13,specular:0x171e24});
export function mergePaintedParts(group,exclude=[]) {
  const parts=group.children.filter(m=>{
    if(!m.isMesh || exclude.includes(m))return false;
    const mat=m.material;
    return mat===finish || (mat.isMeshStandardMaterial && !mat.map && !mat.transparent &&
      !mat.emissive.getHex() && !mat.userData.independent);
  });
  if(parts.length<2)return;
  const position=[],normal=[],tint=[],index=[];
  const v=new T.Vector3(),n=new T.Matrix3();
  for(const part of parts) {
    part.updateMatrix();
    n.getNormalMatrix(part.matrix);
    const g=part.geometry,base=position.length/3;
    const a=g.attributes.position,b=g.attributes.normal,c=g.attributes.color;
    const color=part.material.color;
    for(let i=0;i<a.count;i++) {
      v.fromBufferAttribute(a,i).applyMatrix4(part.matrix);
      position.push(v.x,v.y,v.z);
      v.fromBufferAttribute(b,i).applyNormalMatrix(n);
      normal.push(v.x,v.y,v.z);
      if(c && part.material.vertexColors)tint.push(c.getX(i),c.getY(i),c.getZ(i));
      else tint.push(color.r,color.g,color.b);
    }
    if(g.index)for(const i of g.index.array)index.push(i+base);
    else for(let i=0;i<a.count;i++)index.push(i+base);
    group.remove(part);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  geo.setIndex(index);
  group.add(new T.Mesh(geo,finish));
}

// Static meshes share buffers by geometry and finish. Compact the active instance
// range only when the view has moved enough to expose a new part of the city.
export function buildDistrict(scene,instances){
  const groups=new Map();
  const paint=new T.MeshLambertMaterial();
  for(const [name,{geometry,material,matrices}] of Object.entries(instances)) {
    const flat=material.isMeshStandardMaterial&&!material.map&&!material.userData.ground&&
      !material.transparent&&!material.emissive.getHex()&&material.side===T.FrontSide;
    const use=flat?paint:material;
    const key=geometry.uuid+'-'+use.uuid;
    if(!groups.has(key))groups.set(key,{geometry,material:use,rows:[],colored:flat});
    const batch=groups.get(key);
    for(const matrix of matrices) {
      const e=matrix.elements;
      const radius=Math.hypot(e[0],e[2],e[8],e[10])*.58;
      const broad=radius>4.4 || Math.abs(e[5])>7;
      const vegetation=name.includes('Palm');
      const lod=name.startsWith('closePalm')?1:name.startsWith('farPalm')?-1:0;
      const fine=/^(detail|fruit|trim|bollard|bench|shop|drain)/.test(name);
      const band=vegetation?1:fine?0:broad?2:1;
      batch.rows.push({matrix,x:e[12],z:e[14],radius,band,lod,tint:material.color});
    }
  }
  const batches=[...groups.values()];
  for(const batch of batches) {
    const mesh=batch.mesh=new T.InstancedMesh(batch.geometry,batch.material,batch.rows.length);
    mesh.frustumCulled=false;
    // Simple building volumes populate depth before shop and balcony detail.
    // The streets cover most of the ground plane. Shade them last.
    if(batch.material===paint)mesh.renderOrder=-2;
    else if(batch.material.userData.ground)mesh.renderOrder=batch.material.userData.road?34:23;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    if(batch.colored) {
      mesh.setColorAt(0,batch.rows[0].tint);
      mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    }
    scene.add(mesh);
  }
  const direction=new T.Vector3();
  let lastX=Infinity,lastZ=Infinity,lastAngle=0,lastAspect=0,lastTier=null;
  const dirty=(attribute,n)=>{
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0,n*attribute.itemSize);
    attribute.needsUpdate=true;
  };
  return function show(camera,tier) {
    const {x,z}=camera.position;
    camera.getWorldDirection(direction);
    const angle=Math.atan2(direction.x,direction.z);
    if(lastTier===tier && camera.aspect===lastAspect &&
        Math.abs(x-lastX)+Math.abs(z-lastZ)<1.2 && Math.abs(lastAngle-angle)<.04)return;
    lastX=x;lastZ=z;lastAngle=angle;lastAspect=camera.aspect;lastTier=tier;
    const fov=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect);
    const limit=Math.cos(fov+.47),dx=Math.sin(angle),dz=Math.cos(angle);
    const range=[tier.detail+5,tier.actors+12,tier.scenery];
    for(const {mesh,rows,colored} of batches){
      let count=0;
      for(const row of rows) {
        const vx=row.x-x,vz=row.z-z;
        const d2=vx*vx+vz*vz;
        const lodLimit=tier.detail*(row.near?1.12:1);row.near=d2<lodLimit*lodLimit;
        if ((row.lod===1&&!row.near)||(row.lod===-1&&row.near))continue;
        const reach=range[row.band]+row.radius;
        if(d2>reach*reach)continue;
        if(d2>196 && vx*dx+vz*dz+row.radius+5 < Math.sqrt(d2)*limit)continue;
        mesh.setMatrixAt(count,row.matrix);
        if(colored)mesh.setColorAt(count,row.tint);
        count++;
      }
      mesh.count=count;
      mesh.visible=!!count;
      if(count) {
        dirty(mesh.instanceMatrix,count);
        if(colored)dirty(mesh.instanceColor,count);
      }
    }
  };
}
