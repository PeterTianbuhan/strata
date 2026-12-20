import * as T from 'three'
import {compose,Orbit,type Anchor,anchorPoint} from './camera'
import type {Study} from './model'
import {lerp,smooth} from './parts'
import {Studio} from './studio'

type View=ReturnType<typeof compose>
function interpolate(a:View,b:View,t:number):View {
  const scaleGap=smooth(3,18,a.span/b.span)
  // For a reversal, cross the thin edge while the surrounding assembly
  // still gives the shot depth. Reserve the later part of the move for detail.
  const reverse=smooth(.8,2.94,a.rotation.angleTo(b.rotation))
  const turn=1-(1-t)**(1+1.06*reverse)
  const push=1-(1-t)**(1.39+.49*scaleGap)
  const span=Math.exp(lerp(Math.log(a.span),Math.log(b.span),push))
  // Pull the part into the centre at a constant *screen* speed, including
  // journeys between two very different orders of magnitude.
  const travel=1-(1-push)*span/a.span
  return {
    span, zoom:lerp(a.zoom,b.zoom,t),pan:a.pan.clone().lerp(b.pan,t),
    focus:a.focus.clone().lerp(b.focus,travel),rotation:a.rotation.clone().slerp(b.rotation,turn),
    tint:a.tint.clone().lerp(b.tint,t),exposure:lerp(a.exposure,b.exposure,t),
    reflector:lerp(a.reflector,b.reflector,t),rack:lerp(a.rack,b.rack,t),bounce:lerp(a.bounce,b.bounce,t),diffuse:lerp(a.diffuse,b.diffuse,t),opening:lerp(a.opening,b.opening,t)
  }
}

export class Director {
  studio:Studio
  root:Study
  current:Study
  parents=new Map<Study,Study>()
  catalog=new Map<string,Study>()
  ray=new T.Raycaster()
  spot=new T.PointLight(0xfff6df,0,0,2)
  spotGain=0
  private view?:View
  constructor(canvas:HTMLCanvasElement,root:Study) {
    this.root=this.current=root
    this.studio=new Studio(canvas)
    this.studio.scene.add(root.body,this.spot)
    const visit=(s:Study)=>{
      this.catalog.set(s.id,s)
      for(const b of s.branches){
        this.parents.set(b,s)
        visit(b)
      }
    }
    visit(root)
  }
  // Preserve the actual meshes inside their enclosing assemblies. Restoring
  // the ancestors in the open pose makes deep links identical to a walk in.
  select(dest:Study) {
    const path:Study[]=[]
    for(let s:Study|undefined=dest;s;s=this.parents.get(s)) path.unshift(s)
    for(const s of this.catalog.values()){
      s.body.visible=true
      for(const o of s.body.children)o.visible=true
    }
    for(const s of [...this.catalog.values()].reverse()){
      s.frame(0,0)
      if(s.lens)s.body.visible=false
    }
    for(let j=0;j<path.length-1;j++){
      const ancestor=path[j]
      ancestor.frame(1,1-smooth(.63,1.2,this.aspect),smooth(1.63,2.38,this.aspect))
      for(const o of ancestor.body.children)o.visible=o===path[j+1].body
    }
    dest.body.visible=true
    this.current=dest
    this.spotGain=0
  }
  sitesURL(){
    const sites=new URLSearchParams()
    for(const {id,site} of this.catalog.values())if(site?.index)sites.set(id,String(site.index))
    return sites.size?'?'+sites.toString():''
  }
  restoreSites(search=''){
    const sites=new URLSearchParams(search)
    for(const {id,site} of this.catalog.values())if(site)site.choose(Number(sites.get(id)))
  }
  get aspect(){return this.studio.camera.aspect}
  paint(view:View,rack=view.rack) {
    this.view=view
    const {camera:cam,quad}=this.studio
    cam.near=view.span*.4;cam.far=view.span*8
    cam.quaternion.copy(view.rotation)
    cam.position.set(0,0,.5*view.span/Math.tan(cam.fov*Math.PI/360))
      .applyQuaternion(view.rotation).add(view.focus)
    cam.zoom=view.zoom
    cam.updateProjectionMatrix()
    const projection=cam.projectionMatrix
    projection.elements[8]=-view.pan.x*2
    projection.elements[9]=view.pan.y*2
    cam.projectionMatrixInverse.copy(projection).invert()
    quad.material.uniforms.rack.value=rack
    quad.material.uniforms.diffusion.value=view.diffuse
    quad.material.uniforms.exposure.value=view.exposure
    quad.material.uniforms.bounce.value=view.bounce
    quad.material.uniforms.tint.value=view.tint
    this.spot.intensity=this.spotGain*view.span*view.span*.038
    this.studio.render(view.focus,view.span,view.opening,view.reflector)
  }
  draw(progress:number,orbit?:Orbit) {
    this.paint(compose(this.current,progress,this.aspect,orbit))
  }
  // At t=0 this is the final frame of the parent, at t=1 the first frame of
  // the child. All other parts recede out of the frustum along their own ray.
  bridge(branch:Study,t:number,from?:Orbit,to?:Orbit) {
    const parent=this.current
    branch.frame(0,0)
    const a=compose(parent,1,this.aspect,from)
    const b=compose(branch,0,this.aspect,to)
    // Some silhouettes are only the width of a few filaments. Reach them
    // earlier, before the surrounding assembly has completely left the shot.
    const reach=branch.approach??0
    const lead=smooth(.026,.627,t)*(1-smooth(.628,.967,t))*reach
    const v=interpolate(a,b,t+lead)
    // When the viewer orbits away from the staged path, a larger part can
    // turn broadside across the lens. Keep its nearest support point behind
    // the selected part instead of letting the camera fly through it.
    const deviation=(o?:Orbit)=>o?Math.sqrt(Math.max(0,1-o.q.w*o.q.w)):0
    const travelAngle=Math.max(deviation(from),deviation(to))
    const facing=new T.Vector3(0,0,1).applyQuaternion(v.rotation)
    const localAxis=facing.clone().applyQuaternion(parent.body.getWorldQuaternion(new T.Quaternion()).invert())
    const grazing=branch.lens&&!branch.surfaceSample?1-smooth(.206,.462,localAxis.z):0
    const offAxis=Math.max(grazing,smooth(.254,.467,travelAngle))
    // A picked point on the destination survives in both assemblies.
    // A point on a passing neighbour follows its displacement until the
    // viewer moves on. Ease back to the incoming part before the cut.
    function followPassingPart(){
      if(!from?.anchors.size)return
      let origin:T.Vector3|undefined
      for(const [anchor,weight] of from.anchors){
        if(anchor.release==null)continue
        const end=Math.min(1,anchor.release+.264)
        if(t>=end)continue
        if(!origin){
          parent.body.updateWorldMatrix(true,true)
          origin=v.focus.clone()
        }
        const point=anchorPoint(parent,anchor)
        if(!point)continue
        const delta=point.sub(origin)
        if(delta.length()>a.span*6)continue
        const follow=1-smooth(anchor.release,end,t)
        v.focus.addScaledVector(delta,follow*weight)
      }
    }
    const scale=parent.body.getWorldScale(new T.Vector3()).x
    const front=new Map<T.Object3D,number>()
    if(offAxis){
      const point=new T.Vector3()
      for(const {o,points} of parent.bounds){
        let root=o
        while(root.parent&&root.parent!==parent.body)root=root.parent
        if(root===branch.body)continue
        let z=front.get(root)??-Infinity
        for(const coord of points){
          point.copy(coord).applyMatrix4(o.matrixWorld).sub(b.focus)
          z=Math.max(z,point.dot(facing))
        }
        front.set(root,z)
      }
    }
    function clear(o:T.Object3D,origin:T.Vector3){
      if(!offAxis)return
      const moved=o.position.clone().sub(origin).dot(localAxis)*scale
      const tip=(front.get(o)??a.span*.44)+moved
      const floor=branch.lens?.148*b.span:.225*v.span
      const retreat=smooth(.04,.318,t)*Math.max(0,tip+floor)
      const behind=smooth(.375,.855,t)**2*v.span*(branch.lens?3.784:4.51)
      o.position.addScaledVector(localAxis,-offAxis*(retreat+behind)/scale)
    }
    if(branch.lens){
      // Approach the original surface first. Only the small sample comes up
      // through it. The wider field drops out of focus behind the section.
      branch.body.visible=true
      const retreat=branch.surfaceSample?smooth(.336,.963,t)**2:smooth(.411,.979,t)**2
      const removed=new Map<T.Object3D,T.Vector3>()
      for(const o of parent.body.children) {
        if(o===branch.body)continue
        removed.set(o,o.position.clone())
        if(branch.surfaceSample&&o!==branch.surfaceSample) {
          // Peel adjacent bundles away in the original screen plane before
          // the lens rotates down the length of the selected conductor.
          const direction=o.getWorldPosition(new T.Vector3()).sub(b.focus).applyQuaternion(a.rotation.clone().invert())
          const safety=offAxis*(.37*direction.length()+a.span*.04)
          direction.z=0
          if(!offAxis&&direction.lengthSq()<1e-7)direction.x=1
          direction.multiplyScalar(smooth(.035,.568,t)*a.span*1.371/(scale*Math.max(1e-8,safety,direction.length())))
          direction.applyQuaternion(v.rotation).applyQuaternion(parent.body.getWorldQuaternion(new T.Quaternion()).invert())
          o.position.add(direction)
        }else if(!branch.surfaceSample&&o.position.z>branch.body.position.z+3){
          // Pull the already separated routing layers away parallel to the
          // stack. Moving them down would put them straight through the lens.
          o.position.z+=smooth(0,.63,t)*1.7*a.span/scale
        }else {
          // Keep the same surface feature directly behind the rising sample.
          // This is especially visible on the two independently tilted dies.
          const extra=branch.surfaceSample?smooth(.794,.967,t)**2*a.span:0
          o.position.addScaledVector(localAxis,-(retreat*10*b.span+extra)/scale)
        }
        clear(o,removed.get(o)!)
      }
      followPassingPart()
      this.paint(v,smooth(.356,.629,t)*(1-smooth(.788,.941,t)))
      for(const [o,pos] of removed)o.position.copy(pos)
      branch.body.visible=false
      return
    }
    const gap=smooth(2.7,15,a.span/b.span)
    const push=smooth(.084,.547,t)*(1-smooth(.551,.94,t))
    if(reach)v.focus.lerp(b.focus,.54*smooth(.015,.53,t))
    v.span*=1-(.144+.127*gap+reach*.23)*push
    if(reach){
      // Keep both ends clear of the frame as the long axis turns. Derive
      // the minimum span from the moving outline in this intermediate view.
      const inv=v.rotation.clone().invert(),q=new T.Vector3()
      const focal=2*Math.tan(Math.PI/20),expand=2*Math.min(1.09,v.zoom)/.898
      let full=v.span
      for(const {o,points} of branch.bounds)for(const pt of points){
        q.copy(pt).applyMatrix4(o.matrixWorld).sub(v.focus).applyQuaternion(inv)
        full=Math.max(full,expand*Math.max(Math.abs(q.x)/this.aspect,Math.abs(q.y))+q.z*focal)
      }
      v.span=lerp(v.span,full,smooth(.06,.31,t)*(1-smooth(.766,.993,t)))
    }
    const delta=smooth(.03+.071*gap,1,t)**(1.84+.68*gap)
    const undo=new Map<T.Object3D,T.Vector3>()
    for(const o of parent.body.children){
      if(o===branch.body)continue
      const limits=parent.bounds.filter(b=>b.o===o)
      const center=limits.length?
        new T.Box3().setFromPoints(limits.flatMap(l=>l.points.map(p=>p.clone().applyMatrix4(o.matrixWorld)))).getCenter(new T.Vector3()):
        o.getWorldPosition(new T.Vector3())
      const axis=center.sub(b.focus).applyQuaternion(a.rotation.clone().invert())
      const safety=smooth(.193,.328,travelAngle)*(.436*axis.length()+.033*a.span)
      axis.z=0
      if(!offAxis&&axis.lengthSq()<.000001)axis.y=1
      const distance=1.24*a.span/Math.hypot(safety,Math.max(1e-8,Math.abs(axis.x)/this.aspect,Math.abs(axis.y)))
      axis.multiplyScalar(delta*distance).applyQuaternion(v.rotation)
      const local=parent.body.worldToLocal(parent.body.getWorldPosition(new T.Vector3()).add(axis))
      undo.set(o,o.position.clone())
      o.position.add(local)
      clear(o,undo.get(o)!)
    }
    followPassingPart()
    this.paint(v,Math.max(v.rack,offAxis*.714*smooth(.103,.416,t)*(1-smooth(.52,.797,t))))
    for(const [o,origin] of undo)o.position.copy(origin)
  }
  private nearest(x:number,y:number){
    if(!this.view)return
    const cam=this.studio.camera
    this.ray.setFromCamera(new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight),cam)
    // Raycaster itself also visits hidden meshes. Skip sealed subassemblies,
    // such as an entire micrograph under a die or the wick inside a tube.
    const visible:{near:number,mesh:T.Mesh}[]=[]
    const bounds=new T.Box3(),point=new T.Vector3()
    const {ray}=this.ray
    this.current.body.traverseVisible(o=>{
      if(!(o instanceof T.Mesh))return
      const shape=o instanceof T.InstancedMesh?o:o.geometry as T.BufferGeometry
      if(shape.boundingBox===null)shape.computeBoundingBox()
      bounds.copy(shape.boundingBox!).applyMatrix4(o.matrixWorld)
      if(bounds.containsPoint(ray.origin))visible.push({near:0,mesh:o})
      else if(ray.intersectBox(bounds,point))visible.push({near:point.distanceTo(ray.origin),mesh:o})
    })
    // Visit the frontmost boxes first. A closed side panel can rule out
    // thousands of individual contacts, even on the fully populated machine.
    visible.sort((a,b)=>a.near-b.near)
    const hits:T.Intersection[]=[]
    for(const {mesh,near} of visible){
      if(hits.length&&near>hits[0].distance+.000001)break
      this.ray.intersectObject(mesh,false,hits)
    }
    return hits[0]
  }
  anchor(x:number,y:number){
    const hit=this.nearest(x,y)
    return hit&&this.bind(this.current,hit)
  }
  passageAnchor(x:number,y:number,branch:Study,t:number){
    // The lens mesh hides again after drawing. Use the matrices from the
    // rendered frame, before the displaced objects return to their homes.
    const prev=branch.body.visible
    branch.body.visible=true
    const hit=this.nearest(x,y)
    branch.body.visible=prev
    if(!hit)return
    const from=this.bind(this.current,hit),to=this.bind(branch,hit)
    if(from&&!to)from.release=t
    return {from,to}
  }
  private bind(node:Study,hit:T.Intersection):Anchor|undefined{
    const object=hit.object
    const path:number[]=[]
    for(let child=object;child!==node.body;){
      if(!child.parent)return
      path.unshift(child.parent.children.indexOf(child))
      child=child.parent
    }
    // A package and its replicas have different mesh trees. A rigid point
    // on the case belongs to its position in the bank across a swap.
    const localTo=(o:T.Object3D)=>hit.point.clone().applyMatrix4(o.matrixWorld.clone().invert())
    const top=node.body.children[path[0]]
    for(const {site} of node.branches){
      if(!site?.swap)continue
      const slot=site.parts.indexOf(top)
      if(slot<0)continue
      return {path:[node.body.children.indexOf(site.original[slot])],local:localTo(top)}
    }
    if(object instanceof T.Mesh&&!(object instanceof T.InstancedMesh)&&
      object.geometry.attributes.position.usage===T.DynamicDrawUsage&&hit.faceIndex!=null&&hit.barycoord){
      return {path,local:hit.barycoord.clone(),face:hit.faceIndex}
    }
    return {path,local:localTo(object)}
  }
  hit(x:number,y:number,activate=false) {
    const view=this.view
    if(!view||!this.current.branches.length)return
    const h=this.nearest(x,y)
    if(!h)return
    let o=h.object
    while(o.parent&&o.parent!==this.current.body)o=o.parent
    const dest=this.current.branches.find(b=>b.body===o||b.hitArea?.includes(o))??this.current.branches.find(b=>b.lens)
    if(dest){
      if(activate&&dest.site)dest.site.choose(dest.site.parts.indexOf(o))
      this.spot.position.copy(h.point).addScaledVector(this.ray.ray.direction,-view.span*.20)
      return dest
    }
  }
}
