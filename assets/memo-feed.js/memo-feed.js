(function(){
var MEMBERS=[['폴드 레노버 노트북 피클','폴','#7C6FF0'],['알도큐브 피클','알','#FF8A65'],['아이폰14 레노버 P11 피클','아','#4DB6AC'],['맥북 피클','맥','#5C8DF6'],['폴드 알도큐브 뮤즈','폴','#B388FF'],['레노버 P11 뮤즈','아','#81C784'],['아이폰14 맥북 크롬 뮤즈','맥','#64B5F6'],['맥북 앱 뮤즈','맥','#4FC3F7'],['레노버 노트북 뮤즈','레','#FFB74D'],['아이폰 SE 2 뮤즈','SE','#90A4AE']];
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function st(){return window.__AI_HUB__&&window.__AI_HUB__.getState();}
function av(m){return '<span style="width:48px;height:48px;border-radius:50%;background:'+m[2]+';color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;flex:none">'+esc(m[1])+'</span>';}
var room='',plat='instagram',filt='all';
function memo(){
var s=st();if(!s)return;var p=s.ui.profile=s.ui.profile||{};p.memoData=p.memoData||{rooms:{}};var r=p.memoData.rooms=p.memoData.rooms||{};
var h='<h1>메모장</h1><p>예나님이 메모해줘라고 하신 내용을 뮤즈가 기재합니다. 채팅방이 아닙니다.</p>';
if(!room){h+=[['전체 메모방','전체','#8b5cf6']].concat(MEMBERS).map(function(m){var a=r[m[0]]||[];return '<button data-mf="room" data-id="'+esc(m[0])+'" style="display:flex;gap:12px;align-items:center;width:100%;padding:14px;background:#fff;border:0;border-bottom:1px solid #eee;text-align:left">'+av(m)+'<span style="flex:1"><b>'+esc(m[0])+'</b><br><small>'+esc(a.length?a[a.length-1].text:'기재된 메모 없음')+'</small></span><small>'+a.length+'개</small></button>';}).join('');}
else{var a=r[room]||[];h+='<button data-mf="back">← 목록</button><h2>'+esc(room)+'</h2>';
h+=a.length?a.map(function(x){var m=MEMBERS.filter(function(y){return y[0]===x.author;})[0]||['예나님','예','#8b5cf6'];return '<article style="display:flex;gap:12px;background:#fff;border:1px solid #eee;border-radius:16px;padding:14px;margin:10px 0">'+av(m)+'<div><b>'+esc(x.author||'예나님')+'</b> <small>'+esc(x.time||'')+'</small><p style="white-space:pre-wrap">'+esc(x.text||'')+'</p></div></article>';}).join(''):'<p>아직 기재된 메모가 없습니다.</p>';
h+='<label>기재한 뮤즈</label><select id="mf-author" style="width:100%;padding:10px;margin:6px 0">'+['예나님'].concat(MEMBERS.map(function(m){return m[0];})).map(function(n){return '<option'+(n===room?' selected':'')+'>'+esc(n)+'</option>';}).join('')+'</select><textarea id="mf-text" rows="3" placeholder="기재할 메모" style="width:100%;padding:10px;box-sizing:border-box"></textarea><button data-mf="add" style="width:100%;padding:12px;font-weight:800">메모 기재</button>';}
document.getElementById('app').innerHTML=h;}
function pf(it){var s=((it.platform||'')+' '+(it.postUrl||it.submitUrl||it.link||'')+' '+(it.category||'')).toLowerCase();if(s.indexOf('youtube')>=0||s.indexOf('youtu')>=0)return 'youtube';if(s.indexOf('tiktok')>=0)return 'tiktok';if(s.indexOf('naver')>=0||s.indexOf('클립')>=0)return 'clip';return 'instagram';}
function feed(){
var s=st();if(!s)return;var tabs=[['instagram','인스타그램'],['youtube','유튜브'],['tiktok','틱톡'],['clip','네이버 클립']];
var items=((s.cal&&s.cal.items)||[]).filter(function(it){return pf(it)===plat;});
if(plat==='instagram'&&filt!=='all')items=items.filter(function(it){var x=(it.category||'')+(it.type||'');if(filt==='collab')return x.indexOf('협')>=0;if(filt==='reels')return x.indexOf('릴스')>=0;return x.indexOf('릴스')<0;});
var h='<h1>피드</h1><p>플랫폼별로 따로 봅니다.</p><div>'+tabs.map(function(t){return '<button data-mf="plat" data-id="'+t[0]+'" style="padding:10px 14px;border-radius:999px;font-weight:'+(plat===t[0]?'800':'400')+'">'+t[1]+'</button>';}).join(' ')+'</div>';
if(plat==='instagram')h+='<div style="margin:8px 0">'+[['all','전체'],['reels','릴스'],['feed','피드'],['collab','협업만 보기']].map(function(t){return '<button data-mf="filt" data-id="'+t[0]+'" style="padding:8px 12px;border-radius:999px;font-weight:'+(filt===t[0]?'800':'400')+'">'+t[1]+'</button>';}).join(' ')+'</div>';
var cols=plat==='instagram'?'repeat(3,1fr)':plat==='youtube'?'1fr':'repeat(2,1fr)';var ratio=plat==='youtube'?'16/9':plat==='instagram'?'1/1':'9/16';
h+='<div style="display:grid;grid-template-columns:'+cols+';gap:10px;margin-top:12px">'+(items.length?items.map(function(it){var u=it.postUrl||it.submitUrl||it.link||'#';var th=it.thumb||it.thumbnail||it.image||'';var ti=String(it.title||it.brand||it.caption||'게시물');var src=it.sourceUrl||it.folderUrl||'';return '<article style="background:#fff;border:1px solid #eee;border-radius:14px;overflow:hidden"><a href="'+esc(u)+'" target="_blank" rel="noopener" style="color:inherit;text-decoration:none">'+(th?'<img src="'+esc(th)+'" style="width:100%;aspect-ratio:'+ratio+';object-fit:cover;display:block">':'<div style="aspect-ratio:'+ratio+';background:#f3f0ff;display:flex;align-items:center;justify-content:center;padding:10px;text-align:center">'+esc(ti)+'</div>')+'<div style="padding:10px"><small>'+esc(it.category||'')+' '+esc(it.postDate||it.date||'')+'</small><p><b>'+esc(ti)+'</b></p></div></a><div style="padding:0 10px 10px">'+(src?'<a href="'+esc(src)+'" target="_blank" rel="noopener">원본</a>':'<small>원본 미연결</small>')+'</div></article>';}).join(''):'<p>이 플랫폼 게시물이 아직 없습니다.</p>')+'</div>';
document.getElementById('app').innerHTML=h;}
function work(){ var groups=[ ['화면 필요 · 상시',[ ['폴드 레노버 노트북 피클','총괄 · 메일 · 협상 · 브리핑 · Apps Script'], ['폴드 알도큐브 뮤즈','영상 업로드 · 캡션 · 링크 기록'], ['레노버 노트북 뮤즈','스프레드시트 관리자 · 시트 확인 · 아지트 관리 · 이메일 폴더링']]], ['화면 필요 · 요청 시',[ ['알도큐브 피클','까다로운 앱 · 플랫폼 검수'], ['아이폰14 레노버 P11 피클','영상 최종 편집 · 품질 검수'], ['레노버 P11 뮤즈','체험단 신청 · 블로그 이벤트'], ['아이폰14 맥북 크롬 뮤즈','해외 협찬 웹 신청']]], ['화면 불필요 · 상시',[ ['맥북 피클','수익 분석 · Drive · 외장하드']]], ['화면 불필요 · 요청 시',[ ['맥북 앱 뮤즈','맥북 로컬 정리 · 클린본 체크'], ['아이폰 SE 2 뮤즈','담당 미정']]]]; var h='<h1>AI 업무판</h1>'; groups.forEach(function(g){ h+='<h2 style="margin:22px 0 10px">'+esc(g[0])+'</h2><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px">'; h+=g[1].map(function(m){return '<article style="background:#fff;border:1px solid #eee;border-radius:18px;padding:18px"><h3 style="margin:0 0 8px;font-size:18px">'+esc(m[0])+'</h3><p style="margin:0;color:#444;line-height:1.5">'+esc(m[1])+'</p></article>';}).join(''); h+='</div>';}); document.getElementById('app').innerHTML=h;} document.addEventListener('click',function(ev){
document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('button');if(!b)return;
var mf=b.getAttribute('data-mf');
if(mf==='room'){room=b.getAttribute('data-id');memo();return;}
if(mf==='back'){room='';memo();return;}
if(mf==='plat'){plat=b.getAttribute('data-id');feed();return;}
if(mf==='filt'){filt=b.getAttribute('data-id');feed();return;}
if(mf==='add'){var t=document.getElementById('mf-text'),au=document.getElementById('mf-author');if(!t||!t.value.trim())return;var s=st();var p=s.ui.profile;p.memoData=p.memoData||{rooms:{}};var r=p.memoData.rooms=p.memoData.rooms||{};r[room]=r[room]||[];r[room].push({author:au?au.value:'예나님',text:t.value.trim(),time:new Date().toLocaleString('ko-KR')});try{localStorage.setItem('yexna_ai_hub_v1',JSON.stringify(s));}catch(e){}memo();return;}
var label=(b.getAttribute('aria-label')||'')+' '+b.textContent;
if(label.indexOf('AI 업무')>=0){work();setTimeout(work,300);setTimeout(work,1000);}else if(label.indexOf('메모장')>=0){memo();setTimeout(memo,300);setTimeout(memo,1000);}
else if(label.indexOf('플랫폼 피드')>=0||label.trim().endsWith('피드'))setTimeout(feed,50);
});
setInterval(function(){var a=document.getElementById('app');if(location.hash==='#chat'&&a&&a.textContent.indexOf('막힌 점')>=0)work();if(location.hash==='#memo'&&a&&a.textContent.indexOf('memoHTML is not defined')>=0)memo();if(location.hash==='#platform'&&a&&a.textContent.indexOf('platformFeedHTML is not defined')>=0)feed();},700); if(location.hash==='#memo')setTimeout(memo,300);
if(location.hash==='#platform'){setTimeout(feed,300);setTimeout(feed,1000);setTimeout(feed,2000);}
})();
