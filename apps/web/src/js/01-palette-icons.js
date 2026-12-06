var P={r:'#d9382c',d:'#9c1f1a',g:'#5fb23a',b:'#8a5a2b',t:'#e3a857',o:'#f08a24',c:'#c4631a',w:'#fbf3e1',p:'#f3a1b8',y:'#f7d84a',l:'#9bd36a',m:'#7a3b1e',u:'#5b8bd0',n:'#2f4f8a'};
var I={
apple:['....bg..','...bgg..','.rrrrrr.','rrwrrrrr','rrwrrrrr','rrrrrrdr','.rrrrdd.','..rr.rr.'],
bread:['........','..bbbb..','.bttttb.','bttttttb','btttttdb','bttttddb','.bbbbbb.','........'],
carrot:['......gg','.....gg.','....ooo.','...oooc.','..ooooc.','.oooocc.','ooocc...','occ.....'],
cake:['...y....','...r....','wwwwwwww','pppppppp','wwwwwwww','bbbbbbbb','bbbbbbbb','dddddddd'],
cookie:['..tttt..','.tbtttt.','ttttbttt','tttttttt','tbttbttt','ttttttbt','.tttttt.','..tttt..'],
soup:['..w..w..','...w..w.','........','rrrrrrrr','rrrrrrrr','bbbbbbbb','.bbbbbb.','..bbbb..'],
chicken:['..cccc..','.cccccc.','cccctccc','cccccccc','.ccccc..','..ccw...','...ww...','..w.w...'],
salad:['........','..l..g..','.lglgglg','lggllgll','wwwwwwww','.wwwwww.','..wwww..','........'],
steak:['........','.mmmmmm.','mmrrrrmm','mrrwrrrm','mrrrrrrm','mmrrrrmm','.mmmmmm.','........'],
rice:['...ww...','.wwwwww.','wwwwwwww','uuuuuuuu','uuuuuuuu','.uuuuuu.','..uuuu..','........'],
fish:['........','...uuu..','.uuuuu.u','uunuuuuu','uuuuuuuu','.wwwwuu.','...uuu.u','........'],
pasta:['........','..tt.tt.','.tttttt.','ttrtrttt','tttrtttt','wwwwwwww','.wwwwww.','........']};
var SM={
apple:'<path d="M12 7c-2-2-7-1-7 5 0 5 3 9 5.5 9 1 0 1-.6 1.5-.6s.5.6 1.5.6C16 21 19 17 19 12c0-6-5-7-7-5z" fill="#e5483f"/><path d="M12 7c0-2 1-4 3-5" stroke="#6b4a2b" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M13 5c1-2 3-2 5-1-1 2-3 3-5 1z" fill="#6bb04a"/><path d="M8 11c0-1.5 1-2.5 2-2.7" stroke="#fff" stroke-opacity=".55" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
bread:'<path d="M4 11c0-4 4-6 8-6s8 2 8 6c0 1-.6 1.5-1.5 1.7V19a1 1 0 01-1 1h-11a1 1 0 01-1-1v-6.3C4.6 12.5 4 12 4 11z" fill="#e0a85a"/><path d="M9 8l2 3M13 8l2 3" stroke="#b9772f" stroke-width="1.4" stroke-linecap="round"/>',
carrot:'<path d="M5 19L14.5 8a3 3 0 014.2 4.2L8 19.5c-1.5 1-3 .5-3-.5z" fill="#f08a24"/><path d="M14 8l-1-4M16 7l2-3.5M18 10l3.5-1.5" stroke="#4fa84a" stroke-width="1.8" stroke-linecap="round"/><path d="M9 14l2 1M11.5 11.5l1.8 1" stroke="#c4631a" stroke-width="1.2" stroke-linecap="round"/>',
cake:'<rect x="4" y="12" width="16" height="8" rx="2" fill="#f3d9a4"/><path d="M4 14c2 2 3-1 4.5 1s3-2 4.5 0 3-2 4.5 0 2-1 2.5-1V12a2 2 0 00-2-2H6a2 2 0 00-2 2z" fill="#f3a1b8"/><rect x="11" y="5" width="2" height="5" rx="1" fill="#6bb0e6"/><path d="M12 2c1 1 1.5 2 0 2.5-1.5-.5-1-1.5 0-2.5z" fill="#f7c948"/>',
cookie:'<circle cx="12" cy="12" r="8.5" fill="#d9a05a"/><g fill="#6b3f1f"><circle cx="9" cy="9.5" r="1.3"/><circle cx="14.5" cy="9" r="1.2"/><circle cx="15" cy="14.5" r="1.4"/><circle cx="9.5" cy="15" r="1.2"/><circle cx="12" cy="12.3" r=".9"/></g>',
soup:'<path d="M3 11h18a9 7 0 01-18 0z" fill="#c9d3dc"/><path d="M5 11h14c0-1-3-2-7-2s-7 1-7 2z" fill="#e5873a"/><path d="M8 7c-1-1 1-2 0-3M12 7c-1-1 1-2 0-3M16 7c-1-1 1-2 0-3" stroke="#9aa6b2" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
chicken:'<ellipse cx="14.5" cy="9.5" rx="6.5" ry="5.5" transform="rotate(-45 14.5 9.5)" fill="#d98a3d"/><path d="M9.5 14.5L4.5 19.5" stroke="#f3ead8" stroke-width="2.2" stroke-linecap="round"/><circle cx="3.8" cy="19.5" r="1.4" fill="#f3ead8"/><circle cx="5.5" cy="21" r="1.4" fill="#f3ead8"/><path d="M12 7c1.5-1 3.5-1 5 .5" stroke="#fff" stroke-opacity=".5" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
salad:'<path d="M5 12c0-3 2-5 4-5 1-2 4-2 5 0 2 0 4 2 5 5z" fill="#6bb04a"/><circle cx="9" cy="10" r="1.6" fill="#e5483f"/><circle cx="15" cy="9.5" r="1.4" fill="#f7c948"/><path d="M3 12h18a9 8 0 01-18 0z" fill="#f1f3f5"/>',
steak:'<path d="M5 8c2-4 9-4 13-1 3 2 3 7 0 10-3 3-9 3-12 1-3-2-3-7-1-10z" fill="#b84a3a"/><path d="M5.5 8.5c2-3.5 8.5-3.5 12.2-.8 2.6 1.8 2.6 6.2 0 9" stroke="#7a2e22" stroke-width="1.4" fill="none"/><circle cx="12" cy="12.5" r="3" fill="#f3d4c0"/><circle cx="12" cy="12.5" r="1.2" fill="#e8b9a0"/>',
rice:'<path d="M5 11a7 6 0 0114 0z" fill="#fff"/><path d="M3 11h18a9 8 0 01-18 0z" fill="#5b8bd0"/><path d="M8 8h.1M11 6.5h.1M14 8h.1M10 9h.1M13 9.5h.1" stroke="#c9ced6" stroke-width="1.6" stroke-linecap="round"/>',
fish:'<path d="M3 12c3-5 9-6 13-3l5-3v12l-5-3c-4 3-10 2-13-3z" fill="#5b9bd8"/><circle cx="8" cy="11" r="1.1" fill="#fff"/><circle cx="8" cy="11" r=".5" fill="#1f3d63"/><path d="M12 8c1.5 2.5 1.5 5.5 0 8" stroke="#3b78b5" stroke-width="1.3" fill="none" stroke-linecap="round"/>',
pasta:'<ellipse cx="12" cy="15" rx="9.5" ry="4.5" fill="#f1f3f5"/><path d="M5 14c1-4 4-6 7-6s6 2 7 6c-3 3-11 3-14 0z" fill="#f2c85a"/><path d="M7 13c2-1 3 1 5 0s3-1 5 0M8 15c2-1 3 0 4 0s3-1 4 0" stroke="#d9a53a" stroke-width="1" fill="none" stroke-linecap="round"/><circle cx="11" cy="11" r="2.2" fill="#e5483f"/><circle cx="14.5" cy="12" r="1.5" fill="#6bb04a"/>'};
function smIcon(n,s){return'<svg viewBox="0 0 24 24" width="'+s+'" height="'+s+'" style="shape-rendering:geometricPrecision" aria-hidden="true">'+SM[n]+'</svg>'}
document.querySelectorAll('[data-i][data-s]').forEach(function(e){e.innerHTML=icon(e.dataset.i,+e.dataset.s)});
