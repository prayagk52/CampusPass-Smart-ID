// The device extracts features locally. Live images are never sent to the registry.
type FaceApi = any
let loading:Promise<FaceApi>|undefined
export function engine():Promise<FaceApi>{
  if(loading)return loading
  loading=(async()=>{
    if(!(window as any).faceapi)await new Promise<void>((resolve,reject)=>{
      const script=document.createElement('script')
      script.src='/vision/face-api.js'
      script.onload=()=>resolve()
      script.onerror=()=>reject(Error('Could not load the camera software.'))
      document.head.appendChild(script)
    })
    const api=(window as any).faceapi
    await api.tf.ready()
    await Promise.all([api.nets.tinyFaceDetector,api.nets.faceLandmark68Net,api.nets.faceRecognitionNet].map(n=>n.loadFromUri('/vision')))
    return api
  })().catch(()=>{loading=undefined;throw Error('Face recognition could not start. Reload and check your connection.')})
  return loading
}
export function scan(signal:AbortSignal):Promise<string>{
  return new Promise((resolve,reject)=>{
    const Reader=(window as any).NDEFReader
    if(!Reader)return reject(Error('Use a compatible NFC phone in Android Chrome. Open the portal in its own tab.'))
    const reader=new Reader(), stop=new AbortController()
    const timer=setTimeout(()=>finish('No card detected. Check NFC and try again.'),45000)
    function finish(error:string,serial=''){
      clearTimeout(timer);stop.abort()
      if(error)reject(Error(error));else resolve(serial)
    }
    signal.addEventListener('abort',()=>finish('Scan cancelled.'),{once:true})
    reader.onreading=(e:any)=>e.serialNumber?finish('',e.serialNumber):finish('This card has no readable serial number.')
    reader.onreadingerror=()=>finish('Card unreadable. Use a compatible NDEF card.')
    reader.scan({signal:stop.signal}).catch(()=>finish('NFC unavailable. Check permissions, turn NFC on and retry.'))
  })
}
function quality(canvas:HTMLCanvasElement,box:any){
  const {width,height}=canvas
  if(box.width<Math.min(width,height)*.28||box.width<95||box.x<0||box.y<0||box.right>width||box.bottom>height)return false
  const pixels=canvas.getContext('2d')!.getImageData(box.x,box.y,box.width,box.height)
  let count=0,sum=0,edges=0
  const w=pixels.width, data=pixels.data
  for(let i=w*4+4;i<data.length-w*4-4;i+=12){
    const lum=data[i+1]
    sum+=lum;count++
    edges+=Math.abs(4*lum-data[i-3]-data[i+5]-data[i-4*w+1]-data[i+4*w+1])
  }
  return sum/count>38&&sum/count<235&&edges/count>1.6
}
function eyeRatio(points:{x:number,y:number}[]){
  const dist=(i:number,j:number)=>Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y)
  return (dist(1,5)+dist(2,4))/(2*dist(0,3))
}
function frame(image:HTMLVideoElement|ImageBitmap){
  const video=image instanceof HTMLVideoElement
  const w=video?image.videoWidth:image.width,h=video?image.videoHeight:image.height
  if(!w||!h)throw Error('Camera image unavailable.')
  const canvas=document.createElement('canvas'), scale=Math.min(1,600/Math.max(w,h))
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
  canvas.getContext('2d',{willReadFrequently:true})!.drawImage(image,0,0,canvas.width,canvas.height)
  return canvas
}
async function detect(canvas:HTMLCanvasElement,full:boolean){
  const api=await engine()
  const task=api.detectAllFaces(canvas,new api.TinyFaceDetectorOptions({inputSize:416,scoreThreshold:.46})).withFaceLandmarks()
  const faces=await (full?task.withFaceDescriptors():task)
  if(faces.length>1)throw Error('More than one face detected. Only the cardholder should be in view.')
  const f=faces[0]
  if(!f||f.detection.score<.68||!quality(canvas,f.detection.box))return null
  return {eyes:(eyeRatio(f.landmarks.getLeftEye())+eyeRatio(f.landmarks.getRightEye()))/2,vector:full?Array.from(f.descriptor as Float32Array):[]}
}
export async function portrait(file:File,alumni:boolean){
  if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>10000000)throw Error('Use a JPG, PNG or WebP under 10 MB.')
  const bmp=await createImageBitmap(file),canvas=frame(bmp);bmp.close()
  let jpeg=canvas.toDataURL('image/jpeg',.85)
  if(jpeg.length>155000)jpeg=canvas.toDataURL('image/jpeg',.62)
  if(jpeg.length>155000)throw Error('Choose a smaller portrait.')
  const face=alumni?null:await detect(canvas,true)
  if(!alumni&&!face)throw Error('Use a clear, well-lit photo of one face, looking straight ahead.')
  return {jpeg,vector:face?.vector}
}
export async function verifyCamera(video:HTMLVideoElement,signal:AbortSignal,update:(s:string)=>void){
  if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera unavailable. Open the site directly in a compatible browser.')
  update('Allow camera access and look straight ahead.')
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false})
  const stop=()=>{stream.getTracks().forEach(t=>t.stop());video.srcObject=null}
  signal.addEventListener('abort',stop,{once:true})
  try{
    if(signal.aborted)throw Error('Scan cancelled.')
    video.srcObject=stream;await video.play()
    const until=Date.now()+32000
    let first:null|{eyes:number,vector:number[]}=null,closed=false
    while(!signal.aborted&&Date.now()<until){
      await new Promise(r=>setTimeout(r,90))
      if(signal.aborted)break
      const f=await detect(frame(video),!first||closed)
      if(!f){first=null;closed=false;update('Centre one face, move closer and check the lighting.');continue}
      if(!first){
        if(f.eyes>.205){first=f;update('Close both eyes for a moment.')}
        else update('Look at the camera with your eyes open.')
      }else if(!closed&&f.eyes<first.eyes*.72){
        closed=true;update('Open your eyes and look straight ahead.')
      }else if(closed&&f.eyes>first.eyes*.84&&!signal.aborted){
        return {first:first.vector,last:f.vector,blink:true}
      }
    }
    throw Error('No clear blink detected. No attendance was recorded.')
  }finally{stop()}
}
