(function(){
var MEMBERS=[['폴드 레노버 노트북 피클','폴','#7C6FF0'],['알도큐브 피클','알','#FF8A65'],['아이폰14 레노버 P11 피클','아','#4DB6AC'],['맥북 피클','맥','#5C8DF6'],['폴드 알도큐브 뮤즈','폴','#E36BAE'],['레노버 노트북 뮤즈','레','#8BC34A'],['레노버 P11 뮤즈','레','#FFB74D'],['아이폰14 맥북 크롬 뮤즈','아','#64B5F6'],['맥북 앱 뮤즈','맥','#BA68C8'],['아이폰 SE 2 뮤즈','아','#90A4AE']];
var room='',plat='instagram',filt='all';
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function st(){try{var a=window.__AI_HUB__&&window.__AI_HUB__.getState&&window.__AI_HUB__.getState();if(a)return a;}catch(e){}try{return JSON.parse(localStorage.getItem('yexna_ai_hub_v1')||'{}');}catch(e){return {};}}
function av(m){return '<span style="width:48px;height:48px;border-radius:50%;background:'+m[2]+';color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;flex:none">'+esc(m[1])+'</span>';}
function rooms(s){s.ui=s.ui||{};s.ui.profile=s.ui.profile||{};s.ui.profile.memoData=s.ui.profile.memoData||{rooms:{}};return s.ui.profile.memoData.rooms;}
function memo(){
var s=st(),r=rooms(s);
var h='<h1>메모장</h1><p>예나님이 메모해줘라고 하신 내용을 뮤즈가 기재합니다. 채팅방이 아닙니다.</p>';
if(!room){
h+=[['전체 메모방','전체','#8b5cf6']].concat(MEMBERS).map(function(m){var a=r[m[0]]||[];return '<button data-mf="room" data-id="'+esc(m[0])+'" style="display:flex;gap:12px;align-items:center;width:100%;text-align:left;padding:12px;border:0;border-bottom:1px solid #eee;background:#fff">'+av(m)+'<span><b>'+esc(m[0])+'</b><br><small>'+(a.length?esc(a[a.length-1].text):'아직 메모 없음')+'</small></span></button>';}).join('');
}else{
var a=r[room]||[];
h+='<button data-mf="back">← 목록</button><h2>'+esc(room)+'</h2>';
h+=a.length?a.map(function(x){var m=MEMBERS.filter(function(y){return y[0]===x.author;})[0]||['예나님','예','#111'];return '<article style="display:flex;gap:12px;background:#fff;border:1px solid #eee;border-radius:14px;padding:14px;margin:10px 0">'+av(m)+'<div><b>'+esc(x.author)+'</b> <small>'+new Date(x.at).toLocaleString('ko-KR')+'</small><p style="white-space:pre-wrap">'+esc(x.text)+'</p></div></article>';}).join(''):'<p>아직 메모 없음</p>';
h+='<label>기재한 뮤즈</label><select id="mf-author" style="width:100%;padding:10px;margin:6px 0">'+['예나님'].concat(MEMBERS.map(function(m){return m[0];})).map(function(n){return '<option'+(n===room?' selected':'')+'>'+esc(n)+'</option>';}).join('')+'</select><textarea id="mf-text" rows="4" style="width:100%;padding:10px" placeholder="메모 내용"></textarea><button data-mf="add" style="width:100%;padding:14px;margin-top:8px">메모 기재</button>';
}
document.getElementById('app').innerHTML=h;
}
function pf(it){var s=((it.platform||'')+' '+(it.postUrl||it.submitUrl||it.link||'')+' '+(it.category||'')).toLowerCase();if(s.indexOf('youtube')>=0||s.indexOf('youtu')>=0)return 'youtube';if(s.indexOf('tiktok')>=0)return 'tiktok';if(s.indexOf('clip')>=0||s.indexOf('naver')>=0)return 'clip';return 'instagram';}
function feed(){
var s=st();
var tabs=[['instagram','인스타그램'],['youtube','유튜브'],['tiktok','틱톡'],['clip','네이버 클립']];
var items=((s.cal&&s.cal.items)||[]).filter(function(it){return pf(it)===plat;});
if(plat==='instagram'&&filt!=='all')items=items.filter(function(it){var x=(it.category||'')+(it.type||'')+(it.title||'');if(filt==='collab')return x.indexOf('협')>=0;if(filt==='reels')return x.indexOf('릴스')>=0;return x.indexOf('릴스')<0;});
var h='<h1>피드</h1><p>플랫폼별로 따로 봅니다.</p><div>'+tabs.map(function(t){return '<button data-mf="plat" data-id="'+t[0]+'" style="padding:10px 14px;border-radius:999px;margin:4px;'+(plat===t[0]?'background:#111;color:#fff;':'')+'">'+t[1]+'</button>';}).join('')+'</div>';
if(plat==='instagram')h+='<div style="margin:8px 0">'+[['all','전체'],['reels','릴스'],['feed','피드'],['collab','협업만 보기']].map(function(t){return '<button data-mf="filt" data-id="'+t[0]+'" style="padding:8px 12px;border-radius:999px;margin:4px;'+(filt===t[0]?'background:#8b5cf6;color:#fff;':'')+'">'+t[1]+'</button>';}).join('')+'</div>';
var cols=plat==='instagram'?'repeat(3,1fr)':plat==='youtube'?'1fr':'repeat(2,1fr)';
var ratio=plat==='youtube'?'16/9':plat==='instagram'?'1/1':'9/16';
h+='<div style="display:grid;grid-template-columns:'+cols+';gap:10px;margin-top:12px">'+(items.length?items.map(function(it){var u=it.postUrl||it.submitUrl||it.link||'#';var th=it.thumb||it.thumbnail||it.image||'';var title=(it.title||it.caption||it.name||'게시물').split('\n')[0];var collab=((it.category||'')+(it.title||'')).indexOf('협')>=0;var orig=it.sourceUrl||it.folderUrl||it.driveUrl||'';return '<article><a href="'+esc(u)+'" target="_blank" style="color:inherit;text-decoration:none"><div style="aspect-ratio:'+ratio+';background:#eee;border-radius:12px;overflow:hidden">'+(th?'<img src="'+esc(th)+'" style="width:100%;height:100%;object-fit:cover">':'')+'</div><b>'+esc(title)+'</b><br><small>'+esc(it.date||it.postDate||'')+(collab?' · 협업':'')+'</small></a><br>'+(orig?'<a href="'+esc(orig)+'" target="_blank">원본</a>':'<small>원본 미연결</small>')+'</article>';}).join(''):'<p>게시물 없음</p>')+'</div>';
document.getElementById('app').innerHTML=h;
}
document.addEventListener('click',function(ev){
var b=ev.target.closest&&ev.target.closest('button');if(!b)return;
var mf=b.getAttribute('data-mf');
if(mf==='room'){room=b.getAttribute('data-id');memo();return;}
if(mf==='back'){room='';memo();return;}
if(mf==='plat'){plat=b.getAttribute('data-id');feed();return;}
if(mf==='filt'){filt=b.getAttribute('data-id');feed();return;}
if(mf==='add'){
var t=document.getElementById('mf-text'),au=document.getElementById('mf-author');
if(!t||!t.value.trim())return;
var s=st(),r=rooms(s);r[room]=r[room]||[];
r[room].push({author:au?au.value:'예나님',text:t.value.trim(),at:Date.now()});
try{localStorage.setItem('yexna_ai_hub_v1',JSON.stringify(s));}catch(e){}
memo();return;
}
var label=(b.getAttribute('aria-label')||'')+' '+b.textContent;
if(label.indexOf('메모장')>=0){setTimeout(memo,50);setTimeout(memo,400);}
else if(label.indexOf('플랫폼 피드')>=0){setTimeout(feed,50);setTimeout(feed,400);}
});
setInterval(function(){
var a=document.getElementById('app');if(!a)return;
if(a.textContent.indexOf('memoHTML is not defined')>=0)memo();
if(a.textContent.indexOf('platformFeedHTML is not defined')>=0)feed();
},500);
})();
