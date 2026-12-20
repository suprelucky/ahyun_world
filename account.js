const byId=id=>document.getElementById(id)
const puppy = document.querySelector('.puppy')
puppy.addEventListener('click', () => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    puppy.classList.toggle('resting')
  }
})

const puppySong = byId('puppy-song')
const musicButton = byId('puppy-music')
function updateMusicButton(){
  const playing=!puppySong.paused
  musicButton.setAttribute('aria-pressed',String(playing))
  musicButton.setAttribute('aria-label',playing?'곰 세 마리 동요 일시정지':'곰 세 마리 동요 재생')
  musicButton.querySelector('span').textContent=playing?'멈춤':'동요'
}
async function togglePuppySong(){
  if(!puppySong.paused)return puppySong.pause()
  try{await puppySong.play()}
  catch(error){
    if(error.name!=='AbortError'){
      updateMusicButton()
      byId('welcome').textContent='동요를 재생할 수 없어요.'
      setTimeout(()=>{byId('welcome').textContent=''},4000)
    }
  }
}
for(const event of ['play','pause','ended'])puppySong.addEventListener(event,updateMusicButton)
musicButton.onclick=togglePuppySong
puppy.addEventListener('click',togglePuppySong)
window.addEventListener('keydown',event=>{
  if(event.key==='Escape')puppySong.pause()
})
window.addEventListener('pagehide',()=>puppySong.pause())

// The two cubic curves run midway between the edges of the forest path.
// Position the paws and shadow together, keeping the head free to bounce.
const route = [
  [[30,0],[94,12],[0,26],[50,41]],
  [[50,41],[80,54],[65,69],[50,82]]
]
function trailPoint(progress){
  const segment=progress<.5?0:1
  const u=progress*2-segment, v=1-u
  const weights=[v**3,3*v*v*u,3*v*u*u,u**3]
  return [0,1].map(axis=>route[segment].reduce((sum,point,i)=>sum+weights[i]*point[axis],0))
}
function runPuppy(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  puppy.getAnimations({subtree:true}).forEach(animation=>animation.cancel())
  const frameCount=64
  const timing={duration:4000, easing:`steps(${frameCount-1}, end)`}
  const {width,height}=puppy.closest('.trail').getBoundingClientRect()
  if(!width || !height)return
  // Measure the centerline in screen pixels for equal strides through bends.
  const distances=[0]
  let [lastX,lastY]=trailPoint(0)
  const samples=1024
  for(let i=1;i<=samples;i++){
    const [x,y]=trailPoint(i/samples)
    distances.push(distances[i-1]+Math.hypot((x-lastX)*width,(y-lastY)*height))
    lastX=x
    lastY=y
  }
  let next=1
  const poses=Array.from({length:frameCount},(_,i)=>{
    const t=i/(frameCount-1)
    const target=t*distances[samples]
    while(next<samples && distances[next]<target)next++
    const fraction=(target-distances[next-1])/(distances[next]-distances[next-1])
    const depth=(next-1+fraction)/samples
    const [x,y]=trailPoint(depth)
    return {t,x,y,scale:.065+.935*depth**1.45,phase:Math.PI*16*t}
  })
  // Face the next footprint. Keep the final pose aligned with the resting SVG.
  poses.forEach((pose,i)=>{
    const ahead=poses[i+1]
    const dx=ahead?(ahead.x-pose.x)*width:-1
    const dy=ahead?(ahead.y-pose.y)*height:0
    pose.direction=dx<0?-1:1
    pose.incline=Math.min(18,Math.atan2(dy,Math.abs(dx))*180/Math.PI)
  })
  puppy.animate(poses.map(({x,y,scale})=>({
    left:x+'%',top:y+'%',transform:'scale('+scale+')'
  })),timing)
  // Switch sides in one step so the dog never flattens during a turn.
  puppy.querySelector('.facing').animate(poses.map(({direction})=>({
    transform:'scaleX('+direction+')'
  })),timing)
  puppy.querySelector('.runner').animate(poses.map(({incline})=>({
    transform:'rotate('+incline+'deg)'
  })),timing)
  const pose=(selector,transform)=>{
    const frames=poses.map(({t,phase})=>({transform:transform(t,phase)}))
    puppy.querySelectorAll(selector).forEach(node=>node.animate(frames,timing))
  }
  pose('.bounce',(t,p)=>'translateY('+(-36*Math.sin(p/2)**2)+'px)')
  pose('.shade',(t,p)=>'scaleX('+(1-.22*Math.sin(p/2)**2)+')')
  for(const [part,angle] of [['paw',36],['hind',-34]]){
    for(const side of ['near','far']){
      pose('.'+part+'.'+side,(t,p)=>'rotate('+(angle*(side==='near'?1:-1)*Math.sin(p))+'deg)')
    }
  }
  pose('.head',(t,p)=>'rotate('+(4*Math.sin(p))+'deg)')
  pose('.flop',(t,p)=>'rotate('+(-18*Math.sin(p))+'deg)')
  pose('.tail',t=>'rotate('+(16*Math.sin(32*Math.PI*t))+'deg)')
}
puppy.addEventListener('click',runPuppy)
runPuppy()
