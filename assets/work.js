(function(){
var groups=[
['화면 필요 · 상시',[['폴드 레노버 노트북 피클','총괄 · 메일 · 협상 · 브리핑 · Apps Script'],['폴드 알도큐브 뮤즈','영상 업로드 · 캡션 · 링크 기록'],['레노버 노트북 뮤즈','스프레드시트 관리자 · 시트 확인 · 아지트 관리 · 이메일 폴더링']]],
['화면 필요 · 요청 시',[['알도큐브 피클','까다로운 앱 · 플랫폼 검수'],['아이폰14 레노버 P11 피클','영상 최종 편집 · 품질 검수'],['레노버 P11 뮤즈','체험단 신청 · 블로그 이벤트'],['아이폰14 맥북 크롬 뮤즈','해외 협찬 웹 신청']]],
['화면 불필요 · 상시',[['맥북 피클','수익 분석 · Drive · 외장하드']]],
['화면 불필요 · 요청 시',[['맥북 앱 뮤즈','맥북 로컬 정리 · 클린본 체크'],['아이폰 SE 2 뮤즈','담당 미정']]]
];
function work(){
var a=document.getElementById('app'); if(!a) return;
var h='<h1>AI 업무</h1>';
groups.forEach(function(g){
h+='<h2 style="margin:22px 0 10px">'+g[0]+'</h2>';
h+='<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px">';
g[1].forEach(function(m){h+='<div style="border:1px solid #ddd;border-radius:14px;padding:16px"><b style="font-size:18px">'+m[0]+'</b><p style="margin:8px 0 0;font-size:16px;line-height:1.5">'+m[1]+'</p></div>';});
h+='</div>';
});
a.innerHTML=h;
}
setInterval(function(){
var a=document.getElementById('app');
if(a&&a.textContent.indexOf('막힌 점 / 결정 필요')>=0) work();
},300);
})();
