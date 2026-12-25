// Pairing stays manual. External STUN is opt-in and never relays gameplay.
function privateIPv4(ip){
 const octets=ip.split('.')
 if(octets.length!==4||!octets.every(n=>/^(0|[1-9][0-9]{0,2})$/.test(n)&&Number(n)<=255))return false
 const [a,b]=octets.map(Number)
 return a===10||a===172&&b>=16&&b<=31||a===192&&b===168
}
function addLocalAddress(sdp,ip){
 if(!ip||!privateIPv4(ip))return sdp
 // Keep the original paths and add only UDP host candidates with the supplied LAN address.
 const rows=sdp.split('\r\n'),seen=new Set(),extra=[]
 for(const row of rows){
  if(!/^a=candidate:/.test(row))continue
  const parts=row.split(' ')
  if(parts[2].toLowerCase()!=='udp'||parts[7]!=='host'||!parts[4].endsWith('.local')||seen.has(parts[5]))continue
  seen.add(parts[5])
  parts[0]='a=candidate:'+(80000000+extra.length)
  parts[4]=ip
  parts[3]=String(Math.max(1,Number(parts[3])-1))
  extra.push(parts.join(' '))
 }
 const end=rows.indexOf('a=end-of-candidates')
 rows.splice(end<0?rows.length-1:end,0,...extra)
 return rows.join('\r\n')
}
function failedPair(){
 optionsLan.open=true
 resetPeer('直连失败。请在兼容设置各填本机 IPv4，重新交换新码。若网络不允许设备互访，请换用私人热点或备用联机。')
}
const lanKeys='adwsjkuoliezx'
const localKeys='adwsfgrqhvezx', remoteKeys=['arrowleft','arrowright','arrowup','arrowdown','j','k','u','o','l','m','i','b','n']
const localDown=onkeydown,localUp=onkeyup,localRandom=random.onclick
let pc,link,ready=[false,false],sentAt=0,pingAt=0,rtt=0,lastPacket=0,role='',attempt=0
function send(packet){
 if(link?.readyState==='open'||link?.readyState===1)link.send(JSON.stringify(packet))
}
function release(){
 buffer={}
 for(const k in held)held[k]=false
}
function resetPeer(reason=''){
 attempt++
 const old=pc
 pc=link=null
 old?.close()
 if(online){
  online=guest=false;ready=[false,false];mode='select';clearTeams()
  release();go.disabled=random.disabled=false;lanInfo.hidden=true;ui()
 }
 role='';lan.textContent='局域网联机';pair.hidden=false;leaveGame.hidden=true
 incode.value=outcode.value='';outbox.hidden=inbox.hidden=true
 applyCode.disabled=false;netmsg.textContent=reason
 if(reason&&!lobby.open){if(info.open)info.close();lobby.showModal()}
}
function pauseMatch(){
 if(mode!=='play')return
 release()
 if(guest)send({type:'pause'})
 else action()
}
lan.onclick=()=>{
 if(mode==='play')pauseMatch()
 if(!online)resetPeer()
 lobby.showModal()
}
exitLobby.onclick=()=>lobby.close()
lobby.onclose=()=>{if(!online)resetPeer()}
leaveGame.onclick=()=>{send({type:'leave'});resetPeer();lobby.close()}
copyCode.onclick=async()=>{
 outcode.select()
 try{await navigator.clipboard.writeText(outcode.value);netmsg.textContent='已复制，请私发给对手。'}
 catch{netmsg.textContent='已选中完整连接码，请按 Ctrl+C 复制。'}
}
function connectChannel(channel,session){
 link=channel
 channel.onopen=()=>{
  if(session!==pc||online)return
  online=true;guest=role==='join';mode='select';clearTeams()
  ready=[false,false];release();lastPacket=performance.now();sentAt=pingAt=rtt=0
  leaveGame.hidden=false;pair.hidden=true;lanInfo.hidden=false
  netmsg.textContent='已连接。双方都用 WASD、J K L、U O 和 I。断开将结束当前对战。'
  lobby.close();ui()
 }
 if(channel.readyState==='open')channel.onopen()
 channel.onmessage=e=>{
  if(session!==pc||!online||typeof e.data!=='string'||e.data.length>64000)return
  lastPacket=performance.now()
  try{receive(JSON.parse(e.data))}catch{resetPeer('数据异常，请双方刷新并重新连接。')}
 }
 channel.onclose=()=>{if(pc===session)resetPeer('连接已断开。请重新创建房间。')}
}
function createPeer(side){
 resetPeer();role=side
 if(!window.RTCPeerConnection)throw Error('浏览器不支持 WebRTC，请换用新版 Chrome 或 Edge。')
 const ip=myIPv4.value.trim()
 if(ip&&!privateIPv4(ip)){optionsLan.open=true;throw Error('请填本机的私有 IPv4 地址，或清空后重试。')}
 const iceServers=useStun.checked?[{urls:'stun:stun.l.google.com:19302'}]:[]
 const session=pc=new RTCPeerConnection({iceServers})
 session.lanIP=ip
 session.oniceconnectionstatechange=()=>{
  if(session!==pc||online)return
  if(session.iceConnectionState==='checking')netmsg.textContent=side==='host'?'正在尝试可用网络路径…':'请尽快把应答码发回房主。'
 }
 session.onconnectionstatechange=()=>{
  if(pc===session&&session.connectionState==='failed')failedPair()
 }
 if(side==='host')connectChannel(session.createDataChannel('clash-v4'),session)
 else session.ondatachannel=e=>{if(session===pc)connectChannel(e.channel,session)}
 return session
}
async function localCode(session){
 const offer=role==='host'?await session.createOffer():await session.createAnswer()
 await session.setLocalDescription(offer)
 if(session.iceGatheringState!=='complete')await new Promise(resolve=>{
  const timeout=setTimeout(resolve,5000)
  session.onicegatheringstatechange=()=>{if(session.iceGatheringState==='complete'){clearTimeout(timeout);resolve()}}
 })
 if(pc!==session)return
 const desc=session.localDescription
 const sdp=addLocalAddress(desc.sdp,session.lanIP)
 if(!desc.sdp.includes('a=candidate:'))throw Error('没有可用网络地址。请允许本地网络访问，或按项目说明使用备用联机。')
 outcode.value='CLASH4-'+btoa(JSON.stringify({type:desc.type,sdp}))
 outlabel.textContent=role==='host'?'① 将邀请码发给 2P':'② 将应答码发回房主，等待连接'
 const routes=sdp.split('\r\n').filter(s=>s.startsWith('a=candidate:'))
 outbox.hidden=false
 netmsg.textContent=routes.every(s=>s.includes('.local '))?'已生成连接码。仅检测到 .local 地址，若连接失败请展开兼容设置。':'连接码已生成，保持此页面开启。'
}
function promptCode(host){
 inbox.hidden=false
 inlabel.textContent=host?'② 粘贴 2P 发回的应答码':'① 粘贴房主的邀请码'
 applyCode.textContent=host?'完成连接':'生成应答码'
}
hostGame.onclick=async()=>{
 let session
 try{
  session=createPeer('host');netmsg.textContent='正在生成邀请码…'
  await localCode(session)
  if(session===pc)promptCode(true)
 }catch(e){if(!session||session===pc)resetPeer(e.message)}
}
joinGame.onclick=()=>{
 try{createPeer('join');promptCode(false);incode.focus()}catch(e){resetPeer(e.message)}
}
applyCode.onclick=async()=>{
 const session=pc,host=role==='host'
 let desc
 try{
  const code=incode.value.replace(/\s/g,'')
  if(!code.startsWith('CLASH4-'))throw Error()
  desc=JSON.parse(atob(code.slice(7)))
  if(desc.type!==(host?'answer':'offer')||typeof desc.sdp!=='string'||!desc.sdp.includes('m=application')||/m=(audio|video)/.test(desc.sdp))throw Error()
 }catch{netmsg.textContent=host?'请粘贴对方完整的应答码。':'请粘贴房主完整的邀请码。';return}
 applyCode.disabled=true
 try{
  await session.setRemoteDescription({type:desc.type,sdp:desc.sdp})
  if(pc!==session)return
  inbox.hidden=true;netmsg.textContent=host?'正在直连…':'正在生成应答码…'
  if(!host)await localCode(session)
  const id=attempt
  setTimeout(()=>{if(attempt===id&&!online){optionsLan.open=true;netmsg.textContent='尚未连通。请确认房主已粘贴最新应答码。若已完成，请改用兼容设置重新配对。'}},20000)
 }catch{if(session===pc)resetPeer('连接码不可用，请重新创建房间并交换新码。')}
}
function netUI(){
 const j=+guest
 lan.textContent='联机 · '+(j+1)+'P'+(rtt?' · '+rtt+' ms':'')
 random.disabled=mode==='select'?ready[j]:guest
 random.textContent=mode==='select'?'随机组队':'重新选人'
 go.disabled=mode==='select'?ready[j]||!validSquad(squads[j]):guest&&mode!=='play'
 go.textContent=mode==='select'?(ready[j]?'已锁定 · 等待对手':'锁定阵容　↵'):mode==='play'?'暂停　Esc':guest?'等待房主':({pause:'继续对战',end:'再战一场',round:'下一回合'})[mode]
 bar.innerHTML='<span>你是 '+(j+1)+'P　<kbd>WASD</kbd> 移动 / 跳 / 防　<kbd>J K</kbd> 拳踢　<kbd>U O</kbd> 技能　<kbd>L</kbd> 必杀　<kbd>I</kbd> 闪避　<kbd>Z X</kbd> 援护</span><span>'+
 (mode==='select'?ready.map((v,i)=>(i+1)+'P '+(v?'已准备':'选人中')).join('　'):'房主控制继续与重赛')+'</span>'
}
// Local cursors, order and hero IDs stay off the wire until both sides lock.
function lockTeam(j){
 if(ready[j]||!validSquad(squads[j]))return
 ready[j]=true;cached=''
 send({type:'lock'})
 if(guest&&ready[0])send({type:'lineup',team:squads[1]})
 ui()
}
function next(){
 if(!online)return action()
 if(mode==='select')lockTeam(+guest)
 else if(mode==='play')pauseMatch()
 else if(!guest){release();action()}
}
go.onclick=next
random.onclick=()=>{
 if(!online)return localRandom()
 if(mode==='select')shuffleTeam(+guest)
 else if(!guest){mode='select';ready=[false,false];clearTeams();release();ui()}
}
help.onclick=()=>{if(online)pauseMatch();else if(mode==='play')action();info.showModal()}
function applyKey(j,n,down){
 if(!Number.isInteger(n)||n<0||n>=localKeys.length)return
 const k=j?remoteKeys[n]:localKeys[n]
 if(!down){held[k]=false;return}

 if(mode==='play'){held[k]=true;if(n!==0&&n!==1&&n!==3)buffer[k]=8}
}
function keyboard(e,down){
 if(lobby.open||info.open)return
 if(!online)return (down?localDown:localUp)(e)
 if(e.ctrlKey||e.metaKey||e.repeat)return
 const k=e.key.toLowerCase(),n=lanKeys.indexOf(k)
 if(mode==='select'&&n>=0){
  const j=+guest
  if(!down||ready[j])return
  if(n<4)pick[j]=moveCursor(pick[j],n)
  if(n===4||n===5)editTeam(j,pick[j],n===5)
  return
 }
 if(k==='enter'||k==='escape'){
  e.preventDefault()
  if(down&&(k==='enter'||mode==='play'||mode==='pause'))next()
 }else if(n>=0){
  e.preventDefault()
  if(guest)send({type:'key',n,down});else applyKey(0,n,down)
 }
}
onkeydown=e=>keyboard(e,true)
onkeyup=e=>keyboard(e,false)
onblur=()=>{release();if(online)pauseMatch();else if(mode==='play')action()}
function broadcast(now){
 if(now-sentAt<(mode==='play'?15:50)||link.bufferedAmount>32000)return
 sentAt=now
 const state={type:'state',mode}
 if(mode!=='select')Object.assign(state,{
  players:players.map(({history,...rest})=>rest),squads,fallen,bout,clock,msg,t,freeze,events,
  shots:shots.map(({p,...rest})=>({...rest,owner:p.j})),sparks:sparks.slice(-32)
 })
 send(state)
}
function receive(m){
 if(m.type==='leave')return resetPeer('对手已退出，已返回同屏模式。')
 if(m.type==='ping')return send({type:'pong',time:m.time})
 if(m.type==='pong'){rtt=Math.max(1,Math.round(performance.now()-m.time));ui();return}
 if(mode==='select'&&m.type==='lock'){
  ready[+!guest]=true;cached='';ui()
  if(guest&&ready[1])send({type:'lineup',team:squads[1]})
  return
 }
 if(!guest){
  if(mode==='select'&&m.type==='lineup'&&ready.every(Boolean)&&validSquad(m.team)){
   squads[1]=m.team;release();action()
  }
  if(mode==='play'&&m.type==='key'&&typeof m.down==='boolean')applyKey(1,m.n,m.down)
  if(m.type==='pause'&&mode==='play')pauseMatch()
 }else if(m.type==='state'){
  const changed=mode!==m.mode
  mode=m.mode
  if(mode!=='select'){
   ;({players,squads,fallen,bout,clock,msg,t,freeze,events,sparks}=m)
   shots=m.shots.map(o=>({...o,p:players[o.owner]}))
  }else if(changed){ready=[false,false];clearTeams();release()}
  if(changed)ui()
 }
}
setInterval(()=>{
 if(!online)return
 const now=performance.now()
 if(now-lastPacket>12000){resetPeer('对手长时间未响应，请重新连接。');return}
 if(now-pingAt>900){pingAt=now;send({type:'ping',time:now})}
},500)

// A private, temporary room URL issued by lan_server.py.
if(location.protocol==='http:'&&location.port==='8787'&&/^\/[\w-]{24}\/$/.test(location.pathname)){
 lobby.showModal()
 pair.hidden=true
 netmsg.textContent='正在加入本地房间，先进入的玩家为 1P。'
 const socket=pc=new WebSocket('ws://'+location.host+location.pathname+'sync')
 socket.onopen=()=>{netmsg.textContent='等待另一位玩家打开房间网址…'}
 socket.onclose=e=>{if(pc===socket)resetPeer(e.code===4001?'房间已满。':'连接失败，请确认房主服务正在运行，再刷新页面。')}
 socket.onmessage=e=>{
  if(pc!==socket||!['host','join'].includes(e.data))return
  role=e.data
  connectChannel(socket,socket)
  socket.onopen()
 }
}
