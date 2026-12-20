import * as T from 'three'
import {compose} from './camera'
import type {Study} from './model'
import {lerp,smooth} from './parts'
import {Studio} from './studio'

type View=ReturnType<typeof compose>
function interpolate(a:View,b:View,t:number):View {
  const push=t+.41*t*(1.-t)
  const span=Math.exp(lerp(Math.log(a.span),Math.log(b.span),push))
  // Pull the part into the centre at a constant *screen* speed, including
  // journeys between two very different orders of magnitude.
  const travel=1-(1-push)*span/a.span
  return {
    span, focus:a.focus.clone().lerp(b.focus,travel),rotation:a.rotation.clone().slerp(b.rotation,t),
    tint:a.tint.clone().lerp(b.tint,t),exposure:lerp(a.exposure,b.exposure,t),
    opening:lerp(a.opening,b.opening,t)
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
    for(const s of [...this.catalog.values()].reverse())s.frame(0,0)
    for(let j=0;j<path.length-1;j++){
      const ancestor=path[j]
      ancestor.frame(1,1-smooth(.63,1.2,this.studio.camera.aspect))
      for(const o of ancestor.body.children)o.visible=o===path[j+1].body
    }
    this.current=dest
    this.spotGain=0
  }
  get aspect(){return this.studio.camera.aspect}
  paint(view:View) {
    this.view=view
    const {camera:cam,quad}=this.studio
    cam.near=view.span*.4;cam.far=view.span*8
    cam.quaternion.copy(view.rotation)
    cam.position.set(0,0,.5*view.span/Math.tan(cam.fov*Math.PI/360))
      .applyQuaternion(view.rotation).add(view.focus)
    cam.updateProjectionMatrix()
    quad.material.uniforms.exposure.value=view.exposure
    quad.material.uniforms.tint.value=view.tint
    this.spot.intensity=this.spotGain*view.span*view.span*.038
    this.studio.render(view.focus,view.span,view.opening)
  }
  draw(progress:number,yaw=0) {
    this.paint(compose(this.current,progress,this.aspect,yaw))
  }
  // At t=0 this is the final frame of the parent, at t=1 the first frame of
  // the child. All other parts recede out of the frustum along their own ray.
  bridge(branch:Study,t:number) {
    const parent=this.current
    branch.frame(0,0)
    const a=compose(parent,1,this.aspect)
    const b=compose(branch,0,this.aspect)
    const v=interpolate(a,b,t)
    const delta=smooth(.03,1,t)**1.52
    const undo=new Map<T.Object3D,T.Vector3>()
    for(const o of parent.body.children){
      if(o===branch.body)continue
      const limits=parent.bounds.filter(b=>b.o===o)
      const center=limits.length?
        new T.Box3().setFromPoints(limits.flatMap(l=>l.points.map(p=>p.clone().applyMatrix4(o.matrixWorld)))).getCenter(new T.Vector3()):
        o.getWorldPosition(new T.Vector3())
      const axis=center.sub(b.focus).applyQuaternion(a.rotation.clone().invert())
      axis.z=0
      if(axis.lengthSq()<.000001)axis.y=1
      axis.normalize()
      const reach=1.24*a.span/Math.max(Math.abs(axis.x)/this.aspect,Math.abs(axis.y))
      axis.multiplyScalar(delta*reach).applyQuaternion(v.rotation)
      const local=parent.body.worldToLocal(parent.body.getWorldPosition(new T.Vector3()).add(axis))
      undo.set(o,o.position.clone())
      o.position.add(local)
    }
    this.paint(v)
    for(const [o,origin] of undo)o.position.copy(origin)
  }
  hit(x:number,y:number) {
    const view=this.view
    if(!view||!this.current.branches.length)return
    const cam=this.studio.camera
    this.ray.setFromCamera(new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight),cam)
    const hits=this.ray.intersectObjects(this.current.body.children,true)
    for(const h of hits) {
      let o=h.object
      if(!o.visible)continue
      while(o.parent&&o.parent!==this.current.body)o=o.parent
      const dest=this.current.branches.find(b=>b.body===o)
      if(dest){
        this.spot.position.copy(h.point).addScaledVector(this.ray.ray.direction,-view.span*.20)
        return dest
      }
      break
    }
  }
}
